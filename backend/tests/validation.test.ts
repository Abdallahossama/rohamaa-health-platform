import {
  createUserSchema,
  updateUserSchema,
  loginSchema,
  portalLoginSchema,
  portalVerifyOtpSchema,
  campaignPhoneSchema,
  objectId,
} from "../src/validation";

describe("loginSchema", () => {
  it("accepts email or id with a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ id: "1001", password: "x" }).success).toBe(true);
  });

  it("rejects missing identifier, missing password and NoSQL operator objects", () => {
    expect(loginSchema.safeParse({ password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: { $ne: null }, password: "x" }).success).toBe(false);
  });
});

describe("user schemas", () => {
  const valid = {
    personId: "1001",
    name: "Dr. Test",
    email: "Test@Example.com",
    password: "Str0ng!pass",
    role: "doctor",
    dateAdded: "2026-01-01",
  };

  it("normalises email and accepts a valid user", () => {
    const r = createUserSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("test@example.com");
  });

  it("rejects unknown roles and short passwords", () => {
    expect(createUserSchema.safeParse({ ...valid, role: "superuser" }).success).toBe(false);
    expect(createUserSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
  });

  it("strips unknown keys on update (no mass assignment)", () => {
    const r = updateUserSchema.safeParse({ name: "New", isAdmin: true });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toEqual({ name: "New" });
  });

  it("rejects an empty update", () => {
    expect(updateUserSchema.safeParse({}).success).toBe(false);
  });
});

describe("patient schemas", () => {
  it("normalises phone numbers and validates format", () => {
    const r = portalLoginSchema.safeParse({ phoneNumber: "5 0123 4567" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.phoneNumber).toBe("501234567");
    expect(portalLoginSchema.safeParse({ phoneNumber: "12345" }).success).toBe(false);
  });

  it("reports PHONE_NUMBER_REQUIRED when missing", () => {
    const r = portalLoginSchema.safeParse({});
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("PHONE_NUMBER_REQUIRED");
  });

  it("requires a 6-digit OTP", () => {
    expect(portalVerifyOtpSchema.safeParse({ phoneNumber: "501234567", otp: "123456" }).success).toBe(true);
    expect(portalVerifyOtpSchema.safeParse({ phoneNumber: "501234567", otp: "12ab" }).success).toBe(false);
  });

  it("allows an optional campaignId but rejects malformed ones", () => {
    expect(campaignPhoneSchema.safeParse({ phoneNumber: "501234567" }).success).toBe(true);
    expect(campaignPhoneSchema.safeParse({ phoneNumber: "501234567", campaignId: "nope" }).success).toBe(false);
    expect(objectId.safeParse("507f1f77bcf86cd799439011").success).toBe(true);
  });
});
