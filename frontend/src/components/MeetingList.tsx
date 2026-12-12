"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MeetingCard } from "@/components/MeetingCard";
import { getRecentMeetings, getUpcomingMeetings } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

type TabKind = "upcoming" | "recent";

type FeedState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; upcoming: Meeting[]; recent: Meeting[] };

const shortDateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

export function MeetingList() {
  const [tab, setTab] = useState<TabKind>("upcoming");
  const [state, setState] = useState<FeedState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [todayLabel, setTodayLabel] = useState("Today");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTodayLabel(`Today, ${shortDateFormat.format(new Date())}`);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      getUpcomingMeetings(controller.signal),
      getRecentMeetings(controller.signal),
    ])
      .then(([upcoming, recent]) => {
        if (!controller.signal.aborted) {
          setState({ status: "ready", upcoming, recent });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: "error" });
        }
      });

    return () => controller.abort();
  }, [attempt]);

  const activeList =
    state.status === "ready"
      ? tab === "upcoming"
        ? state.upcoming
        : state.recent
      : [];

  return (
    <section
      id="meetings"
      aria-label="Meeting schedule"
      className="mt-6 overflow-hidden rounded-2xl border border-[#E6E9EE] bg-white"
    >
      {/* Centered Agenda Header matching Screenshot 1 ("Today, Dec 12") + Segmented Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F2F5] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[#131619]">{todayLabel}</h2>
          <span aria-hidden="true" className="text-xs text-[#C4CBD5]">
            ·
          </span>
          <Link
            href="/calendar"
            className="text-xs font-medium text-[#0B5CFF] hover:underline"
          >
            Open calendar
          </Link>
        </div>

        <div
          role="tablist"
          aria-label="Meeting lists"
          className="inline-flex items-center gap-1 rounded-lg bg-[#F2F4F7] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "upcoming"}
            onClick={() => setTab("upcoming")}
            className={`min-h-7 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              tab === "upcoming"
                ? "bg-white text-[#131619] shadow-2xs"
                : "text-[#667080] hover:text-[#131619]"
            }`}
          >
            Upcoming
            {state.status === "ready" && (
              <span className="ml-1 tabular-nums text-[#667080]">
                {state.upcoming.length}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "recent"}
            onClick={() => setTab("recent")}
            className={`min-h-7 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              tab === "recent"
                ? "bg-white text-[#131619] shadow-2xs"
                : "text-[#667080] hover:text-[#131619]"
            }`}
          >
            Recent
            {state.status === "ready" && (
              <span className="ml-1 tabular-nums text-[#667080]">
                {state.recent.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {state.status === "loading" && (
        <div
          role="status"
          aria-label="Loading meetings"
          className="divide-y divide-[#F0F2F5]"
        >
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-full max-w-44 animate-pulse rounded bg-[#EEF1F5]" />
                <div className="h-3 w-full max-w-56 animate-pulse rounded bg-[#F5F6F8]" />
              </div>
              <div className="h-8 w-16 shrink-0 animate-pulse rounded-lg bg-[#EEF1F5]" />
            </div>
          ))}
        </div>
      )}

      {state.status === "error" && (
        <div className="px-5 py-10 text-center">
          <p role="alert" className="text-sm font-medium text-[#131619]">
            Couldn’t load meetings.
          </p>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((prev) => prev + 1);
            }}
            className="mt-3 inline-flex min-h-8 items-center rounded-lg bg-[#0B5CFF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
          >
            Try again
          </button>
        </div>
      )}

      {state.status === "ready" &&
        (activeList.length > 0 ? (
          <ul className="divide-y divide-[#F0F2F5]">
            {activeList.map((meeting) => (
              <li key={meeting.id}>
                <MeetingCard meeting={meeting} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-[#131619]">
              {tab === "upcoming"
                ? "No upcoming meetings scheduled"
                : "No recent meetings yet"}
            </p>
            <p className="mt-1 text-xs text-[#667080]">
              Schedule a meeting to manage your events here.
            </p>
            {tab === "upcoming" && (
              <Link
                href="/schedule"
                className="mt-4 inline-flex min-h-8 items-center rounded-lg bg-[#0B5CFF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
              >
                Schedule Meeting
              </Link>
            )}
          </div>
        ))}
    </section>
  );
}
