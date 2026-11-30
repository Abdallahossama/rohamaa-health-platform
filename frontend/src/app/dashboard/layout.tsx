"use client";

import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import RouteGuard from "@/components/RouteGuard";
import { useTranslation } from "react-i18next";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { i18n } = useTranslation();

  // Determine direction based on language
  const isArabic = i18n.language === "ar";
  const direction = isArabic ? "rtl" : "ltr";

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 62)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
      dir={direction}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <RouteGuard>{children}</RouteGuard>
      </SidebarInset>
    </SidebarProvider>
  );
}
