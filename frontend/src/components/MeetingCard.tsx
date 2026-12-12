"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMeetingCode } from "@/lib/api";
import { Meeting } from "@/types/meeting";

export function MeetingCard({ meeting }: { meeting: Meeting }) {
  const [copied, setCopied] = useState(false);

  const timestamp = meeting.started_at ?? meeting.scheduled_at ?? meeting.created_at;
  const meetingDate = new Date(
    /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`
  );

  const displayTime = meetingDate.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(meeting.meeting_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#FAFBFD] sm:flex-row sm:items-center">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="truncate text-[13px] font-semibold text-[#131619]">
            {meeting.title}
          </h3>
          {meeting.status === "live" && (
            <span className="text-[11px] font-semibold text-[#0E8A56]">Live</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#667080]">
          <time dateTime={meetingDate.toISOString()} className="tabular-nums">
            {displayTime}
          </time>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{meeting.duration_minutes} min</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleCopy}
            className="font-mono text-[11px] tabular-nums text-[#525A66] hover:text-[#0B5CFF]"
            title="Copy meeting ID"
          >
            {formatMeetingCode(meeting.meeting_code)}
            {copied ? " (Copied)" : ""}
          </button>
          {meeting.status === "ended" && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {meeting.participants.length} participant
                {meeting.participants.length === 1 ? "" : "s"}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {meeting.status !== "ended" ? (
          <Link
            href={`/meeting/${meeting.meeting_code}?name=${encodeURIComponent("Alex Johnson")}`}
            className="inline-flex min-h-8 items-center whitespace-nowrap rounded-lg bg-[#0B5CFF] px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#0047D1]"
          >
            {meeting.status === "live" ? "Join" : "Start"}
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-8 items-center whitespace-nowrap rounded-lg border border-[#E6E9EE] bg-white px-3 py-1 text-xs font-medium text-[#667080] transition-colors hover:bg-[#F5F6F8] hover:text-[#131619]"
          >
            {copied ? "Copied" : "Copy ID"}
          </button>
        )}
      </div>
    </div>
  );
}
