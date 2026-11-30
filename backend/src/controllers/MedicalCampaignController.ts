import { Request, Response, NextFunction } from "express"; // Import NextFunction
import MedicalCampaignService from "../services/MedicalCampaignService";
import MedicalCampaign from "../models/MedicalCampaignModel";
import PatientCampaign from "../models/PatientCampaignModel";

class MedicalCampaignController {
  // Modified to return a middleware function
  getstatusCampaign(CampaignStatus: "قيد التنفيذ" | "تمت") {
    return async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<any> => {
      try {
        const activeCampaigns = await MedicalCampaignService.getStatusampaign(
          CampaignStatus
        );
        res.status(200).json(activeCampaigns); // Changed status to 200 for GET success
      } catch (error: any) {
        // Pass error to the next middleware (Express's error handler)
        next(error); // Using next(error) is a standard way to handle async errors in Express
      }
    };
  }

  async createCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      // Validate campaign name is provided
      if (!req.body.campaignName || req.body.campaignName.trim() === "") {
        return res.status(400).json({
          success: false,
          message: "Campaign name is required",
        });
      }

      const campaign = await MedicalCampaignService.createCampaign(req.body);

      res.status(201).json(campaign);
    } catch (error: any) {
      console.error("Error creating campaign:", error);
      next(error);
    }
  }

  async getAllCampaigns(req: Request, res: Response, next: NextFunction) {
    try {
      const campaigns = await MedicalCampaignService.getAllCampaigns();
      res.json(campaigns);
    } catch (error: any) {
      next(error);
    }
  }

  async getCampaignById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({ message: "Campaign ID is required" });
        return;
      }
      const campaign = await MedicalCampaignService.getCampaignById(
        req.params.id
      );
      if (!campaign) {
        res.status(404).json({ message: "Campaign not found" });
        return;
      }
      res.json(campaign);
    } catch (error: any) {
      next(error);
    }
  }

  // Public endpoint to get campaign status for attendance pages
  async getPublicCampaignStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({ message: "Campaign ID is required" });
        return;
      }
      
      const campaign = await MedicalCampaignService.getCampaignById(id);
      if (!campaign) {
        res.status(404).json({ message: "Campaign not found" });
        return;
      }
      
      // Return only necessary public information
      res.json({
        _id: campaign._id,
        campaignName: campaign.campaignName,
        campaignRepetitionCount: campaign.campaignRepetitionCount,
        status: campaign.status,
        date: campaign.date,
        executionLocation: campaign.executionLocation,
      });
    } catch (error: any) {
      next(error);
    }
  }

  async updateCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: "Campaign ID is required",
        });
      }

      const updatedCampaign = await MedicalCampaignService.updateCampaign(
        id,
        req.body
      );

      if (!updatedCampaign) {
        return res.status(404).json({
          success: false,
          message: "Campaign not found",
        });
      }

      res.json({
        success: true,
        message: "Campaign updated successfully",
        campaign: updatedCampaign,
      });
    } catch (error: any) {
      console.error("ERROR in updateCampaign controller:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Internal server error",
      });
    }
  }

  // Soft delete - Move to recycle bin
  async deleteCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "Campaign ID is required" });
      }
      
      // Get user ID from authenticated request if available
      const userId = (req as any).user?.id;
      
      const deletedCampaign = await MedicalCampaignService.deleteCampaign(
        id,
        userId
      );
      if (!deletedCampaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }
      res.json({ 
        message: "Campaign moved to recycle bin successfully",
        campaign: deletedCampaign,
        scheduledForDeletion: deletedCampaign.scheduledForDeletion
      });
    } catch (error: any) {
      next(error);
    }
  }

  // Get all campaigns in recycle bin
  async getRecycleBin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const campaigns = await MedicalCampaignService.getRecycleBinCampaigns();
      res.json({ campaigns });
    } catch (error: any) {
      next(error);
    }
  }

  // Restore campaign from recycle bin
  async restoreCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "Campaign ID is required" });
      }
      
      const restored = await MedicalCampaignService.restoreCampaign(id);
      if (!restored) {
        return res.status(404).json({ message: "Campaign not found in recycle bin" });
      }
      res.json({ 
        message: "Campaign restored successfully", 
        campaign: restored 
      });
    } catch (error: any) {
      next(error);
    }
  }

  // Active campaigns with current patient counts (for statistics live tracker)
  async getActiveCampaignsWithCounts(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const activeCampaigns = await MedicalCampaign.find({
        status: "قيد التنفيذ",
        isDeleted: { $ne: true },
      }).lean();

      if (activeCampaigns.length === 0) {
        return res.status(200).json([]);
      }

      const campaignIds = activeCampaigns.map((c) => c._id);

      const patientCounts = await PatientCampaign.aggregate([
        { $match: { campaignId: { $in: campaignIds } } },
        { $group: { _id: "$campaignId", currentPatients: { $sum: 1 } } },
      ]);

      const countsMap: Record<string, number> = {};
      for (const item of patientCounts) {
        countsMap[item._id.toString()] = item.currentPatients;
      }

      const result = activeCampaigns.map((campaign) => ({
        _id: campaign._id,
        campaignName: campaign.campaignName,
        campaignRepetitionCount: campaign.campaignRepetitionCount,
        date: campaign.date,
        executionLocation: campaign.executionLocation,
        region: campaign.region,
        city: campaign.city,
        status: campaign.status,
        expectedPatients: campaign.expectedPatients ?? null,
        currentPatients: countsMap[campaign._id.toString()] ?? 0,
      }));

      res.status(200).json(result);
    } catch (error: any) {
      next(error);
    }
  }
}

export default new MedicalCampaignController();
