import MedicalCampaign, { IMedicalCampaign } from "../models/MedicalCampaignModel";
import { EndReport, StartReport } from "../models/ReportModels";
import path from "path";
import fs from "fs";
import { deleteFromCloudinary } from "../utils/uploadToCloudinary"; // Adjust the import based on your project structure

function getDaysRange(date: any) {
  if (!date || typeof date !== "string") return 0;
  let start = "",
    end = "";

  if (date.includes(" - ")) {
    [start, end] = date.split(" - ");
  } else if (date.includes(" to ")) {
    [start, end] = date.split(" to ");
  } else {
    start = end = date;
  }

  start = start.trim();
  end = end.trim();

  if (!start) return 0;

  const startDate = new Date(start);
  const endDate = end ? new Date(end) : new Date(start);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return 0;

  const diff = endDate.getTime() - startDate.getTime();
  return diff >= 0 ? Math.floor(diff / (1000 * 60 * 60 * 24)) + 1 : 0;
}

class MedicalCampaignService {
  async createCampaign(data: any) {
    // Normalise campaign name to avoid subtle mismatches (extra spaces, different casing, etc.)
    const rawName =
      typeof data.campaignName === "string" ? data.campaignName : "";
    const normalizedName = rawName.trim().replace(/\s+/g, " ");

    if (!normalizedName) {
      throw new Error("Campaign name is required");
    }

    // Always persist the normalised name
    data.campaignName = normalizedName;

    // Escape any RegExp special characters in the name so we only match the literal text
    const escapedName = normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Look for existing campaigns whose name matches exactly (case‑insensitive)
    const existingCampaigns = await MedicalCampaign.find({
      campaignName: { $regex: new RegExp(`^${escapedName}$`, "i") },
    });

    // Calculate the repetition count
    let repetitionCount = 1;
    if (existingCampaigns.length > 0) {
      // Get the highest repetition count for this exact name and increment it
      const highestCount = Math.max(
        ...existingCampaigns.map((c) => c.campaignRepetitionCount || 1)
      );
      repetitionCount = highestCount + 1;
    }

    // Add the repetition count to the campaign data
    const campaignData = {
      ...data,
      campaignRepetitionCount: repetitionCount,
    };

    // Create the campaign first
    const campaign: IMedicalCampaign = await MedicalCampaign.create(
      campaignData
    );

    // Generate QR code and save it to the campaign
    const qrCode = await campaign.generateQRCodeURL();
    campaign.qrCode = qrCode;
    await campaign.save();

    // Prepare end report data from campaign fields
    const endReportData = {
      campaignId: campaign._id,
      campaignName: campaign.campaignName,
      executionDate: campaign.date,
      executionDuration: getDaysRange(campaign.date),
      city: campaign.city,
      region: campaign.region,
      executionLocation: campaign.executionLocation,
    };
    const startReportData = {
      campaignId: campaign._id,
      campaignName: campaign.campaignName,
      executionDate: campaign.date,
      executionDuration: getDaysRange(campaign.date),
      city: campaign.city,
      executionLocation: campaign.executionLocation,
    };

    // Create the EndReport and save it
    const endReport = await EndReport.create(endReportData);
    const startReport = await StartReport.create(startReportData);

    // Link the EndReport to the campaign
    campaign.endReport = endReport._id as IMedicalCampaign["endReport"];
    campaign.startReport = startReport._id as IMedicalCampaign["startReport"];
    await campaign.save();

    return campaign;
  }

  async getAllCampaigns() {
    return await MedicalCampaign.find({ isDeleted: { $ne: true } });
  }
  async getStatusampaign(CampaignStatus: string) {
    return await MedicalCampaign.find({ 
      status: CampaignStatus,
      isDeleted: { $ne: true }
    });
  }

  async getCampaignById(id: string) {
    return await MedicalCampaign.findOne({ 
      _id: id,
      isDeleted: { $ne: true }
    });
  }

  async updateCampaign(id: string, data: any) {
    const updatedCampaign = await MedicalCampaign.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true } },
      data,
      { new: true }
    );

    if (!updatedCampaign) return null;

    const affectedFields = [
      "campaignName",
      "date",
      "city",
      "region",
      "executionLocation",
    ];

    const shouldUpdateStartReport = affectedFields.some((field) =>
      Object.keys(data).includes(field)
    );
    const shouldUpdateEndReport = shouldUpdateStartReport;

    // update start report if needed
    if (shouldUpdateStartReport && updatedCampaign.startReport) {
      await StartReport.findByIdAndUpdate(
        updatedCampaign.startReport,
        {
          campaignName: updatedCampaign.campaignName,
          executionDate: updatedCampaign.date,
          executionDuration: getDaysRange(updatedCampaign.date),
          city: updatedCampaign.city,
          executionLocation: updatedCampaign.executionLocation,
        },
        { new: true }
      );
    }

    // update end report if needed
    if (shouldUpdateEndReport && updatedCampaign.endReport) {
      await EndReport.findByIdAndUpdate(
        updatedCampaign.endReport,
        {
          campaignName: updatedCampaign.campaignName,
          executionDate: updatedCampaign.date,
          executionDuration: getDaysRange(updatedCampaign.date),
          city: updatedCampaign.city,
          region: updatedCampaign.region,
          executionLocation: updatedCampaign.executionLocation,
        },
        { new: true }
      );
    }

    return updatedCampaign;
  }

  // Soft delete: Move to recycle bin (30 day retention)
  async deleteCampaign(id: string, userId?: string) {
    const campaign = await MedicalCampaign.findOne({ 
      _id: id,
      isDeleted: { $ne: true }
    });
    if (!campaign) return null;

    // Check if already deleted
    if (campaign.isDeleted) {
      throw new Error("Campaign is already in recycle bin");
    }

    // Soft delete: Set flags instead of actually deleting
    const deletedAt = new Date();
    const scheduledForDeletion = new Date(deletedAt);
    scheduledForDeletion.setDate(scheduledForDeletion.getDate() + 30); // 30 days from now

    campaign.isDeleted = true;
    campaign.deletedAt = deletedAt;
    campaign.scheduledForDeletion = scheduledForDeletion;
    campaign.status = "ملغي"; // Set status to cancelled when deleted
    if (userId) {
      campaign.deletedBy = userId as any;
    }

    await campaign.save();
    return campaign;
  }

  // Restore from recycle bin
  async restoreCampaign(id: string) {
    const campaign = await MedicalCampaign.findOne({ _id: id, isDeleted: true });
    if (!campaign) {
      return null;
    }

    campaign.isDeleted = false;
    campaign.deletedAt = null;
    campaign.deletedBy = undefined;
    campaign.scheduledForDeletion = null;

    await campaign.save();
    return campaign;
  }

  // Permanently delete (for manual deletion from recycle bin or expired items)
  async permanentDeleteCampaign(id: string) {
    const campaign = await MedicalCampaign.findById(id);
    if (!campaign) return null;

    // Delete related reports and their images
    if (campaign.startReport) {
      await StartReport.findByIdAndDelete(campaign.startReport);
    }
    if (campaign.endReport) {
      const endReport = await EndReport.findById(campaign.endReport);
      if (endReport && endReport.images && Array.isArray(endReport.images)) {
        // Delete associated images from Cloudinary
        for (const imageData of endReport.images) {
          if (
            imageData &&
            typeof imageData === "object" &&
            imageData.cloudinaryPublicId
          ) {
            await deleteFromCloudinary(imageData.cloudinaryPublicId);
          }
        }
      }
      await EndReport.findByIdAndDelete(campaign.endReport);
    }

    // Permanently delete the campaign
    return await MedicalCampaign.findByIdAndDelete(id);
  }

  // Get recycle bin items
  async getRecycleBinCampaigns() {
    try {
      return await MedicalCampaign.find({ isDeleted: true })
        .sort({ deletedAt: -1 }); // Most recently deleted first
    } catch (error) {
      console.error("Error fetching recycle bin campaigns:", error);
      throw error;
    }
  }

  // Cleanup expired items (for scheduled job)
  async cleanupExpiredCampaigns() {
    const now = new Date();
    const expiredCampaigns = await MedicalCampaign.find({
      isDeleted: true,
      scheduledForDeletion: { $lte: now }, // Less than or equal to now
    });

    const deletedIds = [];
    for (const campaign of expiredCampaigns) {
      const campaignId = String(campaign._id);
      await this.permanentDeleteCampaign(campaignId);
      deletedIds.push(campaignId);
    }

    return {
      count: deletedIds.length,
      deletedIds,
    };
  }
}

export default new MedicalCampaignService();
