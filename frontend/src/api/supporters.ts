import fetchWithAuth from "../lib/apiClient";

export interface Supporter {
  id: string;
  name: string;
  imageUrl: string;
  imageBase64: string;
}

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/supporters`;

export async function fetchSupporters(): Promise<Supporter[]> {
  const res = await fetchWithAuth(API_URL);
  if (!res.ok) throw new Error("Failed to fetch supporters");
  return res.json();
}

export async function fetchSupporterById(id: string): Promise<Supporter> {
  const res = await fetchWithAuth(`${API_URL}/${id}`);
  if (!res.ok) throw new Error("Failed to fetch supporter");
  return res.json();
}

export async function createSupporter(data: FormData): Promise<Supporter> {
  const res = await fetchWithAuth(API_URL, {
    method: "POST",
    body: data,
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${res.status}`);
  }
  return res.json();
}

export async function updateSupporter(
  id: string,
  data: FormData
): Promise<Supporter> {
  const res = await fetchWithAuth(`${API_URL}/${id}`, {
    method: "PUT",
    body: data,
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${res.status}`);
  }
  return res.json();
}

export async function fetchSupportersByIds(
  ids: string[]
): Promise<Supporter[]> {
  if (!ids || ids.length === 0) {
    return [];
  }
  const supporterPromises = ids.map((id) => fetchSupporterById(id));
  const supporters = await Promise.all(supporterPromises);
  return supporters.filter((supporter) => supporter !== null);
}

export async function deleteSupporter(id: string): Promise<void> {
  const res = await fetchWithAuth(`${API_URL}/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete supporter");
}
