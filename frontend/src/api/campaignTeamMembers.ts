import fetchWithAuth from "../lib/apiClient";

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_API;

export const getCampaignTeamMembers = async (campaignId: string) => {
  const response = await fetchWithAuth(
    `${API_BASE}/campaign-team-members/${campaignId}`
  );
  if (!response.ok) {
    throw new Error("Failed to fetch campaign team members");
  }
  return response.json();
};

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/teamMember`;

export interface Member {
  id: string;
  name: string;
  role: string;
  campaigns: string[];
}

// Fetch all members
export async function fetchMembers(): Promise<Member[]> {
  const res = await fetchWithAuth(API_URL);
  if (!res.ok) throw new Error("Failed to fetch members");
  return res.json();
}

// Fetch members by role
export async function fetchMembersByRole(role: string): Promise<Member[]> {
  const res = await fetchWithAuth(`${API_URL}/role/${role}`);
  if (!res.ok) throw new Error("Failed to fetch members");
  return res.json();
}

// Fetch one member by ID
export async function fetchMemberById(id: string): Promise<Member> {
  const res = await fetchWithAuth(`${API_URL}/${id}`);
  if (!res.ok) throw new Error("Failed to fetch member");
  return res.json();
}

// Create member
export async function createMember(data: {
  name: string;
  role: string;
}): Promise<Member> {
  const res = await fetchWithAuth(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create member");
  return res.json();
}

// Update member
export async function updateMember(
  id: string,
  data: { name?: string; role?: string }
): Promise<Member> {
  const res = await fetchWithAuth(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update member");
  return res.json();
}

// Delete member
export async function deleteMember(id: string) {
  const res = await fetchWithAuth(`${API_URL}/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete member");
  return res.json();
}

// Fetch multiple members by IDs
export async function fetchMembersByIds(ids: string[]): Promise<Member[]> {
  const res = await fetchWithAuth(`${API_URL}/by-ids`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!res.ok) throw new Error("Failed to fetch members by IDs");
  return res.json();
}
