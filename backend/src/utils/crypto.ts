import crypto from "crypto";
import dotenv from "dotenv";
dotenv.config();

// Best practice: Load encryption key from environment variable, never hardcode
// ENCRYPTION_KEY should be a base64-encoded 32-byte key (256 bits)
const keyBase64 = process.env.ENCRYPTION_KEY;
if (!keyBase64)
  throw new Error("ENCRYPTION_KEY is not set in environment variables");
const key = Buffer.from(keyBase64, "base64");
if (key.length !== 32)
  throw new Error("ENCRYPTION_KEY must be 32 bytes (base64-encoded)");

// AES-256-GCM encryption
type EncryptedPayload = {
  iv: string;
  tag: string;
  data: string;
};

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(12); // GCM standard IV size
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(text, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  const payload: EncryptedPayload = {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
  return Buffer.from(JSON.stringify(payload)).toString("base64");
}

export function decrypt(encryptedText: string): string {
  const payload: EncryptedPayload = JSON.parse(
    Buffer.from(encryptedText, "base64").toString("utf8")
  );
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const encrypted = Buffer.from(payload.data, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// Never log or expose the encryption key. Rotate keys securely if needed.
// Only use decrypt() when absolutely necessary, and restrict access.
