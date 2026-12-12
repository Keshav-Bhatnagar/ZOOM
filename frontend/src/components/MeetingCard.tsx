"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMeetingCode } from "@/lib/api";
import { Meeting } from "@/types/meeting";

export function MeetingCard({ meeting }: { meeting: Meeting }) {
  const [copied, setCopied] = useState(false);

  const statusStyles: Record<Meeting["status"], string> = {
    live: "bg-emerald-50 text-emerald-700 border-emerald-200",
    scheduled: "bg-[#EBF3FF] text-[#0B5CFF] border-[#BFDBFE]",
    ended: "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]",
  };

  const timestamp = meeting.started_at ?? meeting.scheduled_at ?? meeting.created_at;
  // SQLite returns UTC timestamps without an offset.
  const meetingDate = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`);
  const displayTime = meetingDate.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const handleCopy = async () => {
    await navigator.clipboard.writeText(meeting.meeting_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs transition hover:border-[#D1D5DB] sm:flex-row sm:items-center">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold break-words text-[#131619]">{meeting.title}</h3>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[meeting.status]}`}
          >
            {meeting.status}
          </span>
        </div>
        {meeting.description && (
          <p className="text-sm text-[#6B7280]">{meeting.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280]">
          <time dateTime={meetingDate.toISOString()}>{displayTime}</time>
          <span aria-hidden="true">·</span>
          <span>{meeting.duration_minutes} min</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleCopy}
            className="font-mono text-[#374151] hover:text-[#0B5CFF]"
            title="Copy meeting ID"
          >
            ID: {formatMeetingCode(meeting.meeting_code)}{" "}
            {copied ? "(Copied)" : ""}
          </button>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {meeting.status !== "ended" ? (
          <Link
            href={`/meeting/${meeting.meeting_code}`}
            className="rounded-lg bg-[#0B5CFF] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0047D1]"
          >
            {meeting.status === "live" ? "Join" : "Start"}
          </Link>
        ) : (
          <span className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-xs text-[#6B7280]">
            {meeting.participants.length} participant
            {meeting.participants.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </div>
  );
}
