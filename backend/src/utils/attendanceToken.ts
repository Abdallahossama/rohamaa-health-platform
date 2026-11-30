import crypto from "crypto";

function getHmacKey(): Buffer {
  const key = process.env.HMAC_KEY;
  if (!key) {
    throw new Error("HMAC_KEY environment variable is not set");
  }
  return Buffer.from(key, "base64");
}

/**
 * Generates a daily-expiring HMAC token for an attendance QR code.
 * The token is valid until 23:59:59 UTC of the given sessionDate.
 *
 * Token format (base64url-encoded): {campaignId}|{dayNumber}|{expiresAt}.{hmacHex}
 */
export function generateDayToken(
  campaignId: string,
  dayNumber: number,
  sessionDate: Date
): { token: string; expiresAt: number } {
  const expiry = new Date(sessionDate);
  expiry.setUTCHours(23, 59, 59, 999);
  const expiresAt = expiry.getTime();

  const payload = `${campaignId}|${dayNumber}|${expiresAt}`;
  const signature = crypto
    .createHmac("sha256", getHmacKey())
    .update(payload)
    .digest("hex");

  const token = Buffer.from(`${payload}.${signature}`).toString("base64url");
  return { token, expiresAt };
}

/**
 * Verifies a day token.
 * Returns true only if the HMAC is valid, the token has not expired,
 * and the embedded campaignId + dayNumber match the expected values.
 */
export function verifyDayToken(
  token: string,
  campaignId: string,
  dayNumber: number
): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const dotIndex = decoded.lastIndexOf(".");
    if (dotIndex === -1) return false;

    const payload = decoded.slice(0, dotIndex);
    const providedSig = decoded.slice(dotIndex + 1);

    // Recompute expected signature
    const expectedSig = crypto
      .createHmac("sha256", getHmacKey())
      .update(payload)
      .digest("hex");

    // Constant-time comparison to prevent timing attacks
    if (
      !crypto.timingSafeEqual(
        Buffer.from(providedSig, "hex"),
        Buffer.from(expectedSig, "hex")
      )
    ) {
      return false;
    }

    const parts = payload.split("|");
    if (parts.length !== 3) return false;

    const [tokenCampaignId, tokenDayNumber, tokenExpiresAt] = parts;

    if (tokenCampaignId !== campaignId) return false;
    if (parseInt(tokenDayNumber, 10) !== dayNumber) return false;
    if (Date.now() > parseInt(tokenExpiresAt, 10)) return false;

    return true;
  } catch {
    return false;
  }
}
