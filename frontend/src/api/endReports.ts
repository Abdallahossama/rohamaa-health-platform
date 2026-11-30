import fetchWithAuth from "../lib/apiClient";

export interface EndReportData {
  // Define fields for end report data
  [key: string]: any;
}

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/reports/end`;

export async function createEndReport(campaignId: string, data: EndReportData) {
  if (!campaignId)
    throw new Error("Campaign ID is required to create an end report.");
  const res = await fetchWithAuth(`${API_URL}/${campaignId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("فشل في إنشاء تقرير النهاية");
  return res.json();
}

export async function updateEndReport(campaignId: string, data: EndReportData) {
  if (!campaignId)
    throw new Error("Campaign ID is required to update an end report.");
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

export async function fetchEndReportByCampaignId(campaignId: string) {
  if (!campaignId)
    throw new Error("Campaign ID is required to fetch an end report.");
  const res = await fetchWithAuth(`${API_URL}/${campaignId}`);
  if (!res.ok) {
    if (res.status === 404) {
      return {
        success: false,
        reportExists: false,
        message: "التقرير غير موجود",
      };
    } else if (res.status >= 500) {
      throw new Error("خطأ في الخادم. يرجى المحاولة لاحقاً");
    } else {
      throw new Error(`خطأ في الطلب: ${res.status}`);
    }
  }
  const data = await res.json();
  return { success: true, reportExists: true, data: data.data };
}

export async function fetchEndReportImages(reportId: string) {
  const res = await fetchWithAuth(
    `${process.env.NEXT_PUBLIC_BACKEND_API}/end-report-images/${reportId}/images`
  );
  if (!res.ok) {
    console.warn("Error fetching images:", res.statusText);
    return { success: false, images: [] };
  }
  return res.json();
}

export const getEndReports = async (campaignId: string) => {
  if (!campaignId)
    throw new Error("Campaign ID is required to get end reports.");
  const response = await fetchWithAuth(`${API_URL}/${campaignId}`);
  if (!response.ok) {
    throw new Error("Failed to fetch end reports");
  }
  return response.json();
};
