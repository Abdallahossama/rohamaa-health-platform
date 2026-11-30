// models/OtpVerification.ts
import { Schema, model } from "mongoose";

const otpVerificationSchema = new Schema({
  phoneNumber: { type: String, required: true },
  otp: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL index
});

export default model("OtpVerification", otpVerificationSchema);
