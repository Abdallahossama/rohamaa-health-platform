// routes/QueueRouter.ts
import express from "express";
import QueueController from "../controllers/QueueController";

const queueRouter = express.Router();

// Add to queue
queueRouter.post("/queue", QueueController.addToQueue);

// Get current patient - Must come before the generic /:campaignId route
queueRouter.get(
  "/queue/:campaignId/current",
  QueueController.getCurrentPatient
);

// Get queue
queueRouter.get("/queue/:campaignId", QueueController.getQueue);

// Update status
queueRouter.put("/queue/:entryId/status", QueueController.updateStatus);

// Mark no-show
queueRouter.put("/queue/:campaignId/no-show", QueueController.markNoShow);

// Complete session
queueRouter.post(
  "/queue/:campaignId/:patientId/complete",
  QueueController.completeSession
);

// Remove from queue
queueRouter.delete(
  "/queue/:campaignId/:patientId",
  QueueController.removeFromQueue
);

// New routes for multi-doctor workflow
queueRouter.post("/queue/:campaignId/call", QueueController.callPatient);
queueRouter.put("/queue/:entryId/release", QueueController.releasePatient);

// Get waiting patients (only those with "waiting" status)
queueRouter.get(
  "/queue/:campaignId/waiting",
  QueueController.getWaitingPatients
);

// Get skipped patients
queueRouter.get(
  "/queue/:campaignId/skipped",
  QueueController.getSkippedPatients
);

// Get on-hold patients (all doctors) for a campaign
queueRouter.get(
  "/queue/:campaignId/on-hold",
  QueueController.getOnHoldPatients
);

// Skip patient
queueRouter.put(
  "/queue/:campaignId/:patientId/skip",
  QueueController.skipPatient
);

// Return skipped patient to queue
queueRouter.put(
  "/queue/:campaignId/:patientId/return",
  QueueController.returnSkippedPatient
);

// Put patient on hold
queueRouter.put(
  "/queue/:campaignId/:patientId/hold",
  QueueController.holdPatient
);

// Get held patients for a doctor
queueRouter.get(
  "/queue/:campaignId/held/:doctorId",
  QueueController.getHeldPatients
);

export default queueRouter;
