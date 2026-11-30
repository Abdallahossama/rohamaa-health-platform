import { Request, Response } from "express";
import PatientCampaignModel from "../models/PatientCampaignModel";
import PatientModel from "../models/PatientModel";
import MedicalCampaignModel from "../models/MedicalCampaignModel";
import mongoose from "mongoose";
import PatientCampaignService from "../services/PatientCampaignService";
import PatientServices from "../services/PatientServices";

// Helper function to check if two dates are on the same day
const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

class PatientCampaignController {
  // Create new patient campaign record
  async createPatientCampaign(req: Request, res: Response) {
    try {
      const { patientId, campaignId, healthData } = req.body;

      // Validate required fields
      if (!patientId || !campaignId || !healthData) {
        res.status(400).json({
          success: false,
          message: "Patient ID, Campaign ID, and health data are required",
        });
        return;
      }

      // Check if patient campaign already exists for this campaign TODAY
      // Query MongoDB directly for today's record (much faster than fetching all and filtering)
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      const todayRecord = await PatientCampaignModel.findOne({
        patientId,
        campaignId,
        visitDate: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
      });

      if (todayRecord) {
        // Update today's record (practitioner editing same-day data)
        todayRecord.healthData = healthData;
        todayRecord.visitDate = new Date();
        await todayRecord.save();

        res.status(200).json({
          success: true,
          message: "Patient campaign updated successfully",
          data: todayRecord,
        });
        return;
      }

      // If no record from today, create a new one (even if records from other days exist)

      // Create new patient campaign record
      const patientCampaign = new PatientCampaignModel({
        patientId,
        campaignId,
        healthData,
        visitDate: new Date(),
      });

      await patientCampaign.save();

      // Send patient notes if present
      if (healthData?.patientNotes) {
        const patient = await PatientModel.findById(patientId);
        if (patient && patient.phoneNumber) {
          await PatientServices.sendPatientNotes(
            healthData.patientNotes,
            patient.phoneNumber
          );
        }
      }

      res.status(201).json({
        success: true,
        message: "Patient campaign created successfully",
        data: patientCampaign,
      });
    } catch (error: any) {
      console.error("Error creating patient campaign:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Get patient history - simple fetch
  async getPatientHistory(req: Request, res: Response) {
    try {
      const { patientId } = req.params;

      const history = await PatientCampaignModel.find({ patientId })
        .populate("campaignId", "campaignName date executionLocation")
        .sort({ visitDate: -1 });

      res.status(200).json(history);
    } catch (error: any) {
      console.error("Error fetching patient history:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Update patient notes
  async updateNotes(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;
      const { patientNotes, campaignNotes } = req.body;

      if (
        !mongoose.Types.ObjectId.isValid(campaignId) ||
        !mongoose.Types.ObjectId.isValid(patientId)
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid Campaign ID or Patient ID",
        });
        return;
      }

      // Query MongoDB directly for today's record first (faster)
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      let recordToUpdate = await PatientCampaignModel.findOne({
        patientId,
        campaignId,
        visitDate: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
      });

      // If no record from today, get the most recent one
      if (!recordToUpdate) {
        recordToUpdate = await PatientCampaignModel.findOne({
          patientId,
          campaignId,
        }).sort({ visitDate: -1 });
      }

      if (!recordToUpdate) {
        res.status(404).json({
          success: false,
          message: "Patient campaign record not found",
        });
        return;
      }
      recordToUpdate.patientNotes = patientNotes;
      recordToUpdate.campaignNotes = campaignNotes;
      const updatedRecord = await recordToUpdate.save();

      // Send patient notes if present
      if (updatedRecord.patientNotes) {
        const patient = await PatientModel.findById(patientId);
        if (patient && patient.phoneNumber) {
          await PatientServices.sendPatientNotes(
            updatedRecord.patientNotes,
            patient.phoneNumber
          );
        }
      }

      res.status(200).json({
        success: true,
        message: "Notes updated successfully",
        data: updatedRecord,
      });
    } catch (error: any) {
      console.error("Error updating patient notes:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Get campaign analytics including disease statistics
  async getCampaignAnalytics(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(campaignId)) {
        res.status(400).json({
          success: false,
          message: "Invalid campaign ID",
        });
        return;
      }

      // Use the service to get proper analytics with disease statistics and pressure analysis
      const analytics = await PatientCampaignService.getCampaignAnalytics(
        campaignId
      );
      if (!analytics) {
        res.status(200).json({
          success: false,
          message: "No analytics data found for this campaign",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: analytics,
      });
    } catch (error: any) {
      console.error("Error fetching campaign analytics:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Get campaign notes
  async getCampaignNotes(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(campaignId)) {
        res.status(400).json({
          success: false,
          message: "Invalid campaign ID",
        });
        return;
      }

      const notes = await PatientCampaignModel.find({ campaignId })
        .populate("patientId", "fullName phoneNumber birthDate gender")
        .select(
          "patientId patientNotes campaignNotes deliveredStatus visitDate healthData.vitals.oxygenSaturation"
        )
        .sort({ visitDate: -1 });

      const medicalCampaign = await MedicalCampaignModel.findById(campaignId);
      if (!medicalCampaign) {
        res.status(404).json({
          success: false,
          message: "Medical campaign not found",
        });
        return;
      }

      // Transform notes to include deliveredStatus explicitly
      const transformedNotes = notes.map((note) => ({
        _id: note._id, // Add unique document ID for React keys
        patientId: note.patientId,
        patientNotes: note.patientNotes,
        campaignNotes: note.campaignNotes,
        deliveredStatus: note.deliveredStatus || false, // Fixed typo: was DeliveredStatus
        visitDate: note.visitDate,
      }));

      res.status(200).json({
        success: true,
        data: {
          notes: transformedNotes,
          medicalCampaign: {
            executionLocation: medicalCampaign!.executionLocation,
            date: medicalCampaign!.date,
            campaignName: medicalCampaign!.campaignName,
            campaignRepetitionCount: medicalCampaign!.campaignRepetitionCount,
          },
        },
      });
    } catch (error: any) {
      console.error("Error fetching campaign notes:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Edit delivered status (keeping existing functionality)
  async editDeliveredStatus(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;
      const { deliveredStatus } = req.body;

      if (
        !mongoose.Types.ObjectId.isValid(campaignId) ||
        !mongoose.Types.ObjectId.isValid(patientId)
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid Campaign ID or Patient ID",
        });
        return;
      }

      // Query MongoDB directly for today's record first (faster)
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      let recordToUpdate = await PatientCampaignModel.findOne({
        patientId,
        campaignId,
        visitDate: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
      });

      // If no record from today, get the most recent one
      if (!recordToUpdate) {
        recordToUpdate = await PatientCampaignModel.findOne({
          patientId,
          campaignId,
        }).sort({ visitDate: -1 });
      }

      if (!recordToUpdate) {
        res.status(404).json({
          success: false,
          message: "Patient campaign record not found",
        });
        return;
      }
      recordToUpdate.deliveredStatus = Boolean(deliveredStatus);
      
      const savedRecord = await recordToUpdate.save();

      res.status(200).json({
        success: true,
        message: "Delivered status updated successfully",
        data: {
          deliveredStatus: savedRecord.deliveredStatus,
          patientId: savedRecord.patientId,
          campaignId: savedRecord.campaignId,
        },
      });
    } catch (error: any) {
      console.error("Error updating delivered status:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Edit delivered status by specific record ID (new method)
  async editDeliveredStatusByRecordId(req: Request, res: Response) {
    try {
      const { recordId } = req.params;
      const { deliveredStatus } = req.body;

      if (!mongoose.Types.ObjectId.isValid(recordId)) {
        res.status(400).json({
          success: false,
          message: "Invalid Record ID",
        });
        return;
      }

      const record = await PatientCampaignModel.findById(recordId);

      if (!record) {
        res.status(404).json({
          success: false,
          message: "Patient campaign record not found",
        });
        return;
      }

      record.deliveredStatus = Boolean(deliveredStatus);
      const savedRecord = await record.save();

      res.status(200).json({
        success: true,
        message: "Delivered status updated successfully",
        data: {
          _id: savedRecord._id,
          deliveredStatus: savedRecord.deliveredStatus,
          patientId: savedRecord.patientId,
          campaignId: savedRecord.campaignId,
        },
      });
    } catch (error: any) {
      console.error("Error updating delivered status:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }
}

export default new PatientCampaignController();
