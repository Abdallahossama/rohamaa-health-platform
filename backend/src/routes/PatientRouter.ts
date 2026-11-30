import { Router, Request, Response } from "express";
import PatientController from "../controllers/PatientController";
import PatientModel from "../models/PatientModel";
import PatientCampaignModel from "../models/PatientCampaignModel";
import MedicalCampaignModel from "../models/MedicalCampaignModel";
import OtpVerification from "../models/OtpVerificationModel";
import PatientServices from "../services/PatientServices";
import patientAuthMiddleware, {
  generatePatientToken,
} from "../middleware/patientAuthMiddleware";
import {
  isValidString,
  isValidPhoneNumber,
  isValidOTP,
} from "../utils/inputValidation";

import {
  validate,
  campaignPhoneSchema,
  campaignVerifyOtpSchema,
  portalLoginSchema,
  portalVerifyOtpSchema,
} from "../validation";

const patientRouter = Router();

// --- Existing public routes ---
patientRouter.get(
  "/get-patient-age-and-name/:patientId",
  PatientController.getPatientAgeAndName
);
patientRouter.post(
  "/generate-OTP-Signup",
  validate(campaignPhoneSchema),
  PatientController.generateOTPSignup
);
patientRouter.post(
  "/verify-otp",
  validate(campaignVerifyOtpSchema),
  PatientController.verifyOtp
);
patientRouter.post(
  "/login",
  validate(campaignPhoneSchema),
  PatientController.logInPatient
);
patientRouter.post("/signup", PatientController.savePatient);

// --- Patient Portal routes ---

// POST /api/patient/portal/login — send OTP for portal login (no campaignId)
patientRouter.post("/portal/login", validate(portalLoginSchema), async (req: Request, res: Response) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber || !isValidString(phoneNumber)) {
      res.status(400).json({ message: "PHONE_NUMBER_REQUIRED" });
      return;
    }
    if (!isValidPhoneNumber(phoneNumber)) {
      res.status(400).json({ message: "Invalid phone number format" });
      return;
    }

    const patient = await PatientModel.findOne({ phoneNumber });
    if (!patient) {
      res.status(404).json({ message: "PATIENT_NOT_FOUND" });
      return;
    }

    const OTP = await PatientServices.generateOTP(patient.phoneNumber);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await OtpVerification.findOneAndUpdate(
      { phoneNumber },
      { otp: OTP, expiresAt },
      { upsert: true, new: true }
    );

    res.status(200).json({ message: "OTP_SENT" });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/patient/portal/verify-otp — verify OTP + return patient JWT
patientRouter.post(
  "/portal/verify-otp",
  validate(portalVerifyOtpSchema),
  async (req: Request, res: Response) => {
    try {
      const { phoneNumber, otp } = req.body;

      if (!phoneNumber || !otp) {
        res.status(400).json({ message: "PHONE_OTP_REQUIRED" });
        return;
      }
      if (!isValidString(phoneNumber) || !isValidString(otp)) {
        res.status(400).json({ message: "Invalid input format" });
        return;
      }
      if (!isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }
      if (!isValidOTP(otp)) {
        res.status(400).json({ message: "Invalid OTP format" });
        return;
      }

      const record = await OtpVerification.findOne({ phoneNumber, otp });
      if (!record) {
        res.status(400).json({ message: "INVALID_OTP" });
        return;
      }
      if (record.expiresAt < new Date()) {
        res.status(400).json({ message: "OTP_EXPIRED" });
        return;
      }

      const patient = await PatientModel.findOne({ phoneNumber });
      if (!patient) {
        res.status(404).json({ message: "PATIENT_NOT_FOUND" });
        return;
      }

      await OtpVerification.deleteOne({ _id: record._id });

      const patientId = (patient._id as any).toString();
      const token = generatePatientToken(patientId, phoneNumber);

      res.cookie("patientAccessToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        domain:
          process.env.NODE_ENV === "production"
            ? process.env.COOKIE_DOMAIN || undefined
            : undefined,
        maxAge: 60 * 60 * 1000, // 1 hour
      });

      res.status(200).json({
        success: true,
        patientAccessToken: token,
        patient: {
          id: patientId,
          fullName: patient.fullName,
        },
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// POST /api/patient/portal/logout — clear patient cookie
patientRouter.post("/portal/logout", (_req: Request, res: Response) => {
  res.clearCookie("patientAccessToken");
  res.status(200).json({ success: true, message: "Logged out" });
});

// GET /api/patient/portal/history — patient's campaign history
patientRouter.get(
  "/portal/history",
  patientAuthMiddleware,
  async (req: Request, res: Response) => {
    try {
      const patientId = (req as any).patientId;

      const history = await PatientCampaignModel.find({ patientId })
        .populate("campaignId", "campaignName date executionLocation city region")
        .sort({ visitDate: -1 });

      const patient = await PatientModel.findById(patientId).select(
        "fullName phoneNumber"
      );

      res.status(200).json({
        success: true,
        data: { history, patient },
      });
    } catch (error: any) {
      console.error("Error fetching patient portal history:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }
);

// GET /api/patient/portal/campaign/:campaignId — single campaign detail for this patient
patientRouter.get(
  "/portal/campaign/:campaignId",
  patientAuthMiddleware,
  async (req: Request, res: Response) => {
    try {
      const patientId = (req as any).patientId;
      const { campaignId } = req.params;

      const records = await PatientCampaignModel.find({
        patientId,
        campaignId,
      })
        .populate(
          "campaignId",
          "campaignName date executionLocation city region campaignRepetitionCount"
        )
        .sort({ visitDate: -1 });

      if (!records || records.length === 0) {
        res.status(404).json({
          success: false,
          message: "No records found for this campaign",
        });
        return;
      }

      const patient = await PatientModel.findById(patientId).select(
        "fullName phoneNumber birthDate gender"
      );

      const campaign = await MedicalCampaignModel.findById(campaignId).select(
        "campaignName date executionLocation city region campaignRepetitionCount"
      );

      res.status(200).json({
        success: true,
        data: { records, patient, campaign },
      });
    } catch (error: any) {
      console.error("Error fetching patient portal campaign detail:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }
);

export default patientRouter;
