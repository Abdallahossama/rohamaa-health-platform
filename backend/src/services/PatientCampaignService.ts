import MedicalCampaign from "../models/MedicalCampaignModel";
import PatientCampaignModel from "../models/PatientCampaignModel";
import mongoose from "mongoose";
import QueueEntry from "../models/QueueEntryModel";

class PatientCampaignService {
  // Helper function to categorize blood pressure
  private categorizeBoodPressure = (
    bloodPressure: string
  ): "good" | "medium" | "bad" => {
    if (!bloodPressure || typeof bloodPressure !== "string") return "bad";

    const parts = bloodPressure.split("/");
    if (parts.length !== 2) return "bad";

    const systolic = parseInt(parts[0]);
    const diastolic = parseInt(parts[1]);

    if (isNaN(systolic) || isNaN(diastolic)) return "bad";

    // Blood pressure categories based on medical standards
    if (systolic < 120 && diastolic < 80) {
      return "good"; // Normal
    } else if (
      (systolic >= 120 && systolic <= 139) ||
      (diastolic >= 80 && diastolic <= 89)
    ) {
      return "medium"; // Prehypertension/Elevated
    } else {
      return "bad"; // High blood pressure (Stage 1 & 2 hypertension)
    }
  };

  getCampaignAnalytics = async (campaignId: string) => {
    const campaign: any = await MedicalCampaign.findById(campaignId);
 
    
    if (!campaign) {
      throw new Error("Campaign not found");
    }
const {
  executionLocation,
  date,
  campaignName,
  campaignRepetitionCount,
  city,
  region,
} = campaign;

  const patientCampaignsData = await PatientCampaignModel.find({
    campaignId,
  })
    .populate("campaignId")
    .populate("patientId")
    .exec();

      if (!patientCampaignsData || patientCampaignsData.length === 0) {
        return {
          campaignName,
          campaignRepetitionCount,
          date,
          executionLocation: executionLocation || city || region || "Unknown",
          totalPatients: 0,
          diseaseStatistics: [],
        };
      }

    

    // Initialize counters
    const diseaseCounts: Record<string, number> = {};
    const pressureAnalysis = {
      total: 0,
      good: 0,
      medium: 0,
      bad: 0,
    };

    patientCampaignsData.forEach((entry: any) => {
      const conditions: string[] = entry.healthData?.conditions || [];
      conditions.forEach((condition) => {
        diseaseCounts[condition] = (diseaseCounts[condition] || 0) + 1;

        // If this patient has pressure condition, analyze their blood pressure
        if (
          condition === "pressure" &&
          entry.healthData?.vitals?.bloodPressure
        ) {
          pressureAnalysis.total++;
          const category = this.categorizeBoodPressure(
            entry.healthData.vitals.bloodPressure
          );
          pressureAnalysis[category]++;
        }
      });
    });

    // Convert counts to array to match frontend format
    const diseaseStatistics = Object.entries(diseaseCounts).map(
      ([diseaseType, totalCases], index) => ({
        id: `${index + 1}`,
        diseaseType,
        totalCases,
        // Add pressure analysis if this is pressure disease type
        ...(diseaseType === "pressure" && {
          pressureAnalysis: {
            total: pressureAnalysis.total,
            good: pressureAnalysis.good,
            medium: pressureAnalysis.medium,
            bad: pressureAnalysis.bad,
          },
        }),
      })
    );

    const totalPatients = patientCampaignsData.length;
    
    return {
      campaignName,
      campaignRepetitionCount,
      date,
      executionLocation,
      totalPatients,
      diseaseStatistics,
    };
  };

  getCampaignNotes = async (campaignId: string) => {
    const campaign: any = await MedicalCampaign.findById(campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    const { executionLocation, date, campaignName, campaignRepetitionCount } =
      campaign;

    const patientCampaignsData = await PatientCampaignModel.find({
      campaignId,
    })
      .populate("campaignId")
      .populate("patientId")
      .exec();

    if (!patientCampaignsData) {
      throw new Error("Patient campaigns data not found for this campaign");
    }

    const notes = patientCampaignsData
      .filter(
        (campaign: any) =>
          campaign.campaignNotes && campaign.campaignNotes.trim() !== ""
      )
      .map((campaign: any) => ({
        patientId: campaign.patientId._id,
        patientName: campaign.patientId.fullName,
        phoneNumber: campaign.patientId.phoneNumber,
        campaignNotes: campaign.campaignNotes,
        deliveredStatus: campaign.deliveredStatus || false,
      }));

    const data = {
      patientCampaignsNotesData: [...notes],
      numberOfPatients: notes.length,
      executionLocation,
      date,
      campaignName,
      campaignRepetitionCount,
    };

    return data;
  };
}

export default new PatientCampaignService();
