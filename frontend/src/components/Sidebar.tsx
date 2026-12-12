"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PRODUCT_ITEMS = [
  { label: "AI", badge: "New", disabled: true },
  { label: "Meetings", href: "/#meetings" },
  { label: "Recordings", disabled: true },
  { label: "Summaries", disabled: true },
  { label: "Hub", badge: "New", disabled: true },
  { label: "Whiteboards", disabled: true },
  { label: "Notes", disabled: true },
  { label: "Clips", disabled: true },
  { label: "Tasks", disabled: true },
  { label: "Scheduler", href: "/schedule" },
];

export function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();

  const navContent = (
    <nav className="space-y-1">
      <Link
        href="/"
        onClick={onClose}
        className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
          pathname === "/"
            ? "bg-[#EBF3FF] text-[#0B5CFF]"
            : "text-[#374151] hover:bg-white"
        }`}
      >
        Home
      </Link>

      <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
        My Products
      </div>

      {PRODUCT_ITEMS.map((item) => {
        if (item.disabled || !item.href) {
          return (
            <div
              key={item.label}
              className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm text-[#4B5563]"
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="rounded bg-[#EBF3FF] px-1.5 py-0.5 text-[10px] font-medium text-[#0B5CFF]">
                  {item.badge}
                </span>
              )}
            </div>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onClose}
            className="block rounded-lg px-3 py-2 text-sm text-[#374151] transition hover:bg-white hover:text-[#0B5CFF]"
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside className="hidden w-52 shrink-0 border-r border-[#E5E7EB] bg-[#F7F9FC] px-3 py-4 md:block">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={onClose} />
          <aside className="relative z-50 w-64 border-r border-[#E5E7EB] bg-[#F7F9FC] px-3 py-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between px-3">
              <span className="text-lg font-extrabold text-[#0B5CFF]">zoom</span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-sm text-[#6B7280] hover:bg-white"
              >
                ✕
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
