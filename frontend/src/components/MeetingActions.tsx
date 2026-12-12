"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { JoinMeetingModal } from "@/components/JoinMeetingModal";
import { createInstantMeeting, formatMeetingCode } from "@/lib/api";

const PERSONAL_MEETING_ID = "9238462779";
const DEFAULT_USER_NAME = "Alex Johnson";

export function MeetingActions() {
  const [creatingMode, setCreatingMode] = useState<"instant" | "share" | null>(
    null
  );
  const [startError, setStartError] = useState("");
  const [showJoin, setShowJoin] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [copiedPmi, setCopiedPmi] = useState(false);
  const [todayNumber, setTodayNumber] = useState("12");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTodayNumber(String(new Date().getDate()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!newMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNewMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setNewMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [newMenuOpen]);

  async function copyPersonalMeetingId() {
    try {
      await navigator.clipboard.writeText(PERSONAL_MEETING_ID);
      setCopiedPmi(true);
      setTimeout(() => setCopiedPmi(false), 1800);
    } catch {
      setCopiedPmi(false);
    }
  }

  async function startMeeting(mode: "instant" | "share") {
    if (creatingMode !== null) return;

    setNewMenuOpen(false);
    setCreatingMode(mode);
    setStartError("");
    try {
      const title =
        mode === "share" ? "Screen Share Session" : "Instant Meeting";
      const meeting = await createInstantMeeting(title);
      const query = new URLSearchParams({ name: DEFAULT_USER_NAME });
      if (mode === "share") query.set("share", "1");
      window.location.assign(`/meeting/${meeting.meeting_code}?${query.toString()}`);
    } catch (error) {
      setStartError(
        error instanceof Error ? error.message : "Could not start the meeting."
      );
    } finally {
      setCreatingMode(null);
    }
  }

  return (
    <section id="host" aria-label="Meeting quick actions" className="mt-8">
      {/* Iconic 3-Button Centered Row matching latest app.zoom.us/wc/home */}
      <div className="relative flex items-start justify-center gap-4 sm:gap-12">
        {/* 1. New meeting (Orange squircle + dropdown chevron) */}
        <div className="flex flex-col items-center sm:relative" ref={dropdownRef}>
          <button
            type="button"
            aria-label="New meeting"
            aria-busy={creatingMode !== null}
            disabled={creatingMode !== null}
            onClick={() => startMeeting("instant")}
            className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5CFF] disabled:cursor-wait"
          >
            <span className="grid size-[58px] place-items-center rounded-[18px] bg-[#FF742E] text-white transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:bg-[#E85E19]">
              <svg
                aria-hidden="true"
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="2.5" y="6" width="13.5" height="12" rx="3" />
                <path d="M17.2 9.6 21.5 7v10l-4.3-2.6V9.6Z" />
              </svg>
            </span>
          </button>

          <button
            type="button"
            disabled={creatingMode !== null}
            aria-expanded={newMenuOpen}
            onClick={() => setNewMenuOpen((prev) => !prev)}
            className="mt-2 inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[13px] font-medium text-[#525A66] transition-colors hover:bg-[#F2F4F7] hover:text-[#131619]"
          >
            <span role="status">{creatingMode ? "Starting…" : "New meeting"}</span>
            <svg
              aria-hidden="true"
              className="size-3.5 text-[#667080]"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {newMenuOpen && (
            <div className="absolute inset-x-0 top-full z-10 mx-auto mt-2 w-full max-w-60 overflow-hidden rounded-xl border border-[#E5E8EC] bg-white p-1.5 shadow-xl sm:right-auto sm:left-1/2 sm:w-60 sm:-translate-x-1/2">
              <button
                type="button"
                onClick={() => startMeeting("instant")}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-[#131619] hover:bg-[#F5F6F8]"
              >
                <span>Start with video</span>
              </button>
              <button
                type="button"
                onClick={() => startMeeting("share")}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-[#131619] hover:bg-[#F5F6F8]"
              >
                <span>Start screen share</span>
              </button>
              <div className="my-1 border-t border-[#F0F2F5]" />
              <Link
                href={`/meeting/${PERSONAL_MEETING_ID}?name=${encodeURIComponent(DEFAULT_USER_NAME)}`}
                onClick={() => setNewMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-xs hover:bg-[#F5F6F8]"
              >
                <span className="block font-medium text-[#131619]">
                  Use Personal Meeting ID
                </span>
                <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-[#667080]">
                  {formatMeetingCode(PERSONAL_MEETING_ID)}
                </span>
              </Link>
              <button
                type="button"
                onClick={copyPersonalMeetingId}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-[#0B5CFF] hover:bg-[#F5F6F8]"
              >
                <span>{copiedPmi ? "Copied PMI" : "Copy Personal Meeting ID"}</span>
              </button>
            </div>
          )}
        </div>

        {/* 2. Join (Blue squircle) */}
        <button
          id="join"
          type="button"
          onClick={() => setShowJoin(true)}
          className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5CFF]"
        >
          <span className="grid size-[58px] place-items-center rounded-[18px] bg-[#0B5CFF] text-white transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:bg-[#0047D1]">
            <svg
              aria-hidden="true"
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
            >
              <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="currentColor" />
              <path
                d="M12 8v8M8 12h8"
                stroke="#0B5CFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="mt-2 whitespace-nowrap py-0.5 text-[13px] font-medium text-[#525A66] group-hover:text-[#131619]">
            Join
          </span>
        </button>

        {/* 3. Schedule (Blue squircle with live date number) */}
        <Link
          href="/schedule"
          className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5CFF]"
        >
          <span className="grid size-[58px] place-items-center rounded-[18px] bg-[#0B5CFF] text-white transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:bg-[#0047D1]">
            <span className="flex size-[25px] flex-col items-center justify-between overflow-hidden rounded-[6px] bg-white pb-0.5 text-[#0B5CFF]">
              <span className="h-[6px] w-full bg-[#0B5CFF]/25" />
              <span className="text-[11px] font-bold leading-none tabular-nums">
                {todayNumber}
              </span>
            </span>
          </span>
          <span className="mt-2 whitespace-nowrap py-0.5 text-[13px] font-medium text-[#525A66] group-hover:text-[#131619]">
            Schedule
          </span>
        </Link>
      </div>

      {startError && (
        <p role="alert" className="mt-4 text-center text-xs font-medium text-[#DC2626]">
          {startError}
        </p>
      )}

      {/* 3 Quick-Access Cards matching Screenshot 1 (Recordings / Summaries / My Notes slot) */}
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          href={`/meeting/${PERSONAL_MEETING_ID}?name=${encodeURIComponent(DEFAULT_USER_NAME)}`}
          className="flex items-center gap-3 rounded-xl border border-[#E6E9EE] bg-white px-4 py-3.5 transition-colors hover:border-[#CFD6DF] hover:bg-[#FAFBFD]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#FFF0F2] text-[#E11D48]">
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="3" fill="currentColor" />
            </svg>
          </span>
          <span className="truncate text-[13px] font-semibold text-[#131619]">
            Personal Room
          </span>
        </Link>

        <Link
          href="/calendar"
          className="flex items-center gap-3 rounded-xl border border-[#E6E9EE] bg-white px-4 py-3.5 transition-colors hover:border-[#CFD6DF] hover:bg-[#FAFBFD]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EEF4FF] text-[#0B5CFF]">
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M8 3v4m8-4v4M4 10h16" />
            </svg>
          </span>
          <span className="truncate text-[13px] font-semibold text-[#131619]">
            Calendar
          </span>
        </Link>

        <Link
          href="/chat"
          className="flex items-center gap-3 rounded-xl border border-[#E6E9EE] bg-white px-4 py-3.5 transition-colors hover:border-[#CFD6DF] hover:bg-[#FAFBFD]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#F3EEFF] text-[#6D28D9]">
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
            </svg>
          </span>
          <span className="truncate text-[13px] font-semibold text-[#131619]">
            My Notes
          </span>
        </Link>
      </div>

      <JoinMeetingModal open={showJoin} onClose={() => setShowJoin(false)} />
    </section>
  );
}
