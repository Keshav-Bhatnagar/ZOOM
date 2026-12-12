"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { getMeeting, joinMeeting } from "@/lib/api";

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
  const [displayName, setDisplayName] = useState("Alex Johnson");
  const [muteAudio, setMuteAudio] = useState(false);
  const [turnOffVideo, setTurnOffVideo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const code = parseMeetingCode(rawInput);
    if (code.length < 10 || code.length > 11) {
      setError("Enter a valid 10- or 11-digit Meeting ID or invite link.");
      return;
    }

    const name = displayName.trim() || "Guest";
    setSubmitting(true);
    try {
      await getMeeting(code);
      await joinMeeting(code, name);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="join-modal-title" className="text-lg font-semibold text-[#131619]">
            Join Meeting
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close join dialog"
            className="grid size-8 place-items-center rounded-lg text-[#5B6573] transition-colors hover:bg-[#F4F6F9] hover:text-[#131619]"
          >
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 5l10 10M15 5 5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="join-meeting-code"
              className="mb-1.5 block text-xs font-semibold text-[#374151]"
            >
              Meeting ID or invite link
            </label>
            <input
              id="join-meeting-code"
              type="text"
              required
              autoFocus
              placeholder="e.g. 923 846 2779"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className="w-full rounded-lg border border-[#D4DBE4] bg-white px-3.5 py-2.5 font-mono text-sm text-[#131619] placeholder:font-sans placeholder:text-[#7B8694] focus:border-[#0B5CFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5CFF]/20"
            />
          </div>

          <div>
            <label
              htmlFor="join-display-name"
              className="mb-1.5 block text-xs font-semibold text-[#374151]"
            >
              Your name
            </label>
            <input
              id="join-display-name"
              type="text"
              required
              placeholder="Enter your display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-[#D4DBE4] bg-white px-3.5 py-2.5 text-sm text-[#131619] placeholder:text-[#7B8694] focus:border-[#0B5CFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5CFF]/20"
            />
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#374151]">
              <input
                type="checkbox"
                checked={muteAudio}
                onChange={(e) => setMuteAudio(e.target.checked)}
                className="size-4 rounded border-[#D4DBE4] accent-[#0B5CFF]"
              />
              Don&apos;t connect to audio
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#374151]">
              <input
                type="checkbox"
                checked={turnOffVideo}
                onChange={(e) => setTurnOffVideo(e.target.checked)}
                className="size-4 rounded border-[#D4DBE4] accent-[#0B5CFF]"
              />
              Turn off my video
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5 border-t border-[#EEF2F6] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-[#D4DBE4] bg-white px-4 py-2 text-sm font-medium text-[#131619] transition-colors hover:bg-[#F4F6F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-[#0B5CFF] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0047D1] disabled:opacity-60"
            >
              {submitting ? "Joining…" : "Join"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
