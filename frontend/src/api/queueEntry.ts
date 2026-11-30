import fetchWithAuth from "../lib/apiClient";

const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/queueEntry`;

// get all queue entries in a campain by id
export const getQueueEntry = async (campaignId: string) => {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("فشل في جلب بيانات الانتظار");
  const data = await res.json();
  return data;
};

export const removeQueueEntry = async (
  campaignId: string,
  patientId: string
) => {
  try {
    const res = await fetchWithAuth(
      `${API_URL}/queue/${campaignId}/${patientId}`,
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      }
    );

    if (!res.ok) {
      const errorText = await res.text();
      console.error("Error response:", errorText);
      throw new Error(
        `فشل في حذف بيانات الانتظار: ${res.status} - ${errorText}`
      );
    }

    return res.json();
  } catch (error) {
    console.error("Error in removeQueueEntry:", error);
    throw error;
  }
};

export async function getCurrentPatient(campaignId: string) {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}/current`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error("فشل في جلب بيانات المريض الحالي");
  }
  return res.json();
}

export const updatePatientStatus = async (entryId: string, status: string) => {
  const res = await fetchWithAuth(`${API_URL}/queue/${entryId}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("فشل في تحديث حالة المريض");
  return res.json();
};

export async function markNoShow(campaignId: string) {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}/no-show`, {
    method: "PUT",
  });
  if (!res.ok) throw new Error("فشل في تحديث حالة عدم الحضور");
  return res.json();
}

export const completeSession = async (
  campaignId: string,
  patientId: string,
  sessionData: any
) => {
  // Use POST request as required
  const res = await fetchWithAuth(
    `${API_URL}/queue/${campaignId}/${patientId}/complete`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionData }),
    }
  );
  if (!res.ok) throw new Error("فشل في إكمال الجلسة");
  return res.json();
};

export async function callNextPatient(campaignId: string, doctorId: string) {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}/call`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ doctorId }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "فشل في استدعاء المريض التالي");
  }
  return res.json();
}

export async function releasePatient(entryId: string) {
  const res = await fetchWithAuth(`${API_URL}/queue/${entryId}/release`, {
    method: "PUT",
  });
  if (!res.ok) throw new Error("فشل في إعادة المريض إلى قائمة الانتظار");
  return res.json();
}

export const getWaitingPatients = async (campaignId: string) => {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}/waiting`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("فشل في جلب بيانات المرضى المنتظرين");
  return res.json();
};

export const skipPatient = async (campaignId: string, patientId: string) => {
  const res = await fetchWithAuth(
    `${API_URL}/queue/${campaignId}/${patientId}/skip`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("فشل في تخطي المريض");
  return res.json();
};

export const getHeldPatients = async (
  campaignId: string,
  doctorId: string
) => {
  const res = await fetchWithAuth(
    `${API_URL}/queue/${campaignId}/held/${doctorId}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("فشل في جلب بيانات المرضى المعلقة");
  return res.json();
};

export const holdPatient = async (campaignId: string, patientId: string) => {
  const res = await fetchWithAuth(
    `${API_URL}/queue/${campaignId}/${patientId}/hold`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("فشل في تعليق حالة المريض");
  return res.json();
};

export const getSkippedPatients = async (campaignId: string) => {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}/skipped`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("فشل في جلب بيانات المرضى الذين تم تخطيهم");
  return res.json();
};

export const returnSkippedPatient = async (
  campaignId: string,
  patientId: string
) => {
  const res = await fetchWithAuth(
    `${API_URL}/queue/${campaignId}/${patientId}/return`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("فشل في إعادة المريض إلى قائمة الانتظار");
  return res.json();
};

export const getOnHoldPatients = async (campaignId: string) => {
  const res = await fetchWithAuth(`${API_URL}/queue/${campaignId}/on-hold`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("فشل في جلب بيانات المرضى المعلقين");
  return res.json();
};
