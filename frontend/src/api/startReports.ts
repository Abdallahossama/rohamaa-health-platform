import fetchWithAuth from "../lib/apiClient";

export interface StartReportData {
  [key: string]: any;
}

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/reports/start`;

export async function createStartReport(
  campaignId: string,
  data: StartReportData
) {
  if (!campaignId)
    throw new Error("Campaign ID is required to create a start report.");
  const res = await fetchWithAuth(`${API_URL}/${campaignId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(
      `فشل في إنشاء تقرير البداية: ${res.status} ${res.statusText} - ${errorText}`
    );
  }
  return res.json();
}

export async function updateStartReport(
  campaignId: string,
  data: StartReportData
) {
  if (!campaignId)
    throw new Error("Campaign ID is required to update a start report.");
  const res = await fetchWithAuth(`${API_URL}/${campaignId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${res.status}`);
  }
  return res.json();
}

export async function getStartReport(campaignId: string) {
  if (!campaignId)
    throw new Error("Campaign ID is required to get a start report.");
  const res = await fetchWithAuth(`${API_URL}/${campaignId}`);
  if (!res.ok) throw new Error("فشل في جلب تقرير البداية");
  return res.json();
}

export const getStartReports = async (campaignId: string) => {
  if (!campaignId)
    throw new Error("Campaign ID is required to get start reports.");
  const response = await fetchWithAuth(`${API_URL}/${campaignId}`);
  if (!response.ok) {
    throw new Error("فشل في جلب تقارير البداية");
  }
  return response.json();
};
