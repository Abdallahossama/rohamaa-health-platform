// controllers/QueueController.ts
import { Request, Response } from "express";
import QueueService from "../services/QueueService";

class QueueController {
  async addToQueue(req: Request, res: Response) {
    try {
      const { campaignId, patientId, patientName } = req.body;

      // Validate required fields
      if (!campaignId || !patientId || !patientName) {
        res.status(400).json({
          success: false,
          error:
            "Missing required fields: campaignId, patientId, or patientName",
        });
        return;
      }

      const entry = await QueueService.addToQueue(
        campaignId,
        patientId,
        patientName
      );

      res.json({
        success: true,
        data: entry,
      });
    } catch (error: any) {
      console.error("Error adding to queue:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to add to queue",
      });
    }
  }

  async getQueue(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!campaignId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID is required",
        });
        return;
      }

      const queue = await QueueService.getQueue(campaignId);
      res.json(queue);
    } catch (error: any) {
      console.error("Error getting queue:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to get queue",
      });
    }
  }

  async updateStatus(req: Request, res: Response) {
    try {
      const { entryId } = req.params;
      const { status } = req.body;

      if (!entryId || !status) {
        res.status(400).json({
          success: false,
          error: "Entry ID and status are required",
        });
        return;
      }

      const entry = await QueueService.updateStatus(entryId, status);
      res.json({
        success: true,
        data: entry,
      });
    } catch (error: any) {
      console.error("Error updating status:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to update status",
      });
    }
  }

  async removeFromQueue(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;

      if (!campaignId || !patientId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID and Patient ID are required",
        });
        return;
      }

      const result = await QueueService.removeFromQueue(campaignId, patientId);

      res.json({
        success: true,
        message: "Patient removed from queue successfully",
      });
    } catch (error: any) {
      console.error("Error removing from queue:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to remove from queue",
      });
    }
  }

  async getCurrentPatient(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!campaignId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID is required",
        });
        return;
      }

      const patient = await QueueService.getCurrentPatient(campaignId);
      res.json(patient);
    } catch (error: any) {
      console.error("Error getting current patient:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to get current patient",
      });
    }
  }

  async markNoShow(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!campaignId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID is required",
        });
        return;
      }

      const result = await QueueService.markNoShow(campaignId);
      res.json({
        success: true,
        message: "Patient marked as no-show successfully",
      });
    } catch (error: any) {
      console.error("Error marking no-show:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to mark as no-show",
      });
    }
  }

  async completeSession(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;
      const { sessionData } = req.body;

      if (!campaignId || !patientId) {
        console.error("[QueueController.completeSession] Missing required parameters");
        res.status(400).json({
          success: false,
          error: "Campaign ID and Patient ID are required",
        });
        return;
      }

      const entry = await QueueService.completeSession(
        campaignId,
        patientId,
        sessionData || {}
      );

      res.json({
        success: true,
        data: entry,
      });
    } catch (error: any) {
      console.error("[QueueController.completeSession] ❌ Error:", error.message);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to complete session",
      });
    }
  }

  async callPatient(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;
      const { doctorId } = req.body;

      if (!campaignId || !doctorId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID and Doctor ID are required",
        });
        return;
      }

      const patient = await QueueService.callPatient(campaignId, doctorId);

      if (!patient) {
        res.status(404).json({
          success: false,
          message: "No patients waiting in queue",
        });
        return;
      }

      res.json({
        success: true,
        data: patient,
      });
    } catch (error: any) {
      console.error("Error calling patient:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to call patient",
      });
    }
  }

  async releasePatient(req: Request, res: Response) {
    try {
      const { entryId } = req.params;

      if (!entryId) {
        res.status(400).json({
          success: false,
          error: "Entry ID is required",
        });
        return;
      }

      const patient = await QueueService.releasePatient(entryId);

      res.json({
        success: true,
        data: patient,
      });
    } catch (error: any) {
      console.error("Error releasing patient:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to release patient",
      });
    }
  }

  async getWaitingPatients(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!campaignId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID is required",
        });
        return;
      }

      const patients = await QueueService.getWaitingPatients(campaignId);
      res.json(patients);
    } catch (error: any) {
      console.error("Error getting waiting patients:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to get waiting patients",
      });
    }
  }

  async skipPatient(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;

      if (!campaignId || !patientId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID and Patient ID are required",
        });
        return;
      }

      const result = await QueueService.skipPatient(campaignId, patientId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error skipping patient:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to skip patient",
      });
    }
  }

  async holdPatient(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;

      if (!campaignId || !patientId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID and Patient ID are required",
        });
        return;
      }

      const result = await QueueService.holdPatient(campaignId, patientId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error putting patient on hold:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to put patient on hold",
      });
    }
  }

  async getSkippedPatients(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!campaignId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID is required",
        });
        return;
      }

      const patients = await QueueService.getSkippedPatients(campaignId);
      res.json(patients);
    } catch (error: any) {
      console.error("Error getting skipped patients:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to get skipped patients",
      });
    }
  }

  async returnSkippedPatient(req: Request, res: Response) {
    try {
      const { campaignId, patientId } = req.params;

      if (!campaignId || !patientId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID and Patient ID are required",
        });
        return;
      }

      const entry = await QueueService.returnSkippedPatient(
        campaignId,
        patientId
      );

      res.json({
        success: true,
        data: entry,
      });
    } catch (error: any) {
      console.error("Error returning skipped patient:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to return skipped patient",
      });
    }
  }

  async getHeldPatients(req: Request, res: Response) {
    try {
      const { campaignId, doctorId } = req.params;

      if (!campaignId || !doctorId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID and Doctor ID are required",
        });
        return;
      }

      const patients = await QueueService.getHeldPatients(campaignId, doctorId);
      res.json(patients);
    } catch (error: any) {
      console.error("Error getting held patients:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to get held patients",
      });
    }
  }

  async getOnHoldPatients(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;

      if (!campaignId) {
        res.status(400).json({
          success: false,
          error: "Campaign ID is required",
        });
        return;
      }

      const patients = await QueueService.getOnHoldPatients(campaignId);
      res.json(patients);
    } catch (error: any) {
      console.error("Error getting on-hold patients:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to get on-hold patients",
      });
    }
  }

}

export default new QueueController();
