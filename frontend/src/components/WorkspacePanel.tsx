import type { ReactNode } from "react";

export const workspaceInput =
  "w-full rounded-lg border border-[#D4DBE4] bg-white px-3 py-2 text-sm text-[#131619] placeholder:text-[#7B8694] transition-colors focus:border-[#0B5CFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5CFF]/20";

export const workspaceButton =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap shrink-0 rounded-lg bg-[#0B5CFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0047D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5CFF] disabled:opacity-55";

export const workspaceSecondaryButton =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap shrink-0 rounded-lg border border-[#D4DBE4] bg-white px-4 py-2 text-xs font-medium text-[#131619] transition-colors hover:bg-[#F5F6F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5CFF] disabled:opacity-55";

export function WorkspacePanel({
  sidebar,
  sidebarWidth = "md:grid-cols-[17rem_minmax(0,1fr)]",
  children,
}: {
  sidebar: ReactNode;
  sidebarWidth?: string;
  children: ReactNode;
}) {
  return (
    <div className={`grid min-h-0 flex-1 ${sidebarWidth}`}>
      <aside className="flex min-h-0 flex-col overflow-y-auto border-b border-[#EBEEF2] bg-white p-4 md:border-r md:border-b-0">
        {sidebar}
      </aside>
      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-white">
        {children}
      </div>
    </div>
  );
}
