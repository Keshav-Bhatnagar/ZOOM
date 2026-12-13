"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ScheduleMeetingModal } from "@/components/ScheduleMeetingModal";
import { WorkspacePanel } from "@/components/WorkspacePanel";
import { getRecentMeetings, getUpcomingMeetings, prepareHostRoomPath } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

const monthYearLabel = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
});
const weekdayShortLabel = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
});
const timeShortLabel = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

const MINI_DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const ROW_HEIGHT = 56;

function formatHour(hour: number) {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function mondayOf(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getMiniMonthCells(monthCursor: Date) {
  const firstOfMonth = new Date(
    monthCursor.getFullYear(),
    monthCursor.getMonth(),
    1
  );
  const startOffset = firstOfMonth.getDay();
  const gridStart = addDays(firstOfMonth, -startOffset);
  return Array.from({ length: 42 }, (_, idx) => addDays(gridStart, idx));
}

function meetingStart(meeting: Meeting) {
  const timestamp = meeting.started_at ?? meeting.scheduled_at ?? meeting.created_at;
  return new Date(
    /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`
  );
}

type ViewMode = "workweek" | "week";
type StatusFilter = "all" | "upcoming" | "ended";

type CalendarState =
  | { status: "loading" | "error" }
  | { status: "ready"; meetings: Meeting[] };

export default function CalendarPage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [miniMonth, setMiniMonth] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("workweek");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [showPersonalCal, setShowPersonalCal] = useState(true);
  const [showBanner, setShowBanner] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState<string | undefined>();
  const [scheduleTime, setScheduleTime] = useState<string | undefined>();
  const [state, setState] = useState<CalendarState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = new Date();
      setSelectedDate(now);
      setMiniMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const hasSelectedDate = selectedDate !== null;

  useEffect(() => {
    if (scrollRef.current && hasSelectedDate) {
      const currentHour = new Date().getHours();
      const targetHour = Math.max(0, currentHour - 2);
      scrollRef.current.scrollTop = targetHour * ROW_HEIGHT;
    }
  }, [hasSelectedDate]);

  useEffect(() => {
    const onUpdated = () => setAttempt((prev) => prev + 1);
    window.addEventListener("zoom:meetings-updated", onUpdated);
    return () => window.removeEventListener("zoom:meetings-updated", onUpdated);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getUpcomingMeetings(controller.signal),
      getRecentMeetings(controller.signal),
    ])
      .then(([upcoming, recent]) => {
        if (!controller.signal.aborted) {
          setState({ status: "ready", meetings: [...upcoming, ...recent] });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [attempt]);

  const today = new Date();
  const activeDate = selectedDate ?? today;
  const activeMiniMonth =
    miniMonth ?? new Date(today.getFullYear(), today.getMonth(), 1);

  const weekStart = mondayOf(activeDate);
  const dayCount = viewMode === "workweek" ? 5 : 7;
  const days = Array.from({ length: dayCount }, (_, idx) =>
    addDays(weekStart, idx)
  );
  const miniCells = getMiniMonthCells(activeMiniMonth);

  const visibleMeetings =
    state.status === "ready" && showPersonalCal
      ? state.meetings.filter((meeting) => {
          if (filter === "upcoming") return meeting.status !== "ended";
          if (filter === "ended") return meeting.status === "ended";
          return true;
        })
      : [];

  function jumpToDate(nextDate: Date) {
    setSelectedDate(nextDate);
    setMiniMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
  }

  function shiftMonth(monthDelta: number) {
    setMiniMonth(
      new Date(
        activeMiniMonth.getFullYear(),
        activeMiniMonth.getMonth() + monthDelta,
        1
      )
    );
  }

  function openScheduleModal(day?: Date, hour?: number) {
    if (day !== undefined && hour !== undefined) {
      const y = day.getFullYear();
      const m = String(day.getMonth() + 1).padStart(2, "0");
      const d = String(day.getDate()).padStart(2, "0");
      setScheduleDate(`${y}-${m}-${d}`);
      setScheduleTime(`${String(hour).padStart(2, "0")}:00`);
    } else {
      setScheduleDate(undefined);
      setScheduleTime(undefined);
    }
    setScheduleOpen(true);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {showBanner && (
        <div className="mx-4 mt-3 mb-1 flex items-center gap-2.5 rounded-lg border border-[#a8ccf8] bg-[#f2f8ff] px-3.5 py-2 text-[13px] text-[#222325]">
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
            <button
              type="button"
              onClick={() => openScheduleModal()}
              className="text-[#0d6bde] hover:underline"
            >
              Connect now
            </button>{" "}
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

      <WorkspacePanel
        sidebarWidth="md:grid-cols-[15.5rem_minmax(0,1fr)]"
        sidebar={
          <div className="flex flex-1 flex-col gap-5">
            {/* Top Row: Schedule Link + Blue Circular "+" Button matching app.zoom.us/wc/calendar */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openScheduleModal()}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#0d6bde] hover:underline"
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="5" width="16" height="15" rx="2" />
                  <path d="M8 3v4m8-4v4M4 10h16" />
                </svg>
                Schedule meeting
              </button>

              <button
                type="button"
                aria-label="Schedule new meeting"
                onClick={() => openScheduleModal()}
                className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0d6bde] text-white transition-colors hover:bg-[#0b5ed7]"
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M10 4.5v11M4.5 10h11" strokeLinecap="round" />
                </svg>
              </button>
            </div>

          {/* Interactive Mini Month Calendar (Screenshot 3) */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-1 text-xs">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Previous year"
                  onClick={() => shiftMonth(-12)}
                  className="grid size-6 place-items-center rounded text-[#667080] hover:bg-[#F2F4F7] hover:text-[#131619]"
                >
                  «
                </button>
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                  className="grid size-6 place-items-center rounded text-[#667080] hover:bg-[#F2F4F7] hover:text-[#131619]"
                >
                  ‹
                </button>
              </div>

              <span className="font-semibold text-[#131619]">
                {monthYearLabel.format(activeMiniMonth)}
              </span>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                  className="grid size-6 place-items-center rounded text-[#667080] hover:bg-[#F2F4F7] hover:text-[#131619]"
                >
                  ›
                </button>
                <button
                  type="button"
                  aria-label="Next year"
                  onClick={() => shiftMonth(12)}
                  className="grid size-6 place-items-center rounded text-[#667080] hover:bg-[#F2F4F7] hover:text-[#131619]"
                >
                  »
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center text-[11px] font-medium text-[#667080]">
              {MINI_DAYS.map((d, i) => (
                <span key={i} className="py-1">
                  {d}
                </span>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-y-0.5 text-center text-xs tabular-nums">
              {miniCells.map((cell) => {
                const inMonth = cell.getMonth() === activeMiniMonth.getMonth();
                const isTodayCell = isSameDay(cell, today);
                const isSelectedCell = isSameDay(cell, activeDate);
                return (
                  <button
                    key={cell.toISOString()}
                    type="button"
                    onClick={() => jumpToDate(cell)}
                    className={`mx-auto grid size-7 place-items-center rounded-full transition-colors ${
                      isTodayCell
                        ? "border border-[#0B5CFF] bg-[#EAF2FF] font-semibold text-[#0B5CFF]"
                        : isSelectedCell
                          ? "bg-[#0B5CFF] font-semibold text-white"
                          : inMonth
                            ? "text-[#131619] hover:bg-[#F2F4F7]"
                            : "text-[#9AA3B2] hover:bg-[#F2F4F7]"
                    }`}
                  >
                    {cell.getDate()}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Calendar Filter Toggle (Screenshot 3 bottom-left) */}
          <div className="border-t border-[#F0F2F5] pt-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#131619]">
              <input
                type="checkbox"
                checked={showPersonalCal}
                onChange={(e) => setShowPersonalCal(e.target.checked)}
                className="size-4 rounded-full border-[#0B5CFF] accent-[#0B5CFF]"
              />
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#0B5CFF] text-[10px] font-semibold text-white">
                AJ
              </span>
              <span className="truncate">Alex Johnson</span>
            </label>
          </div>
        </div>
      }
    >
      {/* Main Calendar Top Bar (Screenshot 3) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBEEF2] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => jumpToDate(new Date())}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4DBE4] bg-white px-3 text-xs font-medium text-[#131619] transition-colors hover:bg-[#F5F6F8]"
          >
            <svg
              aria-hidden="true"
              className="size-3.5 text-[#525A66]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M8 3v4m8-4v4M4 10h16" />
            </svg>
            Today
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => jumpToDate(addDays(activeDate, -7))}
              className="grid size-8 place-items-center rounded-lg text-[#525A66] hover:bg-[#F2F4F7] hover:text-[#131619]"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next week"
              onClick={() => jumpToDate(addDays(activeDate, 7))}
              className="grid size-8 place-items-center rounded-lg text-[#525A66] hover:bg-[#F2F4F7] hover:text-[#131619]"
            >
              ›
            </button>
          </div>

          <h1 className="text-base font-semibold tracking-tight text-[#131619]">
            {monthYearLabel.format(weekStart)}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Refresh meetings"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((prev) => prev + 1);
            }}
            className="grid size-8 place-items-center rounded-lg text-[#525A66] transition-colors hover:bg-[#F2F4F7] hover:text-[#131619]"
          >
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
            </svg>
          </button>

          <select
            id="calendar-event-filter"
            name="eventFilter"
            aria-label="Filter calendar events"
            value={filter}
            onChange={(e) => setFilter(e.target.value as StatusFilter)}
            className="min-h-8 rounded-lg border border-transparent bg-transparent px-2 text-xs font-medium text-[#374151] hover:bg-[#F2F4F7] focus:border-[#0B5CFF] focus:outline-none"
          >
            <option value="all">All events</option>
            <option value="upcoming">Upcoming</option>
            <option value="ended">Past</option>
          </select>

          <select
            id="calendar-view-mode"
            name="viewMode"
            aria-label="Calendar view"
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as ViewMode)}
            className="min-h-8 rounded-lg border border-transparent bg-transparent px-2 text-xs font-medium text-[#131619] hover:bg-[#F2F4F7] focus:border-[#0B5CFF] focus:outline-none"
          >
            <option value="workweek">Work week</option>
            <option value="week">Full week</option>
          </select>
        </div>
      </div>

      {state.status === "error" && (
        <div className="flex items-center justify-between border-b border-[#EBEEF2] bg-[#FEF2F2] px-5 py-2.5 text-xs text-[#DC2626]">
          <span role="alert">Couldn’t load meetings.</span>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((prev) => prev + 1);
            }}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Day Column Header Row */}
      <div
        className="grid border-b border-[#EBEEF2] bg-white"
        style={{
          gridTemplateColumns: `3.75rem repeat(${dayCount}, minmax(0, 1fr))`,
        }}
      >
        <div className="border-r border-[#F0F2F5]" />
        {days.map((day) => {
          const isTodayCol = isSameDay(day, today);
          return (
            <div
              key={day.toISOString()}
              className="flex items-center justify-center gap-1.5 border-r border-[#F0F2F5] py-2.5 text-xs last:border-r-0"
            >
              <span
                className={
                  isTodayCol ? "font-semibold text-[#0B5CFF]" : "text-[#667080]"
                }
              >
                {weekdayShortLabel.format(day)}
              </span>
              <span
                className={`tabular-nums font-semibold ${
                  isTodayCol
                    ? "grid size-6 place-items-center rounded-full bg-[#0B5CFF] text-white"
                    : "text-[#131619]"
                }`}
              >
                {day.getDate()}
              </span>
            </div>
          );
        })}
      </div>

      {/* Scrollable Hourly Time Grid (Screenshot 3) */}
      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto"
      >
        <div
          className="relative grid"
          style={{
            gridTemplateColumns: `3.75rem repeat(${dayCount}, minmax(0, 1fr))`,
            height: `${HOURS.length * ROW_HEIGHT}px`,
          }}
        >
          {/* Hour Labels Column */}
          <div className="relative border-r border-[#F0F2F5] bg-white">
            {HOURS.map((hour) => (
              <div
                key={hour}
                style={{ height: `${ROW_HEIGHT}px` }}
                className="relative pr-2 text-right"
              >
                <span className="relative -top-2 text-[10px] font-medium tabular-nums text-[#7B8694]">
                  {hour > 0 ? formatHour(hour) : ""}
                </span>
              </div>
            ))}
          </div>

          {/* Day Columns with Positioned Meeting Blocks */}
          {days.map((day) => {
            const dayEvents = visibleMeetings
              .map((meeting) => ({ meeting, start: meetingStart(meeting) }))
              .filter(({ start }) => isSameDay(start, day));

            return (
              <div
                key={day.toISOString()}
                className="relative border-r border-[#F0F2F5] last:border-r-0"
              >
                {HOURS.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    aria-label={`Schedule at ${formatHour(hour)}`}
                    onClick={() => openScheduleModal(day, hour)}
                    style={{ height: `${ROW_HEIGHT}px` }}
                    className="block w-full border-b border-[#F3F5F8] text-left transition-colors hover:bg-[#f2f8ff]/60"
                  />
                ))}

                {dayEvents.map(({ meeting, start }) => {
                  const startMinutes = start.getHours() * 60 + start.getMinutes();
                  const topPx = (startMinutes / 60) * ROW_HEIGHT;
                  const heightPx = Math.max(
                    36,
                    (meeting.duration_minutes / 60) * ROW_HEIGHT
                  );
                  const isEnded = meeting.status === "ended";

                  return (
                    <div
                      key={meeting.id}
                      style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                      className={`absolute inset-x-1 z-10 overflow-hidden rounded-lg border px-2 py-1 text-[11px] leading-tight transition-colors ${
                        isEnded
                          ? "border-[#E5E8EC] bg-[#F5F6F8] text-[#525A66]"
                          : "border-[#BFDBFE] bg-[#EAF2FF] text-[#131619] hover:bg-[#DCEAFF]"
                      }`}
                    >
                      {isEnded ? (
                        <p className="truncate font-semibold">{meeting.title}</p>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const path = await prepareHostRoomPath(meeting.meeting_code);
                              router.push(path);
                            } catch {
                              router.push(`/meeting/${meeting.meeting_code}`);
                            }
                          }}
                          className="block w-full truncate text-left font-semibold text-[#0B5CFF] hover:underline"
                        >
                          {meeting.title}
                        </button>
                      )}
                      <p className="mt-0.5 truncate text-[10px] tabular-nums opacity-80">
                        {timeShortLabel.format(start)} · {meeting.duration_minutes}m
                      </p>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      </WorkspacePanel>

      <ScheduleMeetingModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        initialDate={scheduleDate}
        initialStartTime={scheduleTime}
      />
    </div>
  );
}
