"use client";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";
import { IconLanguage } from "@tabler/icons-react";

export default function LanguageToggle({
  className = "",
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  const { i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  // Label is always written in the "other" language
  const label = isArabic ? "English" : "العربية";
  const nextLang = isArabic ? "en" : "ar";
  // If Arabic, button should be LTR for English word
  const dir = isArabic ? "ltr" : "rtl";

  const handleClick = () => {
    // Only allow language change for doctors (handled by AuthContext)
    // This button should only be visible for doctors anyway
    i18n.changeLanguage(nextLang);
    if (typeof window !== "undefined") {
      localStorage.setItem("lang", nextLang);
      document.documentElement.lang = nextLang;
      document.documentElement.dir = i18n.dir(nextLang);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size={"lg"}
      dir={dir}
      onClick={handleClick}
      aria-label="Toggle language"
      style={style}
      className="text-md font-bold "
    >
      {label}
      <IconLanguage />
    </Button>
  );
}
