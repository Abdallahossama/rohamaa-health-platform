import {
  isValidString,
  isValidObjectId,
  isValidPhoneNumber,
  isValidEmail,
  isValidOTP,
  containsNoSQLOperators,
  sanitizeString,
} from "../src/utils/inputValidation";

describe("inputValidation", () => {
  describe("isValidObjectId", () => {
    it("accepts a 24-char hex string", () => {
      expect(isValidObjectId("507f1f77bcf86cd799439011")).toBe(true);
    });
    it("rejects wrong length, non-hex, or non-string input", () => {
      expect(isValidObjectId("123")).toBe(false);
      expect(isValidObjectId("zzzf1f77bcf86cd799439011")).toBe(false);
      expect(isValidObjectId({ $ne: null } as any)).toBe(false);
    });
  });

  describe("isValidPhoneNumber", () => {
    it("accepts Saudi mobile formats", () => {
      expect(isValidPhoneNumber("512345678")).toBe(true);
      expect(isValidPhoneNumber("966512345678")).toBe(true);
    });
    it("rejects malformed numbers and injection objects", () => {
      expect(isValidPhoneNumber("123")).toBe(false);
      expect(isValidPhoneNumber("612345678")).toBe(false);
      expect(isValidPhoneNumber({ $gt: "" } as any)).toBe(false);
    });
  });

  describe("isValidOTP", () => {
    it("accepts exactly 6 digits", () => {
      expect(isValidOTP("123456")).toBe(true);
    });
    it("rejects wrong length / non-digit / non-string", () => {
      expect(isValidOTP("12345")).toBe(false);
      expect(isValidOTP("abcdef")).toBe(false);
      expect(isValidOTP(123456 as any)).toBe(false);
    });
  });

  describe("isValidEmail", () => {
    it("accepts a valid email", () => {
      expect(isValidEmail("user@example.com")).toBe(true);
    });
    it("rejects invalid emails", () => {
      expect(isValidEmail("not-an-email")).toBe(false);
      expect(isValidEmail({ $ne: null } as any)).toBe(false);
    });
  });

  describe("isValidString", () => {
    it("distinguishes non-empty strings from injection objects", () => {
      expect(isValidString("hello")).toBe(true);
      expect(isValidString("")).toBe(false);
      expect(isValidString({ $ne: null })).toBe(false);
    });
  });

  describe("containsNoSQLOperators", () => {
    it("detects Mongo operators, including nested ones", () => {
      expect(containsNoSQLOperators({ email: { $ne: null } })).toBe(true);
      expect(containsNoSQLOperators({ a: { b: { $gt: 1 } } })).toBe(true);
    });
    it("passes clean objects", () => {
      expect(containsNoSQLOperators({ email: "user@example.com" })).toBe(false);
    });
  });

  describe("sanitizeString", () => {
    it("removes angle brackets and quotes, then trims", () => {
      expect(sanitizeString('  <a>"hi"</a>  ')).toBe("ahi/a");
    });
    it("returns an empty string for non-string input", () => {
      expect(sanitizeString({ $ne: null })).toBe("");
    });
  });
});
