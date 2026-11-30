"use client";
import { useParams, useRouter } from "next/navigation";
import LogoCloud from "@/components/logo-cloud";
import Image from "next/image";
import logo from "../../../../public/logo.png";
import React from "react";
import Script from "next/dist/client/script";
import { useTranslation } from "react-i18next";
import LanguageToggle from "@/components/LanguageToggle";

export default function RegistrationPage() {
  const router = useRouter();
  const { campaignId } = useParams();
  const { t, i18n } = useTranslation();
  const dir = i18n.language === "ar" ? "rtl" : "ltr";

  return (
    <>
      <Script id="set-theme" strategy="beforeInteractive">
        {`try { localStorage.setItem("theme", "light"); } catch(e) {}`}
      </Script>
      <div className="!light min-h-[100vh] mx-auto flex flex-col justify-center items-center shadow-lg p-8 !bg-background ">
        <div className="container mx-auto w-[95%] ">
          {/* Language Toggle - Only on this page */}
          <div className="flex justify-end pb-6">
            <LanguageToggle />
          </div>

          <div className="p-4 text-center" dir={dir}>
            <Image
              className="mb-[5rem] mx-auto"
              src={logo}
              alt="Rohamaa"
              width={150}
              height={50}
            />
            <h1 className="text-2xl font-bold mb-8">
              {t("register.choose_type")}
            </h1>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => router.push("/register/signup/" + campaignId)}
                className="bg-blue-500 hover:bg-blue-600 text-[15px] text-white px-2 py-3 rounded-lg font-bold transition-colors"
              >
                {t("register.new_signup")}
              </button>
              <button
                onClick={() => router.push("/register/login/" + campaignId)}
                className="bg-green-500 hover:bg-green-600 text-[15px] text-white px-2 py-3 rounded-lg font-bold transition-colors"
              >
                {t("register.existing_user")}
              </button>
            </div>
          </div>
          <LogoCloud campaignId={campaignId as string} />
        </div>
      </div>
    </>
  );
}
