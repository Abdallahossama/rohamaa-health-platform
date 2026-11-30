"use client";

import { type Icon } from "@tabler/icons-react";


import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";

export function NavMain({
  groups,
}: {
  groups: {
    label: string;
    items: {
      title: string;
      url: string;
      icon?: Icon;
    }[];
  }[];
}) {
  return (
    <>
      {groups.map((group, index) => (
        <div key={group.label}>
          <SidebarGroup className="py-1">
            <SidebarGroupLabel className="text-gray-500 dark:text-gray-400 font-bold text-xs uppercase tracking-wider px-2 mb-1">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className=" items-start space-y-0.5">
                {group.items.map((item) => (
                  <Link href={item.url} key={item.title}>
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton tooltip={item.title} className="py-1.5">
                        {item.icon && <item.icon color="green" size={18}/>}
                        <span className="text-green-700 font-bold text-sm">{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </Link>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {index < groups.length - 1 && (
            <hr className="w-[88%] mx-auto bg-gray-300 dark:bg-gray-700 my-1" />
          )}
        </div>
      ))}
    </>
  );
}
