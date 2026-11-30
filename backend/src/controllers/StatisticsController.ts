import { Request, Response } from "express";
import UserModel from "../models/UsersModel";
import MedicalCampaignModel from "../models/MedicalCampaignModel";
import PatientModel from "../models/PatientModel";
import PatientCampaignModel from "../models/PatientCampaignModel";
import QueueEntryModel from "../models/QueueEntryModel";

export const getOverallStatistics = async (req: Request, res: Response) => {
  try {
    // Get overall counts
    const [
      totalUsers,
      totalCampaigns,
      totalPatients,
      totalPatientCampaigns,
      totalQueueEntries,
      activeCampaigns,
      completedCampaigns,
      cancelledCampaigns,
    ] = await Promise.all([
      UserModel.countDocuments(),
      MedicalCampaignModel.countDocuments(),
      PatientModel.countDocuments(),
      PatientCampaignModel.countDocuments(),
      QueueEntryModel.countDocuments(),
      MedicalCampaignModel.countDocuments({ status: "قيد التنفيذ" }),
      MedicalCampaignModel.countDocuments({ status: "تمت" }),
      MedicalCampaignModel.countDocuments({ status: "ملغي" }),
    ]);

    // Get user statistics by role
    const usersByRole = await UserModel.aggregate([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get campaign statistics by status
    const campaignsByStatus = await MedicalCampaignModel.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get monthly campaign trends (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyCampaigns = await MedicalCampaignModel.aggregate([
      {
        // Extract only the start date from range strings like "2025-01-15 - 2025-01-20"
        $addFields: {
          dateConverted: {
            $dateFromString: {
              dateString: {
                $trim: {
                  input: { $arrayElemAt: [{ $split: ["$date", " - "] }, 0] },
                },
              },
              onError: null,
              onNull: null,
            },
          },
        },
      },
      {
        $match: {
          dateConverted: { $ne: null, $gte: twelveMonthsAgo },
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$dateConverted" },
            month: { $month: "$dateConverted" },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1 },
      },
    ]);

    // Get top regions by campaign count
    const topRegions = await MedicalCampaignModel.aggregate([
      {
        $group: {
          _id: "$region",
          campaigns: { $sum: 1 },
          cities: { $addToSet: "$city" },
        },
      },
      {
        $addFields: {
          cityCount: { $size: "$cities" },
        },
      },
      {
        $sort: { campaigns: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    // Get health conditions statistics
    const healthConditions = await PatientCampaignModel.aggregate([
      {
        $unwind: "$healthData.conditions",
      },
      {
        $group: {
          _id: "$healthData.conditions",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentPatientCampaigns = await PatientCampaignModel.countDocuments({
      visitDate: { $gte: thirtyDaysAgo },
    });

    const recentQueueEntries = await QueueEntryModel.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });

    // Get queue statistics
    const queueStatistics = await QueueEntryModel.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get average patients per campaign
    const avgPatientsPerCampaign = await PatientCampaignModel.aggregate([
      {
        $group: {
          _id: "$campaignId",
          patientCount: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: null,
          avgPatients: { $avg: "$patientCount" },
        },
      },
    ]);

    const statistics = {
      overview: {
        totalUsers,
        totalCampaigns,
        totalPatients,
        totalPatientCampaigns,
        totalQueueEntries,
        activeCampaigns,
        completedCampaigns,
        cancelledCampaigns,
        recentPatientCampaigns,
        recentQueueEntries,
        avgPatientsPerCampaign: avgPatientsPerCampaign[0]?.avgPatients || 0,
      },
      distributions: {
        usersByRole: usersByRole.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {} as Record<string, number>),
        campaignsByStatus: campaignsByStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {} as Record<string, number>),
        queueStatistics: queueStatistics.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {} as Record<string, number>),
      },
      trends: {
        monthlyCampaigns: monthlyCampaigns.map((item) => ({
          month: `${item._id.year}-${String(item._id.month).padStart(2, "0")}`,
          count: item.count,
        })),
      },
      geographic: {
        topRegions: topRegions.map((region) => ({
          region: region._id,
          campaigns: region.campaigns,
          cities: region.cityCount,
        })),
      },
      health: {
        conditions: healthConditions.map((condition) => ({
          condition: condition._id,
          count: condition.count,
        })),
      },
    };

    res.status(200).json({
      success: true,
      data: statistics,
    });
  } catch (error) {
    console.error("Error fetching overall statistics:", error);
    res.status(500).json({
      success: false,
      message: "خطأ في جلب الإحصائيات",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

export const getCampaignInsights = async (req: Request, res: Response) => {
  try {
    // Get campaign performance metrics
    const campaignPerformance = await PatientCampaignModel.aggregate([
      {
        $lookup: {
          from: "medicalcampaigns",
          localField: "campaignId",
          foreignField: "_id",
          as: "campaign",
        },
      },
      {
        $unwind: {
          path: "$campaign",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: "$campaignId",
          campaignName: {
            $first: { $ifNull: ["$campaign.campaignName", "Unknown Campaign"] },
          },
          region: {
            $first: { $ifNull: ["$campaign.region", "Unknown Region"] },
          },
          city: { $first: { $ifNull: ["$campaign.city", "Unknown City"] } },
          totalPatients: { $sum: 1 },
          deliveredTreatments: {
            $sum: { $cond: [{ $ifNull: ["$deliveredStatus", false] }, 1, 0] },
          },
          healthConditions: {
            $push: "$healthData.conditions",
          },
        },
      },
      {
        $addFields: {
          deliveryRate: {
            $cond: [
              { $gt: ["$totalPatients", 0] },
              {
                $multiply: [
                  { $divide: ["$deliveredTreatments", "$totalPatients"] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $sort: { totalPatients: -1 },
      },
      {
        $limit: 20,
      },
    ]);

    // Get monthly patient trends - temporary workaround
    // Skip monthly trends for now due to date format issues
    const monthlyPatients: any[] = [];

    res.status(200).json({
      success: true,
      data: {
        campaignPerformance: campaignPerformance || [],
        monthlyPatients: monthlyPatients
          ? monthlyPatients.map((item) => ({
              month: `${item._id.year}-${String(item._id.month).padStart(
                2,
                "0"
              )}`,
              patients: item.patients,
            }))
          : [],
      },
    });
  } catch (error) {
    console.error("Error fetching campaign insights:", error);
    console.error("Error details:", error);
    res.status(500).json({
      success: false,
      message: "خطأ في جلب تحليلات الحملات",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

export const getHealthAnalytics = async (req: Request, res: Response) => {
  try {
    // Get health condition distribution
    const conditionDistribution = await PatientCampaignModel.aggregate([
      {
        $unwind: "$healthData.conditions",
      },
      {
        $group: {
          _id: "$healthData.conditions",
          count: { $sum: 1 },
          patients: { $addToSet: "$patientId" },
        },
      },
      {
        $addFields: {
          uniquePatients: { $size: "$patients" },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get BMI distribution
    const bmiDistribution = await PatientCampaignModel.aggregate([
      {
        $match: {
          "healthData.measurements.bmi": { $exists: true, $ne: null },
        },
      },
      {
        $addFields: {
          bmiCategory: {
            $switch: {
              branches: [
                {
                  case: { $lt: ["$healthData.measurements.bmi", 18.5] },
                  then: "نقص الوزن",
                },
                {
                  case: { $lt: ["$healthData.measurements.bmi", 25] },
                  then: "طبيعي",
                },
                {
                  case: { $lt: ["$healthData.measurements.bmi", 30] },
                  then: "زيادة وزن",
                },
                {
                  case: { $gte: ["$healthData.measurements.bmi", 30] },
                  then: "سمنة",
                },
              ],
              default: "غير محدد",
            },
          },
        },
      },
      {
        $group: {
          _id: "$bmiCategory",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get blood pressure statistics
    const bloodPressureStats = await PatientCampaignModel.aggregate([
      {
        $match: {
          "healthData.vitals.bloodPressure": {
            $exists: true,
            $ne: null,
            $not: { $eq: "" },
          },
        },
      },
      {
        $addFields: {
          bpCategory: {
            $switch: {
              branches: [
                {
                  case: {
                    $regexMatch: {
                      input: "$healthData.vitals.bloodPressure",
                      regex: "^(1[4-9][0-9]|[2-9][0-9][0-9])",
                    },
                  },
                  then: "مرتفع",
                },
                {
                  case: {
                    $regexMatch: {
                      input: "$healthData.vitals.bloodPressure",
                      regex: "^(9[0-9]|1[0-3][0-9])",
                    },
                  },
                  then: "طبيعي",
                },
              ],
              default: "منخفض",
            },
          },
        },
      },
      {
        $group: {
          _id: "$bpCategory",
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        conditionDistribution,
        bmiDistribution,
        bloodPressureStats,
      },
    });
  } catch (error) {
    console.error("Error fetching health analytics:", error);
    res.status(500).json({
      success: false,
      message: "خطأ في جلب التحليلات الصحية",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
