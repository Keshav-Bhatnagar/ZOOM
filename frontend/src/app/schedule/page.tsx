"use client";

import Link from "next/link";
import { ScheduleMeetingForm } from "@/components/ScheduleMeetingModal";

export default function SchedulePage() {
  return (
    <div className="mx-auto w-full max-w-[820px] px-4 py-6 sm:py-10">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-bold tracking-[-0.015em] text-[#222325]">
          Schedule Meeting
        </h1>
        <Link
          href="/calendar"
          className="text-[13px] font-medium text-[#0d6bde] hover:underline"
        >
          Open Calendar
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#dfe3e8] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
        <ScheduleMeetingForm showWindowControls={false} defaultExpanded />
      </div>
    </div>
  );
}
