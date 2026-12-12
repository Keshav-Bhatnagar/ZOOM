"use client";

import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isMeetingRoom = pathname.startsWith("/meeting/");

  if (isMeetingRoom) {
    return <>{children}</>;
  }

  return <DashboardShell pathname={pathname}>{children}</DashboardShell>;
}
