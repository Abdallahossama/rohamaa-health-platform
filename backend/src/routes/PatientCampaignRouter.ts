import { Router } from "express";
import PatientCampaignController from "../controllers/PatientCampaignController";

const router = Router();

// Create patient campaign
router.post("/", PatientCampaignController.createPatientCampaign);

// Get patient history
router.get("/history/:patientId", PatientCampaignController.getPatientHistory);

// Update patient notes
router.put(
  "/:campaignId/:patientId/notes",
  PatientCampaignController.updateNotes
);

// Get campaign analytics
router.get(
  "/campaign-analytics/:campaignId",
  PatientCampaignController.getCampaignAnalytics
);

// Get campaign notes
router.get(
  "/campaign-notes/:campaignId",
  PatientCampaignController.getCampaignNotes
);

// Update delivered status - IMPORTANT: This route must be defined
router.put(
  "/:campaignId/:patientId/delivered-status",
  PatientCampaignController.editDeliveredStatus
);

// Update delivered status by record ID (new - more specific)
router.put(
  "/record/:recordId/delivered-status",
  PatientCampaignController.editDeliveredStatusByRecordId
);

export default router;
