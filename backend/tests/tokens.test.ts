import { generateDayToken, verifyDayToken } from "../src/utils/attendanceToken";
import {
  generatePatientToken,
  verifyPatientToken,
} from "../src/middleware/patientAuthMiddleware";

const CAMPAIGN_ID = "507f1f77bcf86cd799439011";

describe("attendance day token (HMAC)", () => {
  it("verifies a valid token issued for today", () => {
    const { token } = generateDayToken(CAMPAIGN_ID, 1, new Date());
    expect(verifyDayToken(token, CAMPAIGN_ID, 1)).toBe(true);
  });

  it("rejects a token used for the wrong campaign or day", () => {
    const { token } = generateDayToken(CAMPAIGN_ID, 1, new Date());
    expect(verifyDayToken(token, "507f1f77bcf86cd799439012", 1)).toBe(false);
    expect(verifyDayToken(token, CAMPAIGN_ID, 2)).toBe(false);
  });

  it("rejects an expired token", () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const { token } = generateDayToken(CAMPAIGN_ID, 1, threeDaysAgo);
    expect(verifyDayToken(token, CAMPAIGN_ID, 1)).toBe(false);
  });

  it("rejects a tampered token", () => {
    const { token } = generateDayToken(CAMPAIGN_ID, 1, new Date());
    // Decode "payload.signature", flip one hex digit of the signature, re-encode.
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const dot = decoded.lastIndexOf(".");
    const payload = decoded.slice(0, dot);
    const sig = decoded.slice(dot + 1);
    const flipped = sig.slice(0, -1) + (sig.endsWith("0") ? "1" : "0");
    const tampered = Buffer.from(`${payload}.${flipped}`).toString("base64url");

    expect(verifyDayToken(tampered, CAMPAIGN_ID, 1)).toBe(false);
  });
});

describe("patient portal token (JWT)", () => {
  it("round-trips a patient token", () => {
    const token = generatePatientToken(CAMPAIGN_ID, "512345678");
    const decoded = verifyPatientToken(token);

    expect(decoded).not.toBeNull();
    expect(decoded?.type).toBe("patient");
    expect(decoded?.sub).toBe(CAMPAIGN_ID);
    expect(decoded?.phoneNumber).toBe("512345678");
  });

  it("rejects a malformed token", () => {
    expect(verifyPatientToken("not.a.valid.token")).toBeNull();
  });
});
