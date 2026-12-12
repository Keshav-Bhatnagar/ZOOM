"use client";

import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <DashboardShell pathname={pathname}>{children}</DashboardShell>;
}
