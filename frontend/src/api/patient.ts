const API_URL = `${process.env.NEXT_PUBLIC_BACKEND_API}/patient`;

export async function getPatientAgeAndName(patientId: string) {
  try {
    const res = await fetch(`${API_URL}/get-patient-age-and-name/${patientId}`);

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "فشل في جلب بيانات المريض");
    return data.data;
  } catch (error) {
    console.error("Error fetching patient data:", error);
    throw new Error("فشل في جلب بيانات المريض");
  }
}

export async function loginPatient(phoneNumber: string, campaignId?: string) {
  const res = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber, campaignId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error: any = new Error(err.message || "فشل في إرسال رمز التحقق");
    error.waitingNumber = err.waitingNumber;
    error.status = err.status;
    throw error;
  }
  return res.json();
}

export async function verifyOtp(
  phoneNumber: string,
  otp: string,
  campaignId: string
) {
  const res = await fetch(`${API_URL}/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber, otp, campaignId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error: any = new Error(err.message || "رمز التحقق غير صحيح أو منتهي الصلاحية");
    error.waitingNumber = err.waitingNumber; // Preserve waitingNumber if present
    error.status = err.status; // Preserve status if present
    throw error;
  }
  return res.json();
}

// Define interface for patient signup data
interface PatientSignupData {
  phoneNumber: string;
  otp: string;
  campaignId?: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
  nationalId?: string;
  email?: string;
  address?: string;
  medicalHistory?: string[];
  [key: string]: unknown; // For any additional properties
}

// Now signupPatient expects phone, otp, and all patient data
export async function signupPatient(data: PatientSignupData) {
  const res = await fetch(`${API_URL}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error: any = new Error(err.message || "فشل في إنشاء حساب المريض");
    error.waitingNumber = err.waitingNumber; // Preserve waitingNumber if present
    error.status = err.status; // Preserve status if present
    throw error;
  }
  return res.json();
}

// Fix: send { phoneNumber } object, not just phone string
export async function generateOTPSignup(phoneNumber: string, campaignId?: string) {
  const res = await fetch(`${API_URL}/generate-OTP-Signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber, campaignId }),
  });
  
  const data = await res.json().catch(() => ({}));
  
  if (!res.ok) {
    const error: any = new Error(data.message || "فشل في إرسال رمز التحقق");
    error.waitingNumber = data.waitingNumber; // Preserve waitingNumber if present
    error.status = data.status; // Preserve status if present
    throw error;
  }
  
  // Return the response data (may include shouldRedirectToLogin flag)
  return data;
}
