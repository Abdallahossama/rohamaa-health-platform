"use client";
import { useEffect, useState } from "react";
import { DirectionProvider } from "@radix-ui/react-direction";
import { Tajawal } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import "../i18n";
import { I18nextProvider, useTranslation } from "react-i18next";
import i18n from "../i18n";

const tajawalFont = Tajawal({
  subsets: ["arabic"],
  variable: "--font-tajawal",
  weight: ["400", "700"],
});

function DirAndLangWrapper({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [dir, setDir] = useState(i18n.dir());
  const [lang, setLang] = useState(i18n.language);
  useEffect(() => {
    const cb = () => {
      setDir(i18n.dir());
      setLang(i18n.language);
      document.documentElement.lang = i18n.language;
      document.documentElement.dir = i18n.dir();
    };
    i18n.on("languageChanged", cb);
    cb();
    return () => i18n.off("languageChanged", cb);
  }, [i18n]);
  return (
    <html lang={lang} dir={dir} suppressHydrationWarning>
      <head>
        <title>جمعية رحماء </title>
      </head>
      <body
        className={(tajawalFont.className, "antialiased")}
        style={{ fontFamily: "Tajawal" }}
        suppressHydrationWarning
      >
        <DirectionProvider dir={dir}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AuthProvider>{children}</AuthProvider>
            <Toaster />
          </ThemeProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <I18nextProvider i18n={i18n}>
      <DirAndLangWrapper>{children}</DirAndLangWrapper>
    </I18nextProvider>
  );
}
