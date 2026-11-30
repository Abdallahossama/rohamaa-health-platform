import { StartReport, EndReport } from "../models/ReportModels";
import MedicalCampaign from "../models/MedicalCampaignModel";
import { deleteFromCloudinary } from "../utils/uploadToCloudinary";
import { Types } from "mongoose";

interface ReportValidationError extends Error {
  field?: string;
  code?: string;
}

function calculateExecutionDuration(date: any): string {
  if (!date || typeof date !== "string") return "";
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

  if (!start) return "";

  const startDate = new Date(start);
  const endDate = end ? new Date(end) : new Date(start);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return "";

  const diff = endDate.getTime() - startDate.getTime();
  return diff >= 0
    ? (Math.floor(diff / (1000 * 60 * 60 * 24)) + 1).toString()
    : "";
}

function calculateTotal(
  beneficiariesCount: number,
  testsCount: number
): number {
  return (beneficiariesCount || 0) + (testsCount || 0);
}

function validateObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

function sanitizeInput(input: any): any {
  if (typeof input === "string") {
    return input.trim().replace(/[<>]/g, "");
  }
  if (Array.isArray(input)) {
    return input.map((item) =>
      typeof item === "string" ? sanitizeInput(item) : item
    );
  }
  return input;
}

class ReportService {
  // Start Report Methods
  async createStartReport(data: any) {
    try {
      const campaignId = data.campaignId || data.reportId;

      if (!campaignId || !validateObjectId(campaignId)) {
        const error = new Error("Invalid campaign ID") as ReportValidationError;
        error.field = "campaignId";
        error.code = "INVALID_ID";
        throw error;
      }

      // Fetch campaign data
      const campaign = await MedicalCampaign.findById(campaignId);
      if (!campaign) {
        const error = new Error("Campaign not found") as ReportValidationError;
        error.code = "CAMPAIGN_NOT_FOUND";
        throw error;
      }

      // Check if start report already exists
      const existingReport = await StartReport.findOne({ campaignId });
      if (existingReport) {
        const error = new Error(
          "Start report already exists for this campaign"
        ) as ReportValidationError;
        error.code = "REPORT_EXISTS";
        throw error;
      }

      // Sanitize input data
      const sanitizedData = { ...data };
      Object.keys(sanitizedData).forEach((key) => {
        sanitizedData[key] = sanitizeInput(sanitizedData[key]);
      });

      // Initialize report fields from campaign
      const startReport = new StartReport({
        campaignId: campaign._id,
        campaignName: campaign.campaignName,
        executionLocation: campaign.executionLocation,
        executionDate: campaign.date,
        city: campaign.city,
        ...sanitizedData,
      });

      await startReport.save();

      // Update campaign status
      await MedicalCampaign.findByIdAndUpdate(campaign._id, {
        startReport: startReport._id,
        status: "قيد التنفيذ",
      });

      return startReport;
    } catch (error) {
      console.error("Error creating start report:", error);
      throw error;
    }
  }

  async getStartReport(reportId: string) {
    try {
      if (!reportId || !validateObjectId(reportId)) {
        const error = new Error("Invalid report ID") as ReportValidationError;
        error.field = "reportId";
        error.code = "INVALID_ID";
        throw error;
      }

      const report = await StartReport.findById(reportId);
      return report;
    } catch (error) {
      console.error("Error fetching start report:", error);
      throw error;
    }
  }

  async updateStartReport(reportId: string, data: any) {
    try {
      if (!reportId || !validateObjectId(reportId)) {
        const error = new Error("Invalid report ID") as ReportValidationError;
        error.field = "reportId";
        error.code = "INVALID_ID";
        throw error;
      }

      // Sanitize input data
      const sanitizedData = { ...data };
      Object.keys(sanitizedData).forEach((key) => {
        sanitizedData[key] = sanitizeInput(sanitizedData[key]);
      });

      const updatedReport = await StartReport.findByIdAndUpdate(
        reportId,
        { $set: sanitizedData },
        { new: true, runValidators: true }
      );

      if (!updatedReport) {
        const error = new Error(
          "Start report not found"
        ) as ReportValidationError;
        error.code = "REPORT_NOT_FOUND";
        throw error;
      }

      return updatedReport;
    } catch (error) {
      console.error("Error updating start report:", error);
      throw error;
    }
  }

  async deleteStartReport(reportId: string) {
    try {
      if (!reportId || !validateObjectId(reportId)) {
        const error = new Error("Invalid report ID") as ReportValidationError;
        error.field = "reportId";
        error.code = "INVALID_ID";
        throw error;
      }

      const deletedReport = await StartReport.findByIdAndDelete(reportId);

      if (!deletedReport) {
        const error = new Error(
          "Start report not found"
        ) as ReportValidationError;
        error.code = "REPORT_NOT_FOUND";
        throw error;
      }

      // Update campaign to remove reference
      await MedicalCampaign.findByIdAndUpdate(deletedReport.campaignId, {
        $unset: { startReport: 1 },
      });

      return deletedReport;
    } catch (error) {
      console.error("Error deleting start report:", error);
      throw error;
    }
  }

  // End Report Methods
  async createEndReport(data: any) {
    try {
      const campaignId = data.campaignId || data.reportId;

      if (!campaignId || !validateObjectId(campaignId)) {
        const error = new Error("Invalid campaign ID") as ReportValidationError;
        error.field = "campaignId";
        error.code = "INVALID_ID";
        throw error;
      }

      // Fetch campaign data
      const campaign = await MedicalCampaign.findById(campaignId);
      if (!campaign) {
        const error = new Error("Campaign not found") as ReportValidationError;
        error.code = "CAMPAIGN_NOT_FOUND";
        throw error;
      }

      // Check if end report already exists
      const existingReport = await EndReport.findOne({ campaignId });
      if (existingReport) {
        const error = new Error(
          "End report already exists for this campaign"
        ) as ReportValidationError;
        error.code = "REPORT_EXISTS";
        throw error;
      }

      // Sanitize input data
      const sanitizedData = { ...data };
      Object.keys(sanitizedData).forEach((key) => {
        sanitizedData[key] = sanitizeInput(sanitizedData[key]);
      });

      // Calculate derived fields
      const executionDuration = calculateExecutionDuration(campaign.date);
      const total = calculateTotal(
        sanitizedData.beneficiariesCount || 0,
        sanitizedData.testsCount || 0
      );

      const endReport = new EndReport({
        campaignId: campaign._id,
        campaignName: campaign.campaignName,
        executionDate: campaign.date,
        city: campaign.city,
        region: campaign.region,
        executionLocation: campaign.executionLocation,
        executionDuration,
        total,
        ...sanitizedData,
      });

      await endReport.save();

      // Update campaign status
      await MedicalCampaign.findByIdAndUpdate(campaign._id, {
        endReport: endReport._id,
        status: "تمت",
      });

      return endReport;
    } catch (error) {
      console.error("Error creating end report:", error);
      throw error;
    }
  }

  async getEndReport(reportId: string) {
    try {
      if (!reportId || !validateObjectId(reportId)) {
        const error = new Error("Invalid report ID") as ReportValidationError;
        error.field = "reportId";
        error.code = "INVALID_ID";
        throw error;
      }

      const report = await EndReport.findById(reportId);
      return report;
    } catch (error) {
      console.error("Error fetching end report:", error);
      throw error;
    }
  }

  async updateEndReport(reportId: string, data: any) {
    try {
      if (!reportId || !validateObjectId(reportId)) {
        const error = new Error("Invalid report ID") as ReportValidationError;
        error.field = "reportId";
        error.code = "INVALID_ID";
        throw error;
      }

      // Sanitize input data
      const sanitizedData = { ...data };
      Object.keys(sanitizedData).forEach((key) => {
        sanitizedData[key] = sanitizeInput(sanitizedData[key]);
      });

      // Calculate derived fields
      const total = calculateTotal(
        sanitizedData.beneficiariesCount || 0,
        sanitizedData.testsCount || 0
      );

      // Clean up googleDriveLink - remove if empty
      if (
        sanitizedData.googleDriveLink &&
        typeof sanitizedData.googleDriveLink === "string"
      ) {
        if (sanitizedData.googleDriveLink.trim() === "") {
          sanitizedData.googleDriveLink = null;
        } else {
          // Validate URL format
          try {
            new URL(sanitizedData.googleDriveLink);
          } catch (urlError) {
            const error = new Error(
              "Invalid Google Drive link format"
            ) as ReportValidationError;
            error.field = "googleDriveLink";
            error.code = "INVALID_URL";
            throw error;
          }
        }
      }

      const updatedReport = await EndReport.findByIdAndUpdate(
        reportId,
        { $set: { ...sanitizedData, total } },
        { new: true, runValidators: true }
      );

      if (!updatedReport) {
        const error = new Error(
          "End report not found"
        ) as ReportValidationError;
        error.code = "REPORT_NOT_FOUND";
        throw error;
      }

      return updatedReport;
    } catch (error) {
      console.error("Error updating end report:", error);
      throw error;
    }
  }

  async deleteEndReport(reportId: string) {
    try {
      if (!reportId || !validateObjectId(reportId)) {
        const error = new Error("Invalid report ID") as ReportValidationError;
        error.field = "reportId";
        error.code = "INVALID_ID";
        throw error;
      }

      const report = await EndReport.findById(reportId);

      if (!report) {
        const error = new Error(
          "End report not found"
        ) as ReportValidationError;
        error.code = "REPORT_NOT_FOUND";
        throw error;
      }

      // Delete associated images from Cloudinary
      if (report.images && Array.isArray(report.images)) {
        const deletePromises = report.images.map(async (imageData: any) => {
          if (
            imageData &&
            typeof imageData === "object" &&
            imageData.cloudinaryPublicId
          ) {
            try {
              await deleteFromCloudinary(imageData.cloudinaryPublicId);
            } catch (deleteError) {
              console.warn(
                "Failed to delete image from Cloudinary:",
                deleteError
              );
            }
          }
        });
        await Promise.allSettled(deletePromises);
      }

      const deletedReport = await EndReport.findByIdAndDelete(reportId);

      // Update campaign to remove reference
      await MedicalCampaign.findByIdAndUpdate(report.campaignId, {
        $unset: { endReport: 1 },
      });

      return deletedReport;
    } catch (error) {
      console.error("Error deleting end report:", error);
      throw error;
    }
  }

  // Validation Methods
  async validateStartReport(campaignId: string) {
    try {
      if (!campaignId || !validateObjectId(campaignId)) {
        const error = new Error("Invalid campaign ID") as ReportValidationError;
        error.field = "campaignId";
        error.code = "INVALID_ID";
        throw error;
      }

      const campaign = await MedicalCampaign.findById(campaignId);
      if (!campaign) {
        const error = new Error("Campaign not found") as ReportValidationError;
        error.code = "CAMPAIGN_NOT_FOUND";
        throw error;
      }

      if (campaign.startReport) {
        const error = new Error(
          "Start report already exists for this campaign"
        ) as ReportValidationError;
        error.code = "REPORT_EXISTS";
        throw error;
      }

      return true;
    } catch (error) {
      console.error("Error validating start report:", error);
      throw error;
    }
  }

  async validateEndReport(campaignId: string) {
    try {
      if (!campaignId || !validateObjectId(campaignId)) {
        const error = new Error("Invalid campaign ID") as ReportValidationError;
        error.field = "campaignId";
        error.code = "INVALID_ID";
        throw error;
      }

      const campaign = await MedicalCampaign.findById(campaignId);
      if (!campaign) {
        const error = new Error("Campaign not found") as ReportValidationError;
        error.code = "CAMPAIGN_NOT_FOUND";
        throw error;
      }

      if (campaign.endReport) {
        const error = new Error(
          "End report already exists for this campaign"
        ) as ReportValidationError;
        error.code = "REPORT_EXISTS";
        throw error;
      }

      return true;
    } catch (error) {
      console.error("Error validating end report:", error);
      throw error;
    }
  }

  // General Methods
  async getCampaignReports(campaignId: string) {
    try {
      if (!campaignId || !validateObjectId(campaignId)) {
        const error = new Error("Invalid campaign ID") as ReportValidationError;
        error.field = "campaignId";
        error.code = "INVALID_ID";
        throw error;
      }

      const [startReport, endReport] = await Promise.all([
        this.getStartReport(campaignId),
        this.getEndReport(campaignId),
      ]);

      return { startReport, endReport };
    } catch (error) {
      console.error("Error fetching campaign reports:", error);
      throw error;
    }
  }

  async getReportStatistics(campaignId: string) {
    try {
      if (!campaignId || !validateObjectId(campaignId)) {
        const error = new Error("Invalid campaign ID") as ReportValidationError;
        error.field = "campaignId";
        error.code = "INVALID_ID";
        throw error;
      }

      const endReport = await this.getEndReport(campaignId);
      if (!endReport) {
        const error = new Error(
          "End report not found"
        ) as ReportValidationError;
        error.code = "REPORT_NOT_FOUND";
        throw error;
      }

      return {
        volunteersCount: endReport.volunteersCount || 0,
        beneficiariesCount: endReport.beneficiariesCount || 0,
        testsCount: endReport.testsCount || 0,
        total: endReport.total || 0,
      };
    } catch (error) {
      console.error("Error fetching report statistics:", error);
      throw error;
    }
  }
}

export default new ReportService();
