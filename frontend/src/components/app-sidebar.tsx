"use client";

import * as React from "react";
import {
  IconDashboard,
  IconUsers,
  IconStethoscope,
  IconUserCheck,
  IconChartBar,
  IconClipboardCheck,
  IconLayoutDashboard,
} from "@tabler/icons-react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { useAuth } from "@/hooks/useAuth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const pathname = usePathname();

  if (!user) {
    return null; // Or a loading skeleton
  }

  // Determine sidebar direction based on language
  const sidebarSide = i18n.language === "ar" ? "right" : "left";

  const isStatisticsActive = pathname === "/dashboard/statistics";

  const allNavGroups = [
    {
      label: t("sidebar.campaigns_management"),
      items: [
        {
          title: t("sidebar.awareness_campaigns"),
          url: "/dashboard/awareness-campaigns",
          icon: IconDashboard,
          roles: ["admin"],
        },
        {
          title: t("sidebar.campaign_statistics"),
          url: "/dashboard/campaign-statistics",
          icon: IconChartBar,
          roles: ["admin"],
        },
        {
          title: t("sidebar.attendance_management"),
          url: "/dashboard/attendance",
          icon: IconClipboardCheck,
          roles: ["admin", "attendance_viewer"],
        },
      ],
    },
    {
      label: t("sidebar.users_management"),
      items: [
        {
          title: t("sidebar.user_management"),
          url: "/dashboard/users",
          icon: IconUsers,
          roles: ["admin"],
        },
      ],
    },
    {
      label: t("sidebar.medical_services"),
      items: [
        {
          title: t("sidebar.practitioner_campaigns"),
          url: "/dashboard/practitioner-campaigns",
          icon: IconStethoscope,
          roles: ["admin", "doctor"],
        },
        {
          title: t("sidebar.reception_management"),
          url: "/dashboard/reception-campaigns",
          icon: IconUserCheck,
          roles: ["admin", "receptionist"],
        },
      ],
    },
  ];

  // Filter groups and items based on user role
  const navGroups = allNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => user.role && item.roles.includes(user.role)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const displayUser = {
    name: user.name,
    email: user.email,
    avatar: "./avatar.png", // Assuming a default avatar
  };

  return (
    <Sidebar collapsible="offcanvas" side={sidebarSide} {...props}>
      <SidebarHeader className="py-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1 h-fit "
            >
              <Link
                href="#"
                className="flex flex-col items-center justify-top gap-0.5 w-full text-center "
              >
                <img src="/logo.png" alt="Rohamaa Logo" className="w-28  " />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <hr className="w-[88%] mx-auto bg-gray-500 mt-1" />
      </SidebarHeader>
      <SidebarContent className="overflow-hidden py-2">
        {/* Pinned home item — admin only */}
        {user.role === "admin" && (
          <>
            <SidebarGroup className="py-0 pb-0">
              <SidebarGroupLabel className="text-gray-500 dark:text-gray-400 font-bold text-xs uppercase tracking-wider px-2 mb-1 pt-2">
                الرئيسية
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <div className="px-2 pb-1">
                  <Link href="/dashboard/statistics">
                    <div
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer",
                        isStatisticsActive
                          ? "bg-primary/[0.12] text-primary border border-primary/20"
                          : "bg-primary/[0.06] text-primary hover:bg-primary/[0.10]"
                      )}
                    >
                      <IconLayoutDashboard size={17} className="shrink-0" />
                      <span className="font-bold text-sm leading-tight">
                        {t("sidebar.statistics")}
                      </span>
                    </div>
                  </Link>
                </div>
              </SidebarGroupContent>
            </SidebarGroup>
            <hr className="w-[88%] mx-auto bg-gray-300 dark:bg-gray-700 mt-1 mb-0" />
          </>
        )}
        <NavMain groups={navGroups} />
      </SidebarContent>
      <hr className="w-[95%] mx-auto bg-gray-500" />
      <SidebarFooter className="py-2">
        <NavUser user={displayUser} />
      </SidebarFooter>
    </Sidebar>
  );
}
