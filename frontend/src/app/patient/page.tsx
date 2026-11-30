"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useDirection } from "@/hooks/useDirection";
import { portalLogin, portalVerifyOtp } from "@/api/patientPortal";
import LanguageToggle from "@/components/LanguageToggle";
import { AlertCircle, Loader2 } from "lucide-react";

function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00966")) digits = digits.slice(5);
  else if (digits.startsWith("966")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export default function PatientPortalLogin() {
  const { t } = useTranslation();
  const { dir } = useDirection();
  const router = useRouter();
  const [rawPhone, setRawPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const cleaned = normalizePhone(rawPhone);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!cleaned) {
      setError(t("patient.portal.phone_required"));
      return;
    }
    if (cleaned.length < 9) {
      setError(t("patient.portal.phone_short"));
      return;
    }
    if (cleaned.length > 9) {
      setError(t("patient.portal.phone_long"));
      return;
    }

    const fullPhoneNumber = `966${cleaned}`;

    setIsLoading(true);
    try {
      await portalLogin(fullPhoneNumber);
      setStep("otp");
    } catch (err: any) {
      if (err.message === "PATIENT_NOT_FOUND") {
        setError(t("patient.portal.not_found"));
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!otp) {
      setError(t("patient.portal.otp_required"));
      return;
    }
    if (otp.length !== 6 || !/^[0-9]{6}$/.test(otp)) {
      setError(t("patient.portal.otp_invalid"));
      return;
    }

    const fullPhoneNumber = `966${cleaned}`;

    setIsLoading(true);
    try {
      await portalVerifyOtp(fullPhoneNumber, otp);
      router.push("/patient/history");
    } catch (err: any) {
      if (err.message === "INVALID_OTP") {
        setError(t("patient.portal.invalid_otp"));
      } else if (err.message === "OTP_EXPIRED") {
        setError(t("patient.portal.otp_expired"));
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50 p-4"
      dir={dir}
    >
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <img src="/logo.png" width={160} alt="Rohamaa" className="mb-4" />
          <h1 className="text-2xl font-bold text-gray-800">
            {t("patient.portal.title")}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {t("patient.portal.subtitle")}
          </p>
          <div className="mt-3">
            <LanguageToggle />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          {step === "phone" ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("patient.portal.phone_label")}
                </label>
                <div className="flex items-center gap-2 flex-row-reverse">
                  <span className="shrink-0 px-3 py-2.5 bg-gray-100 border border-gray-200 rounded-lg text-gray-600 text-sm select-none">
                    966+
                  </span>
                  <input
                    type="tel"
                    placeholder="5XXXXXXXX"
                    className={`w-full px-4 py-2.5 border rounded-lg text-left transition-colors outline-none ${
                      error
                        ? "border-red-400 focus:border-red-500"
                        : "border-gray-200 focus:border-teal-500"
                    }`}
                    value={rawPhone}
                    onChange={(e) => {
                      setRawPhone(e.target.value.replace(/[^\d+]/g, ""));
                      if (error) setError(null);
                    }}
                    dir="ltr"
                    maxLength={15}
                    autoFocus
                  />
                </div>
                {rawPhone && cleaned !== rawPhone.replace(/\D/g, "") && (
                  <p className="text-xs text-teal-600 mt-1">
                    {t("patient.portal.will_send_to")}{" "}
                    <span dir="ltr" className="font-mono">
                      +966{cleaned}
                    </span>
                  </p>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading && <Loader2 size={18} className="animate-spin" />}
                {isLoading
                  ? t("patient.portal.sending_otp")
                  : t("patient.portal.send_otp")}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("patient.portal.otp_label")}
                </label>
                <p className="text-xs text-gray-400 mb-3">
                  {t("patient.portal.otp_sent_to")}{" "}
                  <span dir="ltr" className="font-mono">
                    +966{cleaned}
                  </span>
                </p>
                <input
                  type="text"
                  placeholder="000000"
                  className={`w-full px-4 py-3 border rounded-lg text-center text-2xl tracking-[0.5em] transition-colors outline-none ${
                    error
                      ? "border-red-400 focus:border-red-500"
                      : "border-gray-200 focus:border-teal-500"
                  }`}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ""));
                    if (error) setError(null);
                  }}
                  maxLength={6}
                  dir="ltr"
                  autoFocus
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading && <Loader2 size={18} className="animate-spin" />}
                {isLoading
                  ? t("patient.portal.verifying")
                  : t("patient.portal.confirm")}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtp("");
                  setError(null);
                }}
                className="w-full text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                {t("patient.portal.change_phone")}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          {t("patient.portal.footer")}
        </p>
      </div>
    </div>
  );
}
