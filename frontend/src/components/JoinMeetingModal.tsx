"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const code = parseMeetingCode(rawInput);
    if (code.length < 10 || code.length > 11) {
      setError("Enter a valid 10-digit Meeting ID or invite link.");
      return;
    }

    const name = displayName.trim() || "Guest";
    setSubmitting(true);
    try {
      await getMeeting(code);
      await joinMeeting(code, name);
      onClose();
      router.push(`/meeting/${code}?name=${encodeURIComponent(name)}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Meeting not found or unavailable."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#131619]">Join Meeting</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#131619]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              Meeting ID or Personal Link Name
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. 923 846 2779 or http://localhost:3000/meeting/9238462779"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              Your Name
            </label>
            <input
              type="text"
              required
              placeholder="Enter your display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F7F8FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0B5CFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0047D1] disabled:opacity-60"
            >
              {submitting ? "Joining..." : "Join"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
