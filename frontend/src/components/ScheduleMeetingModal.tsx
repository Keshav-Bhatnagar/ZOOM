"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { formatMeetingCode, scheduleMeeting } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

const DEFAULT_HOST_NAME = "Alex Johnson";
const PERSONAL_MEETING_ID = "923 846 2779";

const TIMEZONES = [
  "(GMT+5:30) India",
  "(GMT-8:00) Pacific Time (US & Canada)",
  "(GMT-5:00) Eastern Time (US & Canada)",
  "(GMT+0:00) UTC / London",
  "(GMT+1:00) Central European Time",
  "(GMT+8:00) Singapore / Beijing",
  "(GMT+9:00) Tokyo",
];

function buildTimeSlots(): { value: string; label: string }[] {
  const slots: { value: string; label: string }[] = [];
  for (let h = 0; h < 24; h += 1) {
    for (const m of [0, 15, 30, 45]) {
      const value = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      const period = h >= 12 ? "PM" : "AM";
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      const label = `${hour12}:${String(m).padStart(2, "0")} ${period}`;
      slots.push({ value, label });
    }
  }
  return slots;
}

const TIME_SLOTS = buildTimeSlots();

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getNextRoundedSlot(now: Date): {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
} {
  const rounded = new Date(now);
  const mins = rounded.getMinutes();
  const nextQuarter = Math.ceil((mins + 1) / 15) * 15;
  rounded.setMinutes(nextQuarter, 0, 0);

  const end = new Date(rounded.getTime() + 30 * 60 * 1000);
  return {
    startDate: toDateInputValue(rounded),
    startTime: `${String(rounded.getHours()).padStart(2, "0")}:${String(
      rounded.getMinutes()
    ).padStart(2, "0")}`,
    endDate: toDateInputValue(end),
    endTime: `${String(end.getHours()).padStart(2, "0")}:${String(
      end.getMinutes()
    ).padStart(2, "0")}`,
  };
}

function detectLocalTimezoneLabel(): string {
  const offsetMin = -new Date().getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  const hh = Math.floor(abs / 60);
  const mm = abs % 60;
  const gmt = `GMT${sign}${hh}:${String(mm).padStart(2, "0")}`;
  const matched = TIMEZONES.find((tz) => tz.includes(gmt));
  if (matched) return matched;
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
    return `(${gmt}) ${zone.split("/").pop()?.replace(/_/g, " ") || "Local"}`;
  } catch {
    return `(${gmt}) Local Time`;
  }
}

function makePasscode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function ZoomSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border transition-colors ${
        checked
          ? "border-[#0d6bde] bg-[#0d6bde]"
          : "border-[#9ca3af] bg-white"
      }`}
    >
      <span
        className={`inline-block size-3 rounded-full transition-transform ${
          checked
            ? "translate-x-[15px] bg-white"
            : "translate-x-[2px] bg-[#6b7280]"
        }`}
      />
    </button>
  );
}

export function ScheduleMeetingForm({
  onClose,
  onScheduled,
  showWindowControls = true,
  defaultExpanded = false,
  onExpandedChange,
  initialDate,
  initialStartTime,
}: {
  onClose?: () => void;
  onScheduled?: (meeting: Meeting) => void;
  showWindowControls?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  initialDate?: string;
  initialStartTime?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showBanner, setShowBanner] = useState(true);
  const [title, setTitle] = useState(`${DEFAULT_HOST_NAME}'s Zoom Meeting`);
  const [startDate, setStartDate] = useState(initialDate ?? "");
  const [startTime, setStartTime] = useState(initialStartTime ?? "09:00");
  const [endDate, setEndDate] = useState(initialDate ?? "");
  const [endTime, setEndTime] = useState("09:30");
  const [timezone, setTimezone] = useState(TIMEZONES[0]);
  const [repeat, setRepeat] = useState("Never");
  const [invitees, setInvitees] = useState("");
  const [moreOptions, setMoreOptions] = useState(defaultExpanded);

  // Full Zoom Schedule Options state
  const [meetingIdMode, setMeetingIdMode] = useState<"auto" | "pmi">("auto");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [usePasscode, setUsePasscode] = useState(true);
  const [passcode, setPasscode] = useState("Ijx8tY");
  const [waitingRoom, setWaitingRoom] = useState(true);
  const [encryptionMode, setEncryptionMode] = useState<"enhanced" | "e2e">("enhanced");
  const [autoSummary, setAutoSummary] = useState(false);
  const [workflowAttached, setWorkflowAttached] = useState(false);
  const [allowTranscriptNotes, setAllowTranscriptNotes] = useState(true);
  const [persistentChat, setPersistentChat] = useState(true);
  const [hostVideoOn, setHostVideoOn] = useState(false);
  const [participantVideoOn, setParticipantVideoOn] = useState(false);
  const [audioOption] = useState<"computer">("computer");
  const [calendarOption] = useState<"other">("other");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [joinAnytime, setJoinAnytime] = useState(false);
  const [qaEnabled, setQaEnabled] = useState(false);
  const [muteUponEntry, setMuteUponEntry] = useState(false);
  const [autoRecordLocal, setAutoRecordLocal] = useState(false);
  const [regionFilter, setRegionFilter] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Meeting | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimezone(detectLocalTimezoneLabel());
      setPasscode(makePasscode());
      if (initialDate && initialStartTime) {
        const [hh, mm] = initialStartTime.split(":").map(Number);
        const startObj = new Date(`${initialDate}T00:00:00`);
        startObj.setHours(hh || 9, mm || 0, 0, 0);
        const endObj = new Date(startObj.getTime() + 30 * 60 * 1000);
        setStartDate(toDateInputValue(startObj));
        setStartTime(initialStartTime);
        setEndDate(toDateInputValue(endObj));
        setEndTime(
          `${String(endObj.getHours()).padStart(2, "0")}:${String(
            endObj.getMinutes()
          ).padStart(2, "0")}`
        );
      } else {
        const slot = getNextRoundedSlot(new Date());
        setStartDate(slot.startDate);
        setStartTime(slot.startTime);
        setEndDate(slot.endDate);
        setEndTime(slot.endTime);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialDate, initialStartTime]);

  const setExpanded = (next: boolean) => {
    setMoreOptions(next);
    onExpandedChange?.(next);
  };

  const timezoneOptions = TIMEZONES.includes(timezone)
    ? TIMEZONES
    : [timezone, ...TIMEZONES];

  const handleStartTimeChange = (nextStartTime: string) => {
    setStartTime(nextStartTime);
    if (!startDate) return;
    const startObj = new Date(`${startDate}T${nextStartTime}:00`);
    if (Number.isNaN(startObj.getTime())) return;
    const endObj = new Date(startObj.getTime() + 30 * 60 * 1000);
    setEndDate(toDateInputValue(endObj));
    setEndTime(
      `${String(endObj.getHours()).padStart(2, "0")}:${String(
        endObj.getMinutes()
      ).padStart(2, "0")}`
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Meeting topic is required.");
      return;
    }
    if (!startDate || !startTime || !endDate || !endTime) {
      setError("Please select start and end date and time.");
      return;
    }

    const startObj = new Date(`${startDate}T${startTime}:00`);
    const endObj = new Date(`${endDate}T${endTime}:00`);
    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime())) {
      setError("Please enter valid dates and times.");
      return;
    }
    if (startObj <= new Date()) {
      setError("Please choose a start time in the future.");
      return;
    }

    const diffMinutes = Math.round((endObj.getTime() - startObj.getTime()) / 60_000);
    if (diffMinutes < 15) {
      setError("End time must be at least 15 minutes after start time.");
      return;
    }

    const metaParts: string[] = [];
    if (meetingIdMode === "pmi") metaParts.push(`PMI ${PERSONAL_MEETING_ID}`);
    if (repeat !== "Never") metaParts.push(`Repeat: ${repeat}`);
    if (invitees.trim()) metaParts.push(`Invitees: ${invitees.trim()}`);
    if (usePasscode && passcode.trim()) metaParts.push(`Passcode: ${passcode.trim()}`);
    if (!waitingRoom) metaParts.push("Waiting Room: Off");
    if (encryptionMode === "e2e") metaParts.push("End-to-end encryption");
    if (autoSummary) metaParts.push("AI Summary: On");
    if (muteUponEntry) metaParts.push("Mute upon entry");
    if (autoRecordLocal) metaParts.push("Auto record locally");

    setSubmitting(true);
    try {
      const meeting = await scheduleMeeting({
        title: trimmedTitle,
        description: metaParts.length > 0 ? metaParts.join(" · ") : undefined,
        scheduled_at: startObj.toISOString(),
        duration_minutes: diffMinutes,
      });
      setCreated(meeting);
      window.dispatchEvent(new CustomEvent("zoom:meetings-updated"));
      onScheduled?.(meeting);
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
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (created) {
    const inviteLink =
      created.invite_link ||
      `${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/meeting/${created.meeting_code}`;

    return (
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#eaf7ef] text-base font-bold text-[#15803d]">
              ✓
            </span>
            <div>
              <h2 className="text-base font-bold text-[#222325]">
                Meeting Scheduled
              </h2>
              <p className="text-xs text-[#555b62]">{created.title}</p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close schedule dialog"
              className="grid size-7 place-items-center rounded-md text-[#555b62] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
            >
              <svg aria-hidden="true" className="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="m6 6 8 8M14 6l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        <div className="space-y-2.5 rounded-xl bg-[#f1f4f6] p-3.5 text-[13px]">
          <div className="flex items-center justify-between">
            <span className="text-[#555b62]">Meeting ID</span>
            <span className="font-mono font-semibold text-[#222325]">
              {meetingIdMode === "pmi"
                ? PERSONAL_MEETING_ID
                : formatMeetingCode(created.meeting_code)}
            </span>
          </div>
          {usePasscode && passcode && (
            <div className="flex items-center justify-between">
              <span className="text-[#555b62]">Passcode</span>
              <span className="font-mono font-medium text-[#222325]">
                {passcode}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[#555b62]">Duration</span>
            <span className="font-medium text-[#222325]">
              {created.duration_minutes} min
            </span>
          </div>
          <div className="pt-1">
            <span className="mb-1 block text-xs text-[#555b62]">Invite Link</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                aria-label="Meeting invite link"
                value={inviteLink}
                className="w-full rounded-lg border border-[#d1d5db] bg-white px-2.5 py-1.5 font-mono text-xs text-[#222325]"
              />
              <button
                type="button"
                onClick={handleCopyInvite}
                className="shrink-0 rounded-lg bg-[#0d6bde] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0b5ed7]"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <Link
            href={`/meeting/${created.meeting_code}?name=${encodeURIComponent(DEFAULT_HOST_NAME)}`}
            onClick={onClose}
            className="inline-flex h-8 items-center rounded-lg bg-[#f1f4f6] px-3.5 text-[13px] font-medium text-[#0d6bde] hover:bg-[#e5eaef]"
          >
            Start Now
          </Link>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center rounded-lg bg-[#0d6bde] px-4 text-[13px] font-semibold text-white hover:bg-[#0b5ed7]"
            >
              Done
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex h-8 items-center rounded-lg bg-[#0d6bde] px-4 text-[13px] font-semibold text-white hover:bg-[#0b5ed7]"
            >
              Back to Home
            </Link>
          )}
        </div>
      </div>
    );
  }

  const dateTimeRow = (
    <>
      <div className="flex flex-wrap items-center gap-1.5 text-[13px] sm:flex-nowrap">
        <input
          id="schedule-start-date"
          name="startDate"
          type="date"
          aria-label="Start date"
          required
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            if (!endDate || endDate < e.target.value) {
              setEndDate(e.target.value);
            }
          }}
          className="h-8 min-w-0 flex-1 rounded-lg border border-[#d1d5db] bg-white px-2 text-[12px] tabular-nums text-[#222325] focus:border-[#0d6bde] focus:outline-none"
        />

        <select
          id="schedule-start-time"
          name="startTime"
          aria-label="Start time"
          value={startTime}
          onChange={(e) => handleStartTimeChange(e.target.value)}
          className="h-8 shrink-0 rounded-lg border border-[#d1d5db] bg-white px-1.5 text-[12px] tabular-nums text-[#222325] focus:border-[#0d6bde] focus:outline-none"
        >
          {TIME_SLOTS.map((slot) => (
            <option key={slot.value} value={slot.value}>
              {slot.label}
            </option>
          ))}
        </select>

        <span aria-hidden="true" className="shrink-0 text-xs text-[#6e7680]">
          →
        </span>

        <select
          id="schedule-end-time"
          name="endTime"
          aria-label="End time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          className="h-8 shrink-0 rounded-lg border border-[#d1d5db] bg-white px-1.5 text-[12px] tabular-nums text-[#222325] focus:border-[#0d6bde] focus:outline-none"
        >
          {TIME_SLOTS.map((slot) => (
            <option key={slot.value} value={slot.value}>
              {slot.label}
            </option>
          ))}
        </select>

        <input
          id="schedule-end-date"
          name="endDate"
          type="date"
          aria-label="End date"
          required
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-8 min-w-0 flex-1 rounded-lg border border-[#d1d5db] bg-white px-2 text-[12px] tabular-nums text-[#222325] focus:border-[#0d6bde] focus:outline-none"
        />
      </div>

      {/* Timezone selector row */}
      <div className="mt-2 flex items-center">
        <select
          id="schedule-timezone"
          name="timezone"
          aria-label="Time zone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full max-w-[260px] rounded-md bg-transparent py-1 text-[12.5px] text-[#555b62] hover:text-[#222325] focus:outline-none"
        >
          {timezoneOptions.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      {/* Repeat row */}
      <div className="mt-3 flex items-center gap-3">
        <label
          htmlFor="schedule-repeat"
          className="text-[13px] font-normal text-[#555b62]"
        >
          Repeat
        </label>
        <select
          id="schedule-repeat"
          name="repeat"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          className="h-8 rounded-lg border border-[#d1d5db] bg-white px-2.5 text-[13px] text-[#222325] focus:border-[#0d6bde] focus:outline-none"
        >
          <option value="Never">Never</option>
          <option value="Daily">Daily</option>
          <option value="Weekly">Weekly</option>
          <option value="Monthly">Monthly</option>
        </select>
      </div>
    </>
  );

  const inviteesField = (
    <div>
      <label
        htmlFor="schedule-invitees"
        className="mb-1.5 block text-[13px] font-bold text-[#222325]"
      >
        Invitees
      </label>
      <input
        id="schedule-invitees"
        name="invitees"
        type="text"
        placeholder="Add invitees"
        value={invitees}
        onChange={(e) => setInvitees(e.target.value)}
        className="h-9 w-full rounded-lg border border-[#d1d5db] bg-white px-3 text-[13px] text-[#222325] placeholder:text-[#8a94a6] focus:border-[#0d6bde] focus:outline-none"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="p-5">
      {showWindowControls && !moreOptions && (
        <div className="mb-3 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand full schedule options"
            className="grid size-7 place-items-center rounded-md text-[#555b62] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
          >
            <svg
              aria-hidden="true"
              className="size-3.5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3h5v5M17 3l-5.5 5.5M8 17H3v-5M3 17l5.5-5.5" />
            </svg>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close schedule dialog"
              className="grid size-7 place-items-center rounded-md text-[#555b62] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
            >
              <svg
                aria-hidden="true"
                className="size-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path d="m6 6 8 8M14 6l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Light-blue dismissible notice banner */}
      {showBanner && (
        <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-[#a8ccf8] bg-[#f2f8ff] px-3 py-2 text-[12.5px] leading-[17px] text-[#222325]">
          <svg
            aria-hidden="true"
            className="size-4 shrink-0 text-[#0d6bde]"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <circle cx="10" cy="10" r="7.5" />
            <path d="M10 9v4.5M10 6.25h.01" strokeLinecap="round" />
          </svg>
          <p className="min-w-0 flex-1">
            You haven&apos;t connected your calendar yet.{" "}
            <Link
              href="/calendar"
              onClick={onClose}
              className="text-[#0d6bde] hover:underline"
            >
              Connect now
            </Link>{" "}
            to manage all your meetings and events in one place.
          </p>
          <button
            type="button"
            aria-label="Dismiss calendar notice"
            onClick={() => setShowBanner(false)}
            className="grid size-5 shrink-0 place-items-center rounded text-[#555b62] hover:bg-[#e1eefe] hover:text-[#222325]"
          >
            <svg aria-hidden="true" className="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="m6 6 8 8M14 6l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {/* Full-width grey meeting title pill */}
      <div className="rounded-xl bg-[#f1f4f6] px-3.5 py-2.5">
        <label htmlFor="schedule-meeting-title" className="sr-only">
          Meeting title
        </label>
        <input
          id="schedule-meeting-title"
          name="title"
          type="text"
          required
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add title"
          className="w-full bg-transparent text-[15px] font-bold text-[#222325] placeholder:font-medium placeholder:text-[#8a94a6] focus:outline-none"
        />
      </div>

      {!moreOptions ? (
        <>
          <div className="mt-4">{dateTimeRow}</div>
          <div className="mt-4">{inviteesField}</div>
        </>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_224px]">
          {/* Left Scrollable Complete Zoom Scheduler Options */}
          <div className="max-h-[54dvh] space-y-5 overflow-y-auto pr-2 md:border-r md:border-[#e5e8ec] md:pr-4">
            <div>{dateTimeRow}</div>

            {/* Meeting ID */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Meeting ID
              </div>
              <div className="grid grid-cols-1 gap-2 text-[12.5px] text-[#222325] sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="meetingIdMode"
                    checked={meetingIdMode === "auto"}
                    onChange={() => setMeetingIdMode("auto")}
                    className="size-3.5 accent-[#0d6bde]"
                  />
                  <span>Generate Automatically</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="meetingIdMode"
                    checked={meetingIdMode === "pmi"}
                    onChange={() => setMeetingIdMode("pmi")}
                    className="size-3.5 accent-[#0d6bde]"
                  />
                  <span>Personal Meeting ID {PERSONAL_MEETING_ID}</span>
                </label>
              </div>
            </div>

            {/* Attachments */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-[#222325]">
                <span>Attachments</span>
                <span
                  aria-label="Attach files to invite"
                  className="grid size-3.5 place-items-center rounded-full border border-[#98a0a9] text-[9px] font-normal text-[#555b62]"
                >
                  i
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).map((f) => f.name);
                  if (files.length > 0) {
                    setAttachments((prev) => [...prev, ...files]);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[#d1d5db] bg-white px-2.5 text-[12px] font-medium text-[#222325] hover:bg-[#f8fafc]"
              >
                <span>+</span>
                <span>Add attachments</span>
              </button>
              {attachments.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {attachments.map((name, idx) => (
                    <span
                      key={`${name}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md bg-[#f1f4f6] px-2 py-0.5 text-[11px] text-[#222325]"
                    >
                      {name}
                      <button
                        type="button"
                        aria-label={`Remove ${name}`}
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-[#555b62] hover:text-[#222325]"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Meeting Security */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2.5 text-[13px] font-bold text-[#222325]">
                Meeting Security
              </div>
              <div className="space-y-3 text-[12.5px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="flex cursor-pointer items-center gap-2 font-medium text-[#222325]">
                      <input
                        type="checkbox"
                        checked={usePasscode}
                        onChange={(e) => setUsePasscode(e.target.checked)}
                        className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                      />
                      <span>Passcode</span>
                    </label>
                    <input
                      id="schedule-passcode"
                      name="passcode"
                      type="text"
                      aria-label="Meeting passcode"
                      disabled={!usePasscode}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className="h-7 w-24 rounded-lg border border-[#d1d5db] bg-white px-2 text-xs text-[#222325] focus:border-[#0d6bde] focus:outline-none disabled:opacity-50"
                    />
                  </div>
                  <p className="mt-1 pl-5 text-[11px] text-[#6e7680]">
                    Only users who have the invite link or passcode can join the meeting
                  </p>
                </div>

                <div>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#222325]">
                    <input
                      type="checkbox"
                      checked={waitingRoom}
                      onChange={(e) => setWaitingRoom(e.target.checked)}
                      className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                    />
                    <span>Waiting Room</span>
                  </label>
                  <p className="mt-1 pl-5 text-[11px] text-[#6e7680]">
                    Only users admitted by the host can join the meeting
                  </p>
                </div>
              </div>
            </div>

            {/* Encryption */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Encryption
              </div>
              <div className="grid grid-cols-1 gap-2 text-[12.5px] text-[#222325] sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="encryption"
                    checked={encryptionMode === "enhanced"}
                    onChange={() => setEncryptionMode("enhanced")}
                    className="size-3.5 accent-[#0d6bde]"
                  />
                  <svg aria-hidden="true" className="size-3.5 shrink-0 text-[#15803d]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2 4 5v6.1c0 5 3.4 9.7 8 10.9 4.6-1.2 8-5.9 8-10.9V5l-8-3Zm-1 13.5-3-3 1.2-1.2 1.8 1.8 3.8-3.8 1.2 1.2-5 5Z" />
                  </svg>
                  <span>Enhanced encryption</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="encryption"
                    checked={encryptionMode === "e2e"}
                    onChange={() => setEncryptionMode("e2e")}
                    className="size-3.5 accent-[#0d6bde]"
                  />
                  <svg aria-hidden="true" className="size-3.5 shrink-0 text-[#15803d]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2 4 5v6.1c0 5 3.4 9.7 8 10.9 4.6-1.2 8-5.9 8-10.9V5l-8-3Z" />
                  </svg>
                  <span>End-to-end encryption</span>
                </label>
              </div>
            </div>

            {/* Zoom AI */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Zoom AI
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[#222325]">
                <input
                  type="checkbox"
                  checked={autoSummary}
                  onChange={(e) => setAutoSummary(e.target.checked)}
                  className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                />
                <span>Automatically start meeting summary</span>
              </label>
            </div>

            {/* Workflows */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-1.5 text-[13px] font-bold text-[#222325]">
                Workflows
              </div>
              <button
                type="button"
                onClick={() => setWorkflowAttached((prev) => !prev)}
                className="text-[12.5px] font-medium text-[#0d6bde] hover:underline"
              >
                {workflowAttached
                  ? "✓ Post-meeting summary workflow attached"
                  : "Attach workflow to this meeting"}
              </button>
            </div>

            {/* My Notes */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                My Notes
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[#222325]">
                <input
                  type="checkbox"
                  checked={allowTranscriptNotes}
                  onChange={(e) => setAllowTranscriptNotes(e.target.checked)}
                  className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                />
                <span>Allow everyone to use the meeting transcript with My Notes</span>
              </label>
            </div>

            {/* Meeting chat */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Meeting chat
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[#222325]">
                <input
                  type="checkbox"
                  checked={persistentChat}
                  onChange={(e) => setPersistentChat(e.target.checked)}
                  className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                />
                <span>Allow users to access meeting chats before and after the meeting</span>
              </label>
            </div>

            {/* Video */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Video
              </div>
              <div className="grid grid-cols-2 gap-3 text-[12.5px] text-[#222325]">
                <div className="flex items-center gap-2">
                  <span>Host: {hostVideoOn ? "On" : "Off"}</span>
                  <ZoomSwitch
                    checked={hostVideoOn}
                    onChange={setHostVideoOn}
                    label="Host video"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span>Participant: {participantVideoOn ? "On" : "Off"}</span>
                  <ZoomSwitch
                    checked={participantVideoOn}
                    onChange={setParticipantVideoOn}
                    label="Participant video"
                  />
                </div>
              </div>
            </div>

            {/* Audio */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Audio
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[#222325]">
                <input
                  type="radio"
                  name="audioOption"
                  checked={audioOption === "computer"}
                  readOnly
                  className="size-3.5 accent-[#0d6bde]"
                />
                <span>Computer Audio</span>
              </label>
            </div>

            {/* Calendar */}
            <div className="border-t border-[#f0f2f5] pt-4">
              <div className="mb-2 text-[13px] font-bold text-[#222325]">
                Calendar
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[#222325]">
                <input
                  type="radio"
                  name="calendarOption"
                  checked={calendarOption === "other"}
                  readOnly
                  className="size-3.5 accent-[#0d6bde]"
                />
                <span>Other Calendars</span>
              </label>
            </div>

            {/* Advanced Collapsible */}
            <div className="border-t border-[#f0f2f5] pt-4 pb-1">
              <button
                type="button"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((prev) => !prev)}
                className="flex items-center gap-1.5 text-[13px] font-bold text-[#222325]"
              >
                <svg
                  aria-hidden="true"
                  className={`size-3.5 text-[#555b62] transition-transform ${
                    advancedOpen ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                >
                  <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Advanced</span>
              </button>

              {advancedOpen && (
                <div className="mt-2.5 space-y-2 pl-4 text-[12.5px] text-[#222325]">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={joinAnytime}
                      onChange={(e) => setJoinAnytime(e.target.checked)}
                      className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                    />
                    <span>Allow participants to join anytime</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={qaEnabled}
                      onChange={(e) => setQaEnabled(e.target.checked)}
                      className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                    />
                    <span>Q&amp;A</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={muteUponEntry}
                      onChange={(e) => setMuteUponEntry(e.target.checked)}
                      className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                    />
                    <span>Mute participants upon entry</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={autoRecordLocal}
                      onChange={(e) => setAutoRecordLocal(e.target.checked)}
                      className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                    />
                    <span>Automatically record meeting on the local computer</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={regionFilter}
                      onChange={(e) => setRegionFilter(e.target.checked)}
                      className="size-3.5 rounded border-[#d1d5db] accent-[#0d6bde]"
                    />
                    <span>Approve or block entry for users from specific countries/regions</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Invitees */}
          <div className="pt-0.5">{inviteesField}</div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      {/* Footer: Compact -> More Options + Save; Expanded -> Cancel + Save */}
      <div className="mt-5 flex items-center justify-end gap-3 border-t border-transparent pt-1">
        {moreOptions ? (
          <button
            type="button"
            onClick={() => {
              if (onClose) {
                onClose();
              } else {
                setExpanded(false);
              }
            }}
            className="inline-flex h-8 items-center rounded-lg bg-[#f1f4f6] px-4 text-[13px] font-medium text-[#222325] transition-colors hover:bg-[#e5eaef]"
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-[13px] font-medium text-[#0d6bde] hover:underline"
          >
            More Options
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-8 items-center rounded-lg bg-[#0d6bde] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#0b5ed7] disabled:opacity-60"
        >
          {submitting ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

export function ScheduleMeetingModal({
  open,
  onClose,
  onScheduled,
  initialDate,
  initialStartTime,
}: {
  open: boolean;
  onClose: () => void;
  onScheduled?: (meeting: Meeting) => void;
  initialDate?: string;
  initialStartTime?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!open) return;
    const resetTimer = window.setTimeout(() => setExpanded(false), 0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(resetTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Schedule Meeting"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      onClick={onClose}
    >
      <div
        className={`w-full overflow-hidden rounded-2xl border border-[#e5e8ec] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.18)] transition-[max-width] duration-150 ${
          expanded ? "max-w-[780px]" : "max-w-[504px]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <ScheduleMeetingForm
          onClose={onClose}
          onScheduled={onScheduled}
          onExpandedChange={setExpanded}
          initialDate={initialDate}
          initialStartTime={initialStartTime}
        />
      </div>
    </div>
  );
}
