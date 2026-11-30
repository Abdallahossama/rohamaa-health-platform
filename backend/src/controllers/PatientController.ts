import { Request, Response } from "express";
import PatientModel from "../models/PatientModel";
import PatientServices from "../services/PatientServices";
import OtpVerification from "../models/OtpVerificationModel";
import QueueService from "../services/QueueService";
import QueueEntryModel from "../models/QueueEntryModel";
import { Types } from "mongoose";
import { isValidString, isValidPhoneNumber, isValidOTP } from "../utils/inputValidation";

// Helper function to check if two dates are on the same day
const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

class PatientController {
  // Get patient age by ID
  async getPatientAgeAndName(req: Request, res: Response) {
    try {
      const { patientId } = req.params;

      if (!patientId) {
        res.status(400).json({ message: "Patient patientId is required" });
        return;
      }
      const patient = await PatientModel.findById(patientId);
      if (!patient) {
        res.status(404).json({ message: "Patient not found" });
        return;
      }

      const age = PatientServices.calcAge(patient.birthDate);

      res.status(200).json({
        data: {
          patientAge: age,
          patientName: patient.fullName,
        },
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  // Register (signup) a new patient with OTP validation
  async savePatient(req: Request, res: Response) {
    try {
      const {
        fullName,
        idType,
        idNumber,
        phoneNumber,
        birthDate,
        region,
        gender,
        city,
        nationality,
        district,
        maritalStatus,
        otp,
        campaignId,
      } = req.body;

      // Validate required fields
      if (
        !fullName ||
        !idType ||
        !idNumber ||
        !phoneNumber ||
        !birthDate ||
        !region ||
        !gender ||
        !city ||
        !nationality ||
        !district ||
        !maritalStatus ||
        !otp ||
        !campaignId
      ) {
        res.status(400).json({ message: "All fields and OTP are required" });
        return;
      }
      // Validate OTP
      const record = await OtpVerification.findOne({ phoneNumber, otp });
      if (!record) {
        res.status(400).json({ message: "INVALID_OTP" });
        return;
      }
      if (record.expiresAt < new Date()) {
        res.status(400).json({ message: "OTP_EXPIRED" });
        return;
      }

      // Check if patient already exists by phoneNumber
      let patient = await PatientModel.findOne({ phoneNumber });
      
      if (patient) {
        // Patient exists - check if already registered today
        const patientIdStr = (patient._id as Types.ObjectId).toString();
        
        // Find ALL queue entries for this patient in this campaign
        const queueEntries = await QueueEntryModel.find({
          campaignId,
          patientId: patientIdStr,
        }).sort({ createdAt: -1 });
        
        if (queueEntries.length > 0) {
          const today = new Date();
          
          // Check for any entry from today (regardless of status)
          const todayEntry = queueEntries.find(entry => 
            isSameDay(new Date(entry.calledAt), today)
          );
          
          if (todayEntry) {
            res.status(409).json({ 
              message: "PATIENT_ALREADY_REGISTERED_TODAY",
              waitingNumber: todayEntry.waitingNumber,
              status: todayEntry.status
            });
            return;
          }
          
          // Check if actively in queue
          const activeEntry = queueEntries.find(entry => 
            ["waiting", "called", "in-progress"].includes(entry.status)
          );
          
          if (activeEntry) {
            res.status(409).json({ 
              message: "PATIENT_ALREADY_IN_CAMPAIGN_QUEUE",
              waitingNumber: activeEntry.waitingNumber 
            });
            return;
          }
        }
      } else {
        // New patient - create their record
        patient = await PatientModel.create({
          fullName,
          idType,
          idNumber,
          phoneNumber,
          birthDate,
          region,
          gender,
          city,
          nationality,
          district,
          maritalStatus,
        });
      }

      // Add to queue (works for both new and existing patients)
      try {
        const queueEntry: any = await QueueService.addToQueue(
          campaignId,
          patient._id,
          patient.fullName
        );

        // Remove OTP record after successful registration
        await OtpVerification.deleteOne({ _id: record._id });

        // Return waiting number
        res.status(201).json({
          message: "PATIENT_REGISTERED_SUCCESSFULLY",
          waitingNumber: queueEntry.waitingNumber,
        });
      } catch (queueError: any) {
        console.error("Error adding patient to queue:", queueError);
        // Return patient info even if queue add fails
        res.status(500).json({
          message: "QUEUE_ERROR",
          error: queueError.message,
          patientId: patient._id,
        });
      }
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  // Login patient by phone number (send OTP)
  async logInPatient(req: Request, res: Response) {
    try {
      const { phoneNumber, campaignId } = req.body;

      if (!phoneNumber) {
        res.status(400).json({ message: "PHONE_NUMBER_REQUIRED" });
        return;
      }

      // Security: Validate that phoneNumber is a string (prevent NoSQL injection)
      if (!isValidString(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      // Security: Validate phone number format
      if (!isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }
      const patient = await PatientModel.findOne({ phoneNumber });

      if (!patient) {
        res.status(404).json({ message: "PATIENT_NOT_FOUND" });
        return;
      }

      // If campaignId is provided, check if patient already registered today
      if (campaignId) {
        const patientIdStr = (patient._id as Types.ObjectId).toString();
        
        // Find ALL queue entries for this patient in this campaign
        const queueEntries = await QueueEntryModel.find({
          campaignId,
          patientId: patientIdStr,
        }).sort({ createdAt: -1 });
        
        if (queueEntries.length > 0) {
          const today = new Date();
          
          // Check for any entry from today
          const todayEntry = queueEntries.find(entry => 
            isSameDay(new Date(entry.calledAt), today)
          );
          
          if (todayEntry) {
            res.status(409).json({ 
              message: "PATIENT_ALREADY_REGISTERED_TODAY",
              waitingNumber: todayEntry.waitingNumber,
              status: todayEntry.status
            });
            return;
          }
          
          // Check if actively in queue
          const activeEntry = queueEntries.find(entry => 
            ["waiting", "called", "in-progress"].includes(entry.status)
          );
          
          if (activeEntry) {
            res.status(409).json({ 
              message: "PATIENT_ALREADY_IN_CAMPAIGN_QUEUE",
              waitingNumber: activeEntry.waitingNumber 
            });
            return;
          }
        }
      }

      const OTP = await PatientServices.generateOTP(patient.phoneNumber);

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now
      // Save or update OTP for this phone number
      await OtpVerification.findOneAndUpdate(
        { phoneNumber },
        { otp: OTP, expiresAt },
        { upsert: true, new: true }
      );
      // In production: send OTP via SMS here
      res.status(200).json({ message: "OTP_SENT", patientId: patient._id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async generateOTPSignup(req: Request, res: Response) {
    try {
      const { phoneNumber, campaignId } = req.body;
      if (!phoneNumber) {
        res.status(400).json({ message: "PHONE_NUMBER_REQUIRED" });
        return;
      }

      // Security: Validate that phoneNumber is a string (prevent NoSQL injection)
      if (!isValidString(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      // Security: Validate phone number format
      if (!isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      // Check if patient exists
      const patient = await PatientModel.findOne({ phoneNumber });
      
      // If patient exists, check their queue status
      if (patient && campaignId) {
        const patientIdStr = (patient._id as Types.ObjectId).toString();
        
        // Find ALL queue entries for this patient in this campaign
        const queueEntries = await QueueEntryModel.find({
          campaignId,
          patientId: patientIdStr,
        }).sort({ createdAt: -1 }); // Most recent first
        
        if (queueEntries.length > 0) {
          const today = new Date();
          
          // Check for any entry from today (regardless of status)
          const todayEntry = queueEntries.find(entry => 
            isSameDay(new Date(entry.calledAt), today)
          );
          
          if (todayEntry) {
            // Already registered today in this campaign
            res.status(409).json({ 
              message: "PATIENT_ALREADY_REGISTERED_TODAY",
              waitingNumber: todayEntry.waitingNumber,
              status: todayEntry.status
            });
            return;
          }
          
          // Check if actively in queue (waiting/called/in-progress)
          const activeEntry = queueEntries.find(entry => 
            ["waiting", "called", "in-progress"].includes(entry.status)
          );
          
          if (activeEntry) {
            // Has active session (not completed today, but still active)
            res.status(409).json({ 
              message: "PATIENT_ALREADY_IN_CAMPAIGN_QUEUE",
              waitingNumber: activeEntry.waitingNumber 
            });
            return;
          }
        }
        
        // Patient exists but can rejoin (different day, no active session)
        // Redirect to login for better UX
        res.status(200).json({ 
          message: "PATIENT_EXISTS_USE_LOGIN",
          shouldRedirectToLogin: true,
          phoneNumber: phoneNumber
        });
        return;
      }

      // New patient - generate OTP for signup
      const OTP = await PatientServices.generateOTP(phoneNumber);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

      // Save or update OTP for this phone number
      await OtpVerification.findOneAndUpdate(
        { phoneNumber },
        { otp: OTP, expiresAt },
        { upsert: true, new: true }
      );

      // In production: send OTP via SMS here
      res.status(200).json({ message: "OTP sent" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  // Add OTP verification endpoint
  async verifyOtp(req: Request, res: Response) {
    try {
      const { phoneNumber, otp, campaignId } = req.body;
      if (!phoneNumber || !otp) {
        res.status(400).json({ message: "PHONE_OTP_REQUIRED" });
        return;
      }

      // Security: Validate inputs are strings (prevent NoSQL injection)
      if (!isValidString(phoneNumber) || !isValidString(otp)) {
        res.status(400).json({ message: "Invalid input format" });
        return;
      }

      // Security: Validate phone number and OTP format
      if (!isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      if (!isValidOTP(otp)) {
        res.status(400).json({ message: "Invalid OTP format" });
        return;
      }

      // Validate OTP
      const record = await OtpVerification.findOne({ phoneNumber, otp });
      if (!record) {
        res.status(400).json({ message: "INVALID_OTP" });
        return;
      }

      if (record.expiresAt < new Date()) {
        res.status(400).json({ message: "OTP_EXPIRED" });
        return;
      }

      // Find patient
      const patient = await PatientModel.findOne({ phoneNumber });
      if (!patient) {
        res.status(404).json({ message: "PATIENT_NOT_FOUND" });
        return;
      }

      // Extract patient ID and name
      const patientId = (patient._id as Types.ObjectId).toString();
      const patientName = patient.fullName;

      // Check if already registered today in this campaign
      const queueEntries = await QueueEntryModel.find({
        campaignId,
        patientId: patientId,
      }).sort({ createdAt: -1 });
      
      if (queueEntries.length > 0) {
        const today = new Date();
        
        // Check for any entry from today
        const todayEntry = queueEntries.find(entry => 
          isSameDay(new Date(entry.calledAt), today)
        );
        
        if (todayEntry) {
          res.status(409).json({ 
            success: false,
            message: "PATIENT_ALREADY_REGISTERED_TODAY",
            waitingNumber: todayEntry.waitingNumber,
            status: todayEntry.status
          });
          return;
        }
        
        // Check if actively in queue
        const activeEntry = queueEntries.find(entry => 
          ["waiting", "called", "in-progress"].includes(entry.status)
        );
        
        if (activeEntry) {
          res.status(409).json({ 
            success: false,
            message: "PATIENT_ALREADY_IN_CAMPAIGN_QUEUE",
            waitingNumber: activeEntry.waitingNumber 
          });
          return;
        }
      }

      // Add to queue with improved error handling
      try {
        const queueEntry = await QueueService.addToQueue(
          campaignId,
          patientId,
          patientName
        );

        // Remove OTP record
        await OtpVerification.deleteOne({ _id: record._id });

        res.status(200).json({
          success: true,
          waitingNumber: queueEntry.waitingNumber,
          message: "PATIENT_ADDED_TO_QUEUE",
        });
      } catch (queueError: any) {
        console.error("Error adding to queue:", queueError);
        res.status(500).json({
          success: false,
          message: "QUEUE_ERROR",
          error: queueError.message,
        });
      }
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
}

export default new PatientController();
