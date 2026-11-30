import fetchWithAuth from "../lib/apiClient";

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/medical-campaigns`;

export interface MedicalCampaign {
  _id?: string;
  campaignName: string;
  campaignRepetitionCount?: number; // Add repetition count
  date: string;
  executionLocation: string;
  region: string;
  city: string;
  status: "لم تبدأ" | "قيد التنفيذ" | "تمت" | "ملغي";
  expectedPatients?: number;
  Supporters?: string[]; // or Supporter[] if you populate
  initiativeLeaders?: string[];
  teamLeader?: string[];
  Moderators?: string[];
  startReport?: string;
  endReport?: string;
  participants?: string | string[];
  qrCode?: string;
  // Soft delete fields
  isDeleted?: boolean;
  deletedAt?: string | null;
  deletedBy?: string;
  scheduledForDeletion?: string | null;
  // Add other fields as needed
}

export interface ActiveCampaignWithCount {
  _id: string;
  campaignName: string;
  campaignRepetitionCount?: number;
  date: string;
  executionLocation: string;
  region: string;
  city: string;
  status: string;
  expectedPatients: number | null;
  currentPatients: number;
}

// Fetch all medical campaigns
export async function fetchMedicalCampaigns(): Promise<MedicalCampaign[]> {
  const res = await fetchWithAuth(API_URL, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch medical campaigns");
  return res.json();
}
// Fetch all Active  medical campaigns
export async function fetchActiveMedicalCampaigns(): Promise<
  MedicalCampaign[]
> {
  const res = await fetchWithAuth(`${API_URL}/active-campaigns`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch medical campaigns");
  return res.json();
}
// Fetch all Finished  medical campaigns
export async function fetchFinishedMedicalCampaigns(): Promise<
  MedicalCampaign[]
> {
  const res = await fetchWithAuth(`${API_URL}/finished-campaigns`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch medical campaigns");
  return res.json();
}

// Fetch a single medical campaign by ID
export async function fetchMedicalCampaignById(
  id: string
): Promise<MedicalCampaign> {
  const res = await fetchWithAuth(`${API_URL}/${id}`);
  if (!res.ok) throw new Error("Failed to fetch medical campaign");
  return res.json();
}

// Create a new medical campaign
export async function createMedicalCampaign(data: Partial<MedicalCampaign>) {
  const res = await fetchWithAuth(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create medical campaign");
  return res.json();
}

// Update a medical campaign (PATCH)
export async function updateMedicalCampaign(
  id: string,
  data: Partial<MedicalCampaign>
) {
  const res = await fetchWithAuth(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  // Updated error handling to match new backend response
  if (!res.ok) {
    let errorMsg = "Failed to update medical campaign";
    try {
      const errorData = await res.json();
      errorMsg = errorData.message || errorMsg;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }
  // Parse the new response structure
  const response = await res.json();
  if (response.success === false) {
    throw new Error(response.message || "Failed to update medical campaign");
  }
  // Return the updated campaign object for compatibility
  return response.campaign || response;
}

// Delete a medical campaign
export async function deleteMedicalCampaign(id: string) {
  const res = await fetchWithAuth(`${API_URL}/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete medical campaign");
  return res.json();
}

// Fetch a campaign by QR code
export async function fetchMedicalCampaignByQrCode(
  qrCode: string
): Promise<MedicalCampaign | null> {
  const res = await fetchWithAuth(
    `${API_URL}?qrCode=${encodeURIComponent(qrCode)}`
  );
  if (!res.ok) throw new Error("Failed to fetch campaign by QR code");
  return res.json();
}

// Recycle bin operations

// Fetch all campaigns in recycle bin
export async function fetchRecycleBinCampaigns(): Promise<MedicalCampaign[]> {
  const res = await fetchWithAuth(`${API_URL}/recycle-bin`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch recycle bin campaigns");
  const data = await res.json();
  return data.campaigns || [];
}

// Restore a campaign from recycle bin
export async function restoreMedicalCampaign(id: string) {
  const res = await fetchWithAuth(`${API_URL}/${id}/restore`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to restore medical campaign");
  return res.json();
}

// Fetch active campaigns with current patient counts
export async function fetchActiveCampaignsWithCounts(): Promise<
  ActiveCampaignWithCount[]
> {
  const res = await fetchWithAuth(`${API_URL}/active-with-counts`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch active campaigns with counts");
  return res.json();
}
