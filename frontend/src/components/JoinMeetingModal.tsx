"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  formatMeetingCode,
  getAccountToken,
  getCurrentAccount,
  getMeeting,
  getRecentMeetings,
  getUpcomingMeetings,
  type Account,
} from "@/lib/api";
import type { Meeting } from "@/types/meeting";

export function parseMeetingCode(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/meeting\/(\d{10,11})/);
  if (urlMatch) {
    return urlMatch[1];
  }
  return trimmed.replace(/\D/g, "");
}

export function JoinMeetingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [rawInput, setRawInput] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [muteAudio, setMuteAudio] = useState(false);
  const [turnOffVideo, setTurnOffVideo] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [historyMeetings, setHistoryMeetings] = useState<Meeting[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    const current = getAccountToken() ? getCurrentAccount() : Promise.resolve(null);
    current.then((profile) => {
      if (active) setAccount(profile);
    }).catch((error) => {
      if (active) {
        setAccount(null);
        setError(error instanceof Error ? error.message : "Couldn’t load your profile.");
      }
    });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    Promise.all([
      getUpcomingMeetings(controller.signal),
      getRecentMeetings(controller.signal),
    ])
      .then(([upcoming, recent]) => {
        if (!controller.signal.aborted) {
          const combined = [...upcoming, ...recent];
          const seen = new Set<string>();
          const unique = combined.filter((item) => {
            if (seen.has(item.meeting_code)) return false;
            seen.add(item.meeting_code);
            return true;
          });
          setHistoryMeetings(unique.slice(0, 6));
        }
      })
      .catch(() => {});

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      controller.abort();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const canJoin = rawInput.trim().length > 0 && (Boolean(account) || displayName.trim().length > 0) && !submitting && account !== undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canJoin) return;
    setError("");

    const code = parseMeetingCode(rawInput);
    if (code.length < 10 || code.length > 11) {
      setError("Enter a valid 10- or 11-digit Meeting ID or invite link.");
      return;
    }

    const name = account?.name ?? displayName.trim();
    setSubmitting(true);
    try {
      const meeting = await getMeeting(code);
      if (meeting.status === "ended") throw new Error("This meeting has already ended.");
      onClose();
      const query = new URLSearchParams({ name });
      if (muteAudio) query.set("mute", "1");
      if (turnOffVideo) query.set("videoOff", "1");
      router.push(`/meeting/${code}?${query.toString()}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Meeting not found or unavailable."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl border border-[#e5e8ec] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="join-modal-title"
          className="text-[18px] font-bold tracking-[-0.015em] text-[#222325]"
        >
          Join Meeting
        </h2>

        <form onSubmit={handleSubmit} className="mt-4">
          <div className="relative">
            <label
              htmlFor="join-meeting-code"
              className="mb-1.5 block text-[13px] font-normal text-[#555b62]"
            >
              Meeting ID or Personal Link Name
            </label>
            <div className="relative">
              <input
                id="join-meeting-code"
                name="meetingId"
                type="text"
                autoFocus
                placeholder=""
                value={rawInput}
                onChange={(e) => {
                  setRawInput(e.target.value);
                  setError("");
                }}
                className="h-10 w-full rounded-xl border border-[#b7c0cc] bg-white pr-9 pl-3.5 text-[14px] text-[#222325] transition-colors focus:border-[#0d6bde] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Choose from recent meetings"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="absolute inset-y-0 right-0 grid w-9 place-items-center text-[#555b62] hover:text-[#222325]"
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {dropdownOpen && (
              <div className="absolute right-0 left-0 z-20 mt-1 overflow-hidden rounded-xl border border-[#e5e8ec] bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setRawInput("9238462779");
                    setDropdownOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#f1f4f6]"
                >
                  <span className="truncate font-medium text-[#222325]">
                    Personal Meeting Room
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#555b62]">
                    923 846 2779
                  </span>
                </button>
                {historyMeetings.map((item) => (
                  <button
                    key={item.meeting_code}
                    type="button"
                    onClick={() => {
                      setRawInput(item.meeting_code);
                      setDropdownOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#f1f4f6]"
                  >
                    <span className="truncate font-medium text-[#222325]">
                      {item.title}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#555b62]">
                      {formatMeetingCode(item.meeting_code)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {account ? (
            <p className="mt-3.5 text-xs text-slate-600">Joining as <strong className="text-slate-900">{account.name}</strong></p>
          ) : account === null && (
              <div>
                <label
                  htmlFor="join-display-name"
                  className="mt-3.5 mb-1 block text-xs font-medium text-[#555b62]"
                >
                  Your name
                </label>
                <input
                  id="join-display-name"
                  name="displayName"
                  type="text"
                  required
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-8 w-full rounded-lg border border-[#d1d5db] bg-white px-2.5 text-xs text-[#222325] focus:border-[#0d6bde] focus:outline-none"
                />
              </div>
          )}

          {showOptions && (
            <div className="mt-3.5 space-y-2.5 rounded-xl border border-[#e5e8ec] bg-[#fafbfd] p-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#222325]">
                <input
                  type="checkbox"
                  checked={muteAudio}
                  onChange={(e) => setMuteAudio(e.target.checked)}
                  className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                />
                Don&apos;t connect to audio
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#222325]">
                <input
                  type="checkbox"
                  checked={turnOffVideo}
                  onChange={(e) => setTurnOffVideo(e.target.checked)}
                  className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                />
                Turn off my video
              </label>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          <div className="mt-7 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              className="text-[12px] font-medium text-[#555b62] hover:text-[#222325]"
            >
              {showOptions ? "Hide options" : "Join options"}
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center whitespace-nowrap rounded-lg bg-[#f1f4f6] px-4 text-[13px] font-medium text-[#0d6bde] transition-colors hover:bg-[#e5eaef]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canJoin}
                className={`inline-flex h-8 items-center whitespace-nowrap rounded-lg px-4 text-[13px] font-semibold transition-colors ${
                  canJoin
                    ? "bg-[#0d6bde] text-white hover:bg-[#0b5ed7]"
                    : "cursor-not-allowed bg-[#f1f4f6] text-[#9aa3af]"
                }`}
              >
                {submitting ? "Joining…" : "Join"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
