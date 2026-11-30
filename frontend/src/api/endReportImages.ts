import fetchWithAuth from "../lib/apiClient";

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/end-report-images`;

export interface EndReportImage {
  id: string;
  imageUrl: string;
  campaignId: string;
}

// Fetch all images for a specific end report (campaign)
export async function fetchEndReportImages(
  campaignId: string
): Promise<EndReportImage[]> {
  if (!campaignId) {
    throw new Error("Campaign ID is required to fetch end report images.");
  }
  const res = await fetchWithAuth(`${API_URL}/${campaignId}/images`);
  if (!res.ok) {
    throw new Error("Failed to fetch end report images");
  }
  return res.json();
}

// Upload images for an end report
export async function uploadEndReportImages(
  campaignId: string,
  images: File[]
): Promise<any> {
  if (!campaignId) {
    throw new Error("Campaign ID is required to upload images.");
  }
  const formData = new FormData();
  images.forEach((image) => {
    formData.append("images", image);
  });

  const res = await fetchWithAuth(`${API_URL}/${campaignId}/upload`, {
    method: "POST",
    body: formData,
    // Let the browser set the Content-Type for multipart/form-data
    headers: {
      "Content-Type": "",
    },
  });

  if (!res.ok) {
    throw new Error("Failed to upload end report images");
  }
  return res.json();
}

// Delete an image
export async function deleteEndReportImage(imageId: string): Promise<any> {
  if (!imageId) {
    throw new Error("Image ID is required to delete an image.");
  }
  const res = await fetchWithAuth(`${API_URL}/image/${imageId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("Failed to delete end report image");
  }
  return res.json();
}
