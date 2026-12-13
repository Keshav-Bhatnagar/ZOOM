"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { JoinMeetingModal } from "@/components/JoinMeetingModal";
import { ScheduleMeetingModal } from "@/components/ScheduleMeetingModal";
import { ApiError, createInstantMeeting, formatMeetingCode, hostMeetingPath, openPersonalRoomAsHost, PERSONAL_MEETING_ID } from "@/lib/api";

export function MeetingActions() {
  const router = useRouter();
  const [creatingMode, setCreatingMode] = useState<"instant" | "share" | "pmi" | null>(
    null
  );
  const [startError, setStartError] = useState("");
  const [showJoin, setShowJoin] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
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
      window.location.assign(hostMeetingPath(meeting.meeting_code, mode === "share"));
    } catch (error) {
      setStartError(
        error instanceof Error ? error.message : "Could not start the meeting."
      );
    } finally {
      setCreatingMode(null);
    }
  }

  async function startPersonalRoom() {
    if (creatingMode !== null) return;
    setNewMenuOpen(false);
    setCreatingMode("pmi");
    setStartError("");
    try {
      const path = await openPersonalRoomAsHost();
      router.push(path);
    } catch (error) {
      setStartError(
        error instanceof ApiError && error.status === 403
          ? "Personal Room is currently hosted in another session. Sign in for your own Personal Room or join by ID."
          : error instanceof Error
            ? error.message
            : "Could not open Personal Room."
      );
    } finally {
      setCreatingMode(null);
    }
  }

  return (
    <section id="host" aria-label="Meeting quick actions" className="mb-6">
      {/* Iconic 3-Button Centered Row matching app.zoom.us/wc/home */}
      <div className="relative mx-auto flex max-w-[340px] items-start justify-center gap-8 sm:gap-12">
        {/* 1. New meeting (Orange #ff742e 56px squircle + dropdown chevron) */}
        <div className="flex flex-col items-center sm:relative" ref={dropdownRef}>
          <button
            type="button"
            aria-label="New meeting"
            aria-busy={creatingMode !== null}
            disabled={creatingMode !== null}
            onClick={() => startMeeting("instant")}
            className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e71eb] disabled:cursor-wait"
          >
            <span className="grid size-14 place-items-center rounded-[18px] bg-[#ff742e] text-white transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:bg-[#e85e19]">
              <svg
                aria-hidden="true"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M15.5 7.5A2.5 2.5 0 0 1 18 10v.85l2.85-1.75A.95.95 0 0 1 22.25 9.9v4.2a.95.95 0 0 1-1.4.8L18 13.15V14a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 2 14v-4a2.5 2.5 0 0 1 2.5-2.5h11Z"
                  fill="currentColor"
                />
                <path
                  d="M5 19 19 5"
                  stroke="#ff742e"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                />
                <path
                  d="M5 19 19 5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </button>

          <button
            type="button"
            aria-label="New meeting options"
            disabled={creatingMode !== null}
            aria-expanded={newMenuOpen}
            onClick={() => setNewMenuOpen((prev) => !prev)}
            className="mt-2.5 inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[13px] font-normal leading-4 text-[#555b62] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
          >
            <span role="status">{creatingMode ? "Starting…" : "New meeting"}</span>
            <svg
              aria-hidden="true"
              className="size-4 text-[#040413]/56"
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
              <button
                type="button"
                onClick={startPersonalRoom}
                className="block w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-[#F5F6F8]"
              >
                <span className="block font-medium text-[#131619]">
                  Use Personal Meeting ID
                </span>
                <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-[#667080]">
                  {formatMeetingCode(PERSONAL_MEETING_ID)}
                </span>
              </button>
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

        {/* 2. Join (Blue #0e71eb 56px squircle) */}
        <button
          id="join"
          type="button"
          onClick={() => setShowJoin(true)}
          className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e71eb]"
        >
          <span className="grid size-14 place-items-center rounded-[18px] bg-[#0e71eb] text-white transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:bg-[#0b5ed7]">
            <svg
              aria-hidden="true"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
            >
              <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="currentColor" />
              <path
                d="M12 8v8M8 12h8"
                stroke="#0e71eb"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="mt-2.5 whitespace-nowrap py-0.5 text-[13px] font-normal leading-4 text-[#555b62] group-hover:text-[#222325]">
            Join
          </span>
        </button>

        {/* 3. Schedule (Blue #0e71eb 56px squircle with live date number) */}
        <button
          type="button"
          onClick={() => setShowSchedule(true)}
          className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e71eb]"
        >
          <span className="grid size-14 place-items-center rounded-[18px] bg-[#0e71eb] text-white transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:bg-[#0b5ed7]">
            <span className="flex size-[25px] flex-col items-center justify-between overflow-hidden rounded-[6px] bg-white pb-0.5 text-[#0e71eb]">
              <span className="h-[6px] w-full bg-[#0e71eb]/25" />
              <span className="text-[11px] font-bold leading-none tabular-nums">
                {todayNumber}
              </span>
            </span>
          </span>
          <span className="mt-2.5 whitespace-nowrap py-0.5 text-[13px] font-normal leading-4 text-[#555b62] group-hover:text-[#222325]">
            Schedule
          </span>
        </button>
      </div>

      {startError && (
        <p role="alert" className="mt-4 text-center text-xs font-medium text-[#DC2626]">
          {startError}
        </p>
      )}

      {/* 3 Quick-Access Shortcut Cards matching app.zoom.us/wc/home */}
      <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={startPersonalRoom}
          disabled={creatingMode !== null}
          className="flex h-14 items-center gap-3 rounded-2xl border border-[#dfe3e8] bg-white px-4 py-2 text-left transition-colors hover:border-[#c6cdd6] hover:bg-[#f8fafc] disabled:cursor-wait"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[#fff0f3] text-[#e11d48]">
            <svg
              aria-hidden="true"
              className="size-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
            >
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="truncate text-[14px] font-medium tracking-[-0.1px] text-[#222325]">
            Personal Room
          </span>
        </button>

        <Link
          href="/calendar"
          className="flex h-14 items-center gap-3 rounded-2xl border border-[#dfe3e8] bg-white px-4 py-2 transition-colors hover:border-[#c6cdd6] hover:bg-[#f8fafc]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(135deg,#eef6ff_0%,#f3ebff_100%)] text-[#5b6ef5]">
            <svg
              aria-hidden="true"
              className="size-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="5" width="15" height="15" rx="3" />
              <path d="M8 3v3m7-3v3M4 10h15" />
              <path d="M18 15v4m-2-2h4" stroke="#8b5cf6" strokeWidth="2" />
            </svg>
          </span>
          <span className="truncate text-[14px] font-medium tracking-[-0.1px] text-[#222325]">
            Calendar
          </span>
        </Link>

        <Link
          href="/chat"
          className="flex h-14 items-center gap-3 rounded-2xl border border-[#dfe3e8] bg-white px-4 py-2 transition-colors hover:border-[#c6cdd6] hover:bg-[#f8fafc]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(135deg,#ecfeff_0%,#f5f0ff_100%)] text-[#7c3aed]">
            <svg
              aria-hidden="true"
              className="size-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M13 19h7" stroke="#60a5fa" />
              <path d="M16.2 4.3a2.1 2.1 0 0 1 3 3L8.5 18l-4 1 1-4L16.2 4.3Z" />
              <path d="M7 6v3M5.5 7.5h3" stroke="#8b5cf6" strokeWidth="1.7" />
            </svg>
          </span>
          <span className="truncate text-[14px] font-medium tracking-[-0.1px] text-[#222325]">
            My Notes
          </span>
        </Link>
      </div>

      <JoinMeetingModal open={showJoin} onClose={() => setShowJoin(false)} />
      <ScheduleMeetingModal
        open={showSchedule}
        onClose={() => setShowSchedule(false)}
      />
    </section>
  );
}
