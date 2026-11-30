import fetchWithAuth from "../lib/apiClient";

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_API;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OverallStatistics {
  overview: {
    totalUsers: number;
    totalCampaigns: number;
    totalPatients: number;
    totalPatientCampaigns: number;
    totalQueueEntries: number;
    activeCampaigns: number;
    completedCampaigns: number;
    cancelledCampaigns: number;
    recentPatientCampaigns: number;
    recentQueueEntries: number;
    avgPatientsPerCampaign: number;
  };
  distributions: {
    usersByRole: Record<string, number>;
    campaignsByStatus: Record<string, number>;
    queueStatistics: Record<string, number>;
  };
  trends: {
    monthlyCampaigns: Array<{ month: string; count: number }>;
  };
  geographic: {
    topRegions: Array<{ region: string; campaigns: number; cities: number }>;
  };
  health: {
    conditions: Array<{ condition: string; count: number }>;
  };
}

export interface CampaignInsights {
  campaignPerformance: Array<{
    _id: string;
    campaignName: string;
    region: string;
    city: string;
    totalPatients: number;
    deliveredTreatments: number;
    deliveryRate: number;
    healthConditions: string[][];
  }>;
  monthlyPatients: Array<{ month: string; patients: number }>;
}

export interface HealthAnalytics {
  conditionDistribution: Array<{
    _id: string;
    count: number;
    uniquePatients: number;
  }>;
  bmiDistribution: Array<{ _id: string; count: number }>;
  bloodPressureStats: Array<{ _id: string; count: number }>;
}

// ─── API functions ────────────────────────────────────────────────────────────

export const getOverallStatistics = async (): Promise<OverallStatistics> => {
  const res = await fetchWithAuth(`${API_BASE}/statistics/overall`);
  if (!res.ok) throw new Error("فشل في جلب الإحصائيات العامة");
  const json = await res.json();
  return json.data;
};

export const getCampaignInsights = async (): Promise<CampaignInsights> => {
  const res = await fetchWithAuth(`${API_BASE}/statistics/campaign-insights`);
  if (!res.ok) throw new Error("فشل في جلب تحليلات الحملات");
  const json = await res.json();
  return json.data;
};

export const getHealthAnalytics = async (): Promise<HealthAnalytics> => {
  const res = await fetchWithAuth(`${API_BASE}/statistics/health-analytics`);
  if (!res.ok) throw new Error("فشل في جلب التحليلات الصحية");
  const json = await res.json();
  return json.data;
};
