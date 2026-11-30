import { z } from "zod";

/** MongoDB ObjectId as a 24-char hex string. */
export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id format");

/**
 * Saudi mobile number: 5XXXXXXXX with an optional 966 prefix.
 * A missing value yields the PHONE_NUMBER_REQUIRED code the frontend translates.
 */
export const phoneNumber = z
  .string({ error: "PHONE_NUMBER_REQUIRED" })
  .transform((v) => v.replace(/\s/g, ""))
  .pipe(z.string().regex(/^(966)?5[0-9]{8}$/, "Invalid phone number format"));

/** Six-digit one-time password. */
export const otp = z
  .string({ error: "OTP is required" })
  .regex(/^[0-9]{6}$/, "Invalid OTP format");

export const idParams = z.object({ id: objectId });
