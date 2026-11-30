const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/patient/portal`;

export async function portalLogin(phoneNumber: string) {
  const res = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ phoneNumber }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "فشل في إرسال رمز التحقق");
  }
  return res.json();
}

export async function portalVerifyOtp(phoneNumber: string, otp: string) {
  const res = await fetch(`${API_URL}/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ phoneNumber, otp }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "رمز التحقق غير صحيح أو منتهي الصلاحية");
  }
  return res.json();
}

export async function portalLogout() {
  const res = await fetch(`${API_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });
  return res.json();
}

export async function getPortalHistory() {
  const res = await fetch(`${API_URL}/history`, {
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "فشل في جلب السجل");
  }
  return res.json();
}

export async function getPortalCampaignDetail(campaignId: string) {
  const res = await fetch(`${API_URL}/campaign/${campaignId}`, {
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "فشل في جلب تفاصيل الحملة");
  }
  return res.json();
}
