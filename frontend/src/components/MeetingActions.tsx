"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { JoinMeetingModal } from "@/components/JoinMeetingModal";
import { createInstantMeeting, formatMeetingCode, joinMeeting } from "@/lib/api";

const actionStyle = "group flex min-w-0 flex-col items-center gap-2.5 rounded-xl px-1 py-2 text-center text-xs font-semibold leading-tight text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 disabled:opacity-60 sm:gap-3 sm:text-sm";
const iconStyle = "grid size-14 shrink-0 place-items-center rounded-2xl text-white shadow-sm transition group-hover:-translate-y-0.5 sm:size-[4.25rem]";
const blue = "bg-[#1555d6] hover:bg-[#1045b0]";
const inputStyle = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-700";
const personalMeetingId = "9238462779";

export function MeetingActions() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [startError, setStartError] = useState("");
  const [showJoin, setShowJoin] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [displayName, setDisplayName] = useState("Alex Johnson");
  const [joinError, setJoinError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  async function copyPersonalMeetingId() {
    try {
      await navigator.clipboard.writeText(personalMeetingId);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Couldn’t copy ID");
    }
  }

  async function startMeeting() {
    setCreating(true);
    setStartError("");
    try {
      const meeting = await createInstantMeeting();
      router.push(`/meeting/${meeting.meeting_code}?name=${encodeURIComponent(displayName.trim() || "Alex Johnson")}`);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : "Could not start the meeting.");
      setCreating(false);
    }
  }

  async function submitJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setJoinError("");
    const code = joinCode.replace(/\D/g, "");
    if (!/^\d{10,11}$/.test(code)) {
      setJoinError("Enter a 10- or 11-digit meeting ID.");
      return;
    }

    const name = displayName.trim() || "Guest";
    setJoining(true);
    try {
      await joinMeeting(code, name);
      router.push(`/meeting/${code}?name=${encodeURIComponent(name)}`);
    } catch (error) {
      setJoinError(error instanceof Error ? error.message : "Could not join the meeting.");
      setJoining(false);
    }
  }

  return (
    <section id="host" aria-label="Meeting actions" className="mx-auto mt-5 max-w-[26rem] scroll-mt-28 sm:mt-7">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          disabled={creating || joining}
          onClick={startMeeting}
          className={actionStyle}
        >
          <span className={`${iconStyle} bg-[#c7490d] group-hover:bg-[#a93b09]`}>
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
              <rect x="2" y="5" width="13" height="14" rx="3" />
              <path d="m15 10 7-4v12l-7-4" />
            </svg>
          </span>
          {creating ? "Starting…" : "New Meeting"}
        </button>

        <button
          id="join"
          type="button"
          aria-expanded={showJoin}
          aria-controls="join-meeting-form"
          onClick={() => setShowJoin(!showJoin)}
          className={`${actionStyle} scroll-mt-28`}
        >
          <span className={`${iconStyle} bg-[#1555d6] group-hover:bg-[#1045b0]`}>
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <path d="M7.5 12h9M12 7.5v9" />
            </svg>
          </span>
          Join Meeting
        </button>

        <Link href="/schedule" className={actionStyle}>
          <span className={`${iconStyle} bg-[#1555d6] group-hover:bg-[#1045b0]`}>
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M8 3v4m8-4v4M3 10h18m-13 5h2m4 0h2" />
            </svg>
          </span>
          Schedule Meeting
        </Link>
      </div>

      <JoinMeetingModal open={showJoin} onClose={() => setShowJoin(false)} />

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-600">
        <span>Personal Meeting ID</span>
        <button
          type="button"
          aria-label="Copy personal meeting ID"
          onClick={copyPersonalMeetingId}
          className="font-mono font-semibold text-slate-900 hover:text-blue-700"
        >
          {formatMeetingCode(personalMeetingId)}
        </button>
        <span role="status">{copyStatus}</span>
      </div>

      {startError && <p role="alert" className="mt-3 text-sm text-red-700">{startError}</p>}

      <form id="join-meeting-form" hidden={!showJoin} onSubmit={submitJoin} className="mt-5 space-y-3 rounded-2xl border border-indigo-100 bg-white p-4">
        <label className="block space-y-1 text-sm font-medium">
          <span>Meeting ID</span>
          <input inputMode="numeric" required value={joinCode} onChange={(event) => setJoinCode(event.target.value)} className={inputStyle} />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          <span>Your name</span>
          <input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} className={inputStyle} />
        </label>
        {joinError && <p role="alert" className="text-sm text-red-700">{joinError}</p>}
        <button type="submit" disabled={joining || creating} className={`${blue} rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60`}>
          {joining ? "Joining…" : "Join Meeting"}
        </button>
      </form>
    </section>
  );
}
