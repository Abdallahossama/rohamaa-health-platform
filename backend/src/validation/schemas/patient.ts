import { z } from "zod";
import { objectId, otp, phoneNumber } from "./common";

/** POST /patient/portal/login */
export const portalLoginSchema = z.object({ phoneNumber });

/** POST /patient/portal/verify-otp */
export const portalVerifyOtpSchema = z.object({ phoneNumber, otp });

/** POST /patient/generate-OTP-Signup and /patient/login (campaignId optional) */
export const campaignPhoneSchema = z.object({
  phoneNumber,
  campaignId: objectId.optional(),
});

/** POST /patient/verify-otp */
export const campaignVerifyOtpSchema = z.object({
  phoneNumber,
  otp,
  campaignId: objectId.optional(),
});
