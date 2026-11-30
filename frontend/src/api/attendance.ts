import fetchWithAuth from "../lib/apiClient";

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/attendance`;

export interface Attendance {
  _id?: string;
  campaignId:
    | string
    | {
        _id: string;
        campaignName: string;
        date: string;
        executionLocation: string;
      };
  volunteerId?:
    | string
    | {
        _id: string;
        name: string;
        email: string;
        phone: string;
      }
    | null;
  type: "rohamaa" | "health";
  dayNumber: number;
  sessionDate: string;
  checkIn: string;
  checkOut: string | null;
  status?: "present" | "absent" | "late";
  notes?: string;
  volunteerInfo?: {
    name: string;
    email: string;
    signatureCheckIn?: string;
    signatureCheckOut?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface DayGroup {
  dayNumber: number;
  sessionDate: string | null;
  total: number;
  checkedOut: number;
  records: Attendance[];
}

export interface CheckInData {
  campaignId: string;
  volunteerId: string;
  type: "rohamaa" | "health";
  dayNumber: number;
  sessionDate: string;
  notes?: string;
}

// Check in a volunteer (admin)
export async function checkInVolunteer(data: CheckInData): Promise<Attendance> {
  const res = await fetchWithAuth(`${API_URL}/check-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to check in volunteer");
  }
  return res.json();
}

// Check out a volunteer (admin)
export async function checkOutVolunteer(attendanceId: string): Promise<Attendance> {
  const res = await fetchWithAuth(`${API_URL}/check-out/${attendanceId}`, {
    method: "POST",
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to check out volunteer");
  }
  return res.json();
}

// Get all attendance for a campaign (flat list)
export async function getAttendanceByCampaign(
  campaignId: string,
  type?: "rohamaa" | "health"
): Promise<Attendance[]> {
  const url = type
    ? `${API_URL}/campaign/${campaignId}?type=${type}`
    : `${API_URL}/campaign/${campaignId}`;
  const res = await fetchWithAuth(url, { cache: "no-store" });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch attendance");
  }
  return res.json();
}

// Get attendance for a specific day of a campaign
export async function getAttendanceByDay(
  campaignId: string,
  dayNumber: number
): Promise<Attendance[]> {
  const res = await fetchWithAuth(
    `${API_URL}/campaign/${campaignId}/day/${dayNumber}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch day attendance");
  }
  return res.json();
}

// Get all days grouped with counts
export async function getAttendanceGroupedByDay(
  campaignId: string
): Promise<DayGroup[]> {
  const res = await fetchWithAuth(
    `${API_URL}/campaign/${campaignId}/by-day`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch grouped attendance");
  }
  return res.json();
}

// Get a daily-expiring token for QR generation (admin/attendance_viewer only)
export async function getDayToken(
  campaignId: string,
  dayNumber: number
): Promise<{ token: string; expiresAt: number; sessionDate: string }> {
  const res = await fetchWithAuth(
    `${API_URL}/campaign/${campaignId}/token?day=${dayNumber}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to fetch day token");
  }
  return res.json();
}

// Get all days a specific person attended
export async function getPersonAttendanceHistory(
  campaignId: string,
  email: string
): Promise<Attendance[]> {
  const res = await fetchWithAuth(
    `${API_URL}/campaign/${campaignId}/person?email=${encodeURIComponent(email)}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch person history");
  }
  return res.json();
}

// Get volunteer attendance history
export async function getVolunteerAttendance(volunteerId: string): Promise<Attendance[]> {
  const res = await fetchWithAuth(`${API_URL}/volunteer/${volunteerId}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch volunteer attendance");
  }
  return res.json();
}

// Update attendance status (admin)
export async function updateAttendanceStatus(
  attendanceId: string,
  status: "present" | "absent" | "late"
): Promise<Attendance> {
  const res = await fetchWithAuth(`${API_URL}/status/${attendanceId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to update attendance status");
  }
  return res.json();
}

// Public check-in (no authentication required)
export async function publicCheckIn(data: {
  campaignId: string;
  name: string;
  email: string;
  dayNumber: number;
  sessionDate: string;
  token: string;
  signature?: string;
}): Promise<Attendance> {
  const res = await fetch(`${API_URL}/public/check-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to check in");
  }
  return res.json();
}

// Public check-out (no authentication required)
export async function publicCheckOut(data: {
  campaignId: string;
  name: string;
  email: string;
  dayNumber: number;
  token: string;
  signature?: string;
}): Promise<Attendance> {
  const res = await fetch(`${API_URL}/public/check-out`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to check out");
  }
  return res.json();
}
