"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { formatMeetingCode, scheduleMeeting } from "@/lib/api";
import { Meeting } from "@/types/meeting";

export default function SchedulePage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Meeting | null>(null);
  const [copied, setCopied] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Meeting topic is required.");
      return;
    }
    if (!date || !time) {
      setError("Please select both a date and time.");
      return;
    }

    const scheduledDate = new Date(`${date}T${time}`);
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      setError("Please choose a date and time in the future.");
      return;
    }

    const totalMinutes = hours * 60 + minutes;
    if (totalMinutes < 5) {
      setError("Duration must be at least 15 minutes.");
      return;
    }

    setSubmitting(true);
    try {
      const meeting = await scheduleMeeting({
        title: title.trim(),
        description: description.trim() || undefined,
        scheduled_at: scheduledDate.toISOString(),
        duration_minutes: totalMinutes,
      });
      setCreated(meeting);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule meeting");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!created) return;
    const link =
      created.invite_link ||
      `${window.location.origin}/meeting/${created.meeting_code}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (created) {
    const inviteLink =
      created.invite_link ||
      `http://localhost:3000/meeting/${created.meeting_code}`;

    return (
      <div className="mx-auto max-w-xl space-y-6">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-lg text-emerald-700">
              ✓
            </span>
            <div>
              <h1 className="text-xl font-bold text-[#131619]">
                Meeting Scheduled
              </h1>
              <p className="text-sm text-[#6B7280]">{created.title}</p>
            </div>
          </div>

          <div className="space-y-3 rounded-xl bg-[#F7F9FC] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Meeting ID</span>
              <span className="font-mono font-semibold text-[#131619]">
                {formatMeetingCode(created.meeting_code)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Duration</span>
              <span className="font-medium text-[#131619]">
                {created.duration_minutes} min
              </span>
            </div>
            <div className="pt-1">
              <span className="mb-1 block text-[#6B7280]">Invite Link</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteLink}
                  className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 font-mono text-xs text-[#131619]"
                />
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="shrink-0 rounded-lg bg-[#0B5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setCreated(null);
                setTitle("");
                setDescription("");
              }}
              className="rounded-lg border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F7F8FA]"
            >
              Schedule Another
            </button>
            <Link
              href="/"
              className="rounded-lg bg-[#0B5CFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0047D1]"
            >
              View Upcoming Meetings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#131619]">Schedule Meeting</h1>
        <Link href="/" className="text-sm text-[#0B5CFF] hover:underline">
          ← Back to Home
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs"
      >
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#374151]">
            Topic
          </label>
          <input
            type="text"
            required
            placeholder="Weekly Team Sync"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#374151]">
            Description (optional)
          </label>
          <textarea
            rows={3}
            placeholder="Agenda or notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              Date
            </label>
            <input
              type="date"
              required
              min={todayStr}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              Time
            </label>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#374151]">
            Duration
          </label>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                <option key={h} value={h}>
                  {h} {h === 1 ? "hr" : "hrs"}
                </option>
              ))}
            </select>
            <select
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
            >
              {[0, 15, 30, 45].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/"
            className="rounded-lg border border-[#D1D5DB] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F7F8FA]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#0B5CFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0047D1] disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
