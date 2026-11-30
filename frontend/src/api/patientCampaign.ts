import fetchWithAuth from "../lib/apiClient";

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/patient-campaign`;

// Update interface to include oxygen saturation
interface PatientCampaignData {
  patientId: string;
  campaignId: string;
  healthData: {
    conditions: string[];
    healthClassification: string;
    isFasting: string;
    hasEatenRecently: string;
    measurements: {
      height: number;
      weight: number;
      waistCircumference: number;
      bmi: number;
    };
    vitals: {
      temperature: number;
      heartRate: number;
      bloodSugar: number;
      bloodPressure: string;
      oxygenSaturation: number; // Add oxygen saturation
    };
    evaluation: string;
    recommendations?: string;
  };
}

export async function createPatientCampaign(data: PatientCampaignData) {
  const res = await fetchWithAuth(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || "فشل في إنشاء جلسة المريض");
  }
  return res.json();
}

// Save partial/draft health data for a patient in a campaign
export async function savePatientCampaignDraft(data: {
  patientId: string;
  campaignId: string;
  healthData: any;
}) {
  const res = await fetchWithAuth(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || "فشل في حفظ بيانات الجلسة المؤقتة");
  }
  return res.json();
}

export async function fetchPatientHistory(patientId: string) {
  const res = await fetchWithAuth(`${API_URL}/history/${patientId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("فشل في جلب تاريخ المريض");
  const response = await res.json();
  return response.data || response; // Handle both response formats
}

export async function updatePatientNotes(
  campaignId: string,
  patientId: string,
  notes: {
    patientNotes: string;
    campaignNotes: string;
  }
) {
  const res = await fetchWithAuth(
    `${API_URL}/${campaignId}/${patientId}/notes`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notes),
    }
  );
  if (!res.ok) throw new Error("فشل في تحديث الملاحظات");
  return res.json();
}

export async function fetchCampaignPatients(campaignId: string) {
  const res = await fetchWithAuth(`${API_URL}/campaign-notes/${campaignId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("فشل في جلب مرضى الحملة");
  const response = await res.json();
  return response.data || response;
}

export async function fetchCampaignAnalytics(campaignId: string) {
  const res = await fetchWithAuth(
    `${API_URL}/campaign-analytics/${campaignId}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("فشل في جلب إحصائيات الحملة");
  const response = await res.json();
  return response.data || response;
}

// Add interface for pressure analysis
export interface PressureAnalysis {
  total: number;
  good: number;
  medium: number;
  bad: number;
}

export interface DiseaseStatistic {
  id: string;
  diseaseType: string;
  totalCases: number;
  pressureAnalysis?: PressureAnalysis;
}

// Add the function that the frontend is actually calling
export async function getCampaignAnalytics(campaignId: string) {
  const res = await fetchWithAuth(
    `${API_URL}/campaign-analytics/${campaignId}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("فشل في جلب إحصائيات الحملة");
  const response = await res.json();
  return response.data || response;
}

export interface CampaignAnalytics {
  campaignName: string;
  campaignRepetitionCount?: number;
  date: string;
  executionLocation: string;
  totalPatients: number;
  diseaseStatistics: DiseaseStatistic[];
}

export interface CampaignNotes {
  campaignNotes: {
    patientId: string;
    patientName: string;
    phoneNumber: string;
    campaignNotes: string;
    deliveredStatus: boolean;
  }[];
  numberOfPatients: number;
  executionLocation: string;
  date: string;
  campaignName: string;
  campaignRepetitionCount?: number;
}

// Add the missing editDeliveredStatus function
export async function editDeliveredStatus(
  campaignId: string,
  patientId: string,
  deliveredStatus: boolean
) {
  const res = await fetchWithAuth(
    `${API_URL}/${campaignId}/${patientId}/delivered-status`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deliveredStatus }),
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    console.error("Failed to update delivered status:", errorText);
    throw new Error("فشل في تحديث حالة التسليم");
  }

  const result = await res.json();
  return result;
}

// Update getCampaignNotes function to handle response properly
export async function getCampaignNotes(campaignId: string) {
  try {
    const res = await fetchWithAuth(`${API_URL}/campaign-notes/${campaignId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    const response = await res.json();

    // Handle both data wrapper and direct response
    if (response.success === false) {
      throw new Error(response.message || "فشل في جلب ملاحظات الحملة");
    }

    return response.data || response;
  } catch (error) {
    console.error("Error in getCampaignNotes:", error);
    throw error;
  }
}

export const getPatientCampaigns = async (patientId: string) => {
  const response = await fetchWithAuth(
    `${API_URL}/patient-campaigns/${patientId}`
  );
  if (!response.ok) {
    throw new Error("Failed to fetch patient campaigns");
  }
  return response.json();
};

// Toggle the delivered status of a single patient-campaign record by its id.
export async function editDeliveredStatusByRecord(
  recordId: string,
  deliveredStatus: boolean
) {
  const res = await fetchWithAuth(
    `${API_URL}/record/${recordId}/delivered-status`,
    {
      method: "PUT",
      body: JSON.stringify({ deliveredStatus }),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to update delivered status");
  }
  return res.json();
}
