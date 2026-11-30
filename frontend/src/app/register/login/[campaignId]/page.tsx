"use client";
import { useState, useEffect } from "react";
import { loginPatient, verifyOtp } from "@/api/patient";
import { Button } from "@/components/ui/button";
import { useParams } from "next/navigation";
import Script from "next/dist/client/script";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDirection } from "@/hooks/useDirection";
import { translateError } from "@/utils/errorTranslation";

interface ApiError {
  message: string;
}

interface VerifyOtpResponse {
  success: boolean;
  waitingNumber: number | string;
  message: string;
}

export default function LoginPage() {
  const { t } = useTranslation();
  const { dir, textAlign } = useDirection();
  const [isOtp, setIsOtp] = useState<boolean>(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"login" | "otp" | "done">("login");
  const [waitingNumber, setWaitingNumber] = useState<string | number | null>(
    null
  );
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { campaignId } = useParams();

  // Check for pre-filled phone number from signup redirect
  useEffect(() => {
    const redirectPhone = localStorage.getItem("redirectPhone");
    if (redirectPhone) {
      setPhoneNumber(redirectPhone);
      localStorage.removeItem("redirectPhone"); // Clean up
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);
    setIsLoading(true);

    if (!phoneNumber) {
      setPhoneError(t("patient.login.enter_phone"));
      setIsLoading(false);
      return;
    }

    if (!phoneNumber.startsWith("5")) {
      setPhoneError(t("patient.login.phone_starts_5"));
      setIsLoading(false);
      return;
    }

    if (phoneNumber.length < 9) {
      const missingDigits = 9 - phoneNumber.length;
      let errorMessage = t("patient.login.phone_needs_digits", { count: missingDigits });
      
      // Fallback: If interpolation fails, manually replace {count}
      if (errorMessage.includes('{count}')) {
        errorMessage = errorMessage.replace('{count}', missingDigits.toString());
        console.warn('[Login] Interpolation failed, using manual replacement');
      }
      
      setPhoneError(errorMessage);
      setIsLoading(false);
      return;
    }

    if (phoneNumber.length > 9) {
      const extraDigits = phoneNumber.length - 9;
      let errorMessage = t("patient.login.phone_extra_digits", { count: extraDigits });
      
      // Fallback: If interpolation fails, manually replace {count}
      if (errorMessage.includes('{count}')) {
        errorMessage = errorMessage.replace('{count}', extraDigits.toString());
      }
      
      setPhoneError(errorMessage);
      setIsLoading(false);
      return;
    }

    if (!/^5[0-9]{8}$/.test(phoneNumber)) {
      setPhoneError(t("patient.login.phone_numbers_only"));
      setIsLoading(false);
      return;
    }

    const fullPhoneNumber = `966${phoneNumber}`;

    try {
      await loginPatient(fullPhoneNumber, campaignId as string);
      setStep("otp");
      setPhoneError(null);
    } catch (err) {
      const error = err as any;
      const translatedError = translateError(error.message, t, {
        waitingNumber: error.waitingNumber || '',
        status: error.status || ''
      });
      setPhoneError(translatedError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setIsLoading(true);

    if (!otp) {
      setOtpError(t("patient.login.enter_otp"));
      setIsLoading(false);
      return;
    }

    if (otp.length !== 6) {
      setOtpError(t("patient.login.otp_must_be_6", { count: otp.length }));
      setIsLoading(false);
      return;
    }

    if (!/^[0-9]{6}$/.test(otp)) {
      setOtpError(t("patient.login.otp_numbers_only"));
      setIsLoading(false);
      return;
    }

    const fullPhoneNumber = `966${phoneNumber}`;

    try {
      const response = await verifyOtp(
        fullPhoneNumber,
        otp,
        campaignId as string
      );
      let extractedNumber;

      if (typeof response === "object" && response !== null) {
        extractedNumber = response.waitingNumber;
      } else {
        extractedNumber = response;
      }

      if (extractedNumber === undefined || extractedNumber === null) {
        setOtpError(t("patient.login.waiting_number_not_found"));
      } else {
        setWaitingNumber(extractedNumber);
        setStep("done");
        setOtpError(null);
      }
    } catch (err) {
      const error = err as any;
      const translatedError = translateError(error.message, t, {
        waitingNumber: error.waitingNumber || '',
        status: error.status || ''
      });
      setOtpError(translatedError);
    } finally {
      setIsLoading(false);
    }
  };

  if (isOtp) {
    return (
      <>
        <Script id="set-theme" strategy="beforeInteractive">
          {`try { localStorage.setItem("theme", "light"); } catch(e) {}`}
        </Script>
        <div
          className="container h-[100vh] flex flex-col justify-center mx-auto p-4 text-center"
          dir={dir}
        >
          <div className="container w-[50%] mx-auto p-4 flex flex-col justify-center h-[100vh] align-center">
            <h2 className="text-2xl font-bold mb-4">
              {t("patient.login.enter_otp")}
            </h2>
            <input
              type="text"
              className="border-2 border-white-100 rounded-2xl w-[50%] mb-5 mx-auto h-10"
            />
            <Button
              onClick={() => setIsOtp(true)}
              className="text-white font-bold px-8 py-2 w-50 mx-auto"
              disabled={isLoading}
            >
              {isLoading
                ? t("patient.login.verifying")
                : t("patient.signup.start_registration")}
            </Button>
          </div>
        </div>
      </>
    );
  }

  if (step === "done" && waitingNumber !== null) {
    return (
      <>
        <Script id="set-theme" strategy="beforeInteractive">
          {`try { localStorage.setItem("theme", "light"); } catch(e) {}`}
        </Script>
        <div
          className="container h-[100vh] flex flex-col justify-center mx-auto p-4 text-center"
          dir={dir}
        >
          <h2 className="text-2xl font-bold mb-4">
            {t("patient.login.your_waiting_number")}
          </h2>
          <div className="text-4xl font-bold text-green-600">
            {String(waitingNumber)}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div
        className="container mx-auto p-4 flex flex-col justify-center h-[100vh] align-center"
        dir={dir}
      >
        <h2 className="text-2xl font-bold mb-4 text-center">
          {t("patient.login.title")}
        </h2>
        {step === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-center">
                {t("patient.login.phone")}
              </label>
              <div
                className={`flex items-center gap-2 w-[600px] max-sm:w-[300px] mx-auto ${
                  dir === "rtl" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded text-gray-700 select-none">
                  +966
                </span>
                <input
                  type="tel"
                  placeholder={t("patient.login.phone_placeholder")}
                  className={`border p-2 rounded ${
                    dir === "rtl" ? "text-right" : "text-left"
                  } flex-1 transition-colors ${
                    phoneError
                      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                      : "border-gray-300 focus:border-blue-500"
                  }`}
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (phoneError) setPhoneError(null);
                  }}
                  dir="ltr"
                  maxLength={9}
                />
              </div>
              {phoneError && (
                <div className="flex items-center gap-2 text-red-600 text-sm justify-center animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={16} />
                  <span>{phoneError}</span>
                </div>
              )}
            </div>
            <div className="text-center">
              <button
                type="submit"
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? t("patient.login.verifying") : t("common.login")}
              </button>
            </div>
          </form>
        )}
        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-center">
                {t("patient.login.otp_title")}
              </label>
              <input
                type="text"
                placeholder={t("patient.login.otp_placeholder")}
                className={`border p-2 rounded text-center w-[600px] max-sm:w-[300px] mx-auto text-2xl tracking-widest transition-colors ${
                  otpError
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-300 focus:border-green-500"
                }`}
                value={otp}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  setOtp(value);
                  if (otpError) setOtpError(null);
                }}
                maxLength={6}
              />
              {otpError && (
                <div className="flex items-center gap-2 text-red-600 text-sm justify-center animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={16} />
                  <span>{otpError}</span>
                </div>
              )}
            </div>
            <div className="text-center">
              <button
                type="submit"
                className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading
                  ? t("patient.login.verifying")
                  : t("patient.login.verify")}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
