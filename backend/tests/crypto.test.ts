import { encrypt, decrypt } from "../src/utils/crypto";

describe("crypto (AES-256-GCM)", () => {
  it("round-trips plaintext through encrypt/decrypt", () => {
    const plaintext = "Sensitive patient record #12345";
    const ciphertext = encrypt(plaintext);

    expect(ciphertext).not.toContain(plaintext);
    expect(decrypt(ciphertext)).toBe(plaintext);
  });

  it("produces different ciphertext for the same input (random IV)", () => {
    expect(encrypt("same-value")).not.toBe(encrypt("same-value"));
  });

  it("fails to decrypt tampered ciphertext (auth tag protects integrity)", () => {
    const ciphertext = encrypt("do-not-tamper");
    const payload = JSON.parse(Buffer.from(ciphertext, "base64").toString("utf8"));
    // Flip a byte in the encrypted data so the GCM auth tag no longer matches.
    const dataBuf = Buffer.from(payload.data, "base64");
    dataBuf[0] = dataBuf[0] ^ 0xff;
    payload.data = dataBuf.toString("base64");
    const tampered = Buffer.from(JSON.stringify(payload)).toString("base64");

    expect(() => decrypt(tampered)).toThrow();
  });
});
