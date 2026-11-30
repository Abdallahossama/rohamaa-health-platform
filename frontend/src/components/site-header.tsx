"use client";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import ModeToggle from "./ModeToggle";
import LanguageToggle from "@/components/LanguageToggle";
import { useAuthContext } from "@/context/AuthContext";

interface SiteHeaderProps {
  title: string;
}

export function SiteHeader({ title }: SiteHeaderProps) {
  const { user } = useAuthContext();
  const showLanguageToggle = user?.role === "doctor";

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <ModeToggle />
        <h1 className="text-base w-full font-bold text-center">{title}</h1>
        {showLanguageToggle && <LanguageToggle />}
      </div>
    </header>
  );
}
