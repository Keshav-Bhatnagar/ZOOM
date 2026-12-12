"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspacePanel, workspaceButton, workspaceInput } from "@/components/WorkspacePanel";
import { getRecentMeetings, getUpcomingMeetings } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric" });
const weekLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
const timeLabel = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function mondayOf(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

function dateInputValue(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function meetingStart(meeting: Meeting) {
  const timestamp = meeting.started_at ?? meeting.scheduled_at ?? meeting.created_at;
  return new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`);
}

type CalendarState =
  | { status: "loading" | "error" }
  | { status: "ready"; meetings: Meeting[] };

export default function CalendarPage() {
  const [date, setDate] = useState<Date | null>(null);
  const [state, setState] = useState<CalendarState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDate(new Date()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getUpcomingMeetings(controller.signal), getRecentMeetings(controller.signal)])
      .then(([upcoming, recent]) => {
        if (!controller.signal.aborted) setState({ status: "ready", meetings: [...upcoming, ...recent] });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [attempt]);

  const weekStart = date && mondayOf(date);
  const days = weekStart ? Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)) : [];
  const meetings = state.status === "ready" ? state.meetings : [];

  return (
    <WorkspacePanel title="Calendar" sidebar={
      <div className="space-y-4">
        <label className="block space-y-1 text-sm font-medium">
          <span>Jump to date</span>
          <input type="date" value={date ? dateInputValue(date) : ""} onChange={(event) => {
            if (event.target.value) setDate(new Date(`${event.target.value}T12:00:00`));
          }} className={workspaceInput} />
        </label>
        <Link href="/schedule" className={`${workspaceButton} inline-block`}>Schedule meeting</Link>
      </div>
    }>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-lg font-semibold">
          {weekStart ? weekLabel.formatRange(weekStart, addDays(weekStart, 6)) : "Weekly calendar"}
        </h2>
        <div className="flex gap-1 rounded-lg border border-indigo-100 p-1 text-sm">
          <button type="button" aria-label="Previous week" disabled={!date} onClick={() => date && setDate(addDays(date, -7))} className="rounded px-2 hover:bg-indigo-50">‹</button>
          <button type="button" onClick={() => setDate(new Date())} className="rounded px-2 py-1 hover:bg-indigo-50">Today</button>
          <button type="button" aria-label="Next week" disabled={!date} onClick={() => date && setDate(addDays(date, 7))} className="rounded px-2 hover:bg-indigo-50">›</button>
        </div>
      </div>
      {state.status === "loading" && <p role="status" className="mb-3 text-sm text-slate-600">Loading meetings…</p>}
      {state.status === "error" && (
        <div className="mb-3 flex items-center gap-3 text-sm">
          <p role="alert">Couldn’t load meetings.</p>
          <button type="button" onClick={() => {
            setState({ status: "loading" });
            setAttempt((previous) => previous + 1);
          }} className="font-semibold text-indigo-700 hover:underline">Try again</button>
        </div>
      )}
      <div className="grid overflow-hidden rounded-xl border border-indigo-100 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((day) => {
          const dayMeetings = meetings
            .map((meeting) => ({ meeting, start: meetingStart(meeting) }))
            .filter(({ start }) => start >= day && start < addDays(day, 1))
            .sort((first, second) => first.start.getTime() - second.start.getTime());
          const isToday = day.toDateString() === new Date().toDateString();
          return (
            <section key={dateInputValue(day)} className="min-h-24 min-w-0 border-b border-indigo-100 p-2 last:border-b-0 sm:border-r lg:min-h-64 lg:border-b-0 lg:last:border-r-0">
              <h3 aria-current={isToday ? "date" : undefined} className="mb-2 rounded-md px-2 py-1 text-sm font-semibold aria-[current=date]:bg-indigo-100">{dayLabel.format(day)}</h3>
              {dayMeetings.length ? (
                <ul className="space-y-2">
                  {dayMeetings.map(({ meeting, start }) => (
                    <li key={meeting.id} className="rounded-md bg-indigo-50 p-2 text-xs wrap-anywhere">
                      <time dateTime={start.toISOString()} className="block text-indigo-800">{timeLabel.format(start)}</time>
                      {meeting.status === "ended" ? meeting.title : <Link className="font-semibold hover:underline" href={`/meeting/${meeting.meeting_code}`}>{meeting.title}</Link>}
                    </li>
                  ))}
                </ul>
              ) : state.status === "ready" && <p className="px-2 text-xs text-slate-500">No meetings</p>}
            </section>
          );
        })}
      </div>
    </WorkspacePanel>
  );
}
