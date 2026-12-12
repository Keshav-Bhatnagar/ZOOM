"use client";

import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isMeetingRoom = pathname.startsWith("/meeting/");

  if (isMeetingRoom) {
    return <>{children}</>;
  }

  if (["/", "/chat", "/calendar", "/contacts", "/schedule"].includes(pathname)) {
    return <DashboardShell pathname={pathname}>{children}</DashboardShell>;
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#131619]">
      <Navbar />
      <div className="mx-auto flex max-w-7xl">
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
