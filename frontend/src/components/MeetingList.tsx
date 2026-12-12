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
  const [showBanner, setShowBanner] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTodayLabel(`Today, ${shortDateFormat.format(new Date())}`);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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
      className="mt-5 overflow-hidden rounded-xl border border-[#dfe3e8] bg-white"
    >
      {/* Dismissible light-blue info banner matching app.zoom.us/wc/home */}
      {showBanner && (
        <div className="mx-3.5 mt-3.5 flex items-start gap-2.5 rounded-lg border border-[#a8ccf8] bg-[#f2f8ff] px-3.5 py-2.5 text-[13px] leading-[18px] text-[#222325]">
          <svg
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-[#0d6bde]"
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
            <Link href="/calendar" className="text-[#0d6bde] hover:underline">
              Connect now
            </Link>{" "}
            to manage all your meetings and events in one place.
          </p>
          <button
            type="button"
            aria-label="Dismiss calendar notice"
            onClick={() => setShowBanner(false)}
            className="grid size-5 shrink-0 place-items-center rounded text-[#555b62] transition-colors hover:bg-[#e1eefe] hover:text-[#222325]"
          >
            <svg aria-hidden="true" className="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="m6 6 8 8M14 6l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {/* Centered Agenda Header + Calendar Toolbar matching app.zoom.us/wc/home */}
      <div className="flex items-center justify-center px-4 pt-3 pb-2.5">
        <Link
          href="/calendar"
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[13.5px] font-bold text-[#222325] transition-colors hover:bg-[#f1f4f6]"
        >
          <span>{tab === "recent" ? "Recent meetings" : todayLabel}</span>
          <svg
            aria-hidden="true"
            className="size-3.5 text-[#555b62]"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
          >
            <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>

      <div className="flex h-11 flex-wrap items-center justify-between gap-2 border-y border-[#ededf4] px-3.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab("upcoming")}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#d1d5db] px-2.5 text-xs font-normal text-[#222325] transition-colors hover:bg-[#f1f4f6]"
          >
            <svg aria-hidden="true" className="size-3.5 text-[#555b62]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <span>Today</span>
          </button>
          <Link
            href="/calendar"
            aria-label="View full calendar"
            className="grid size-6 place-items-center rounded text-[#555b62] hover:bg-[#f1f4f6] hover:text-[#222325]"
          >
            <svg aria-hidden="true" className="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M12.5 5 7.5 10l5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link
            href="/schedule"
            aria-label="Schedule future meeting"
            className="grid size-6 place-items-center rounded text-[#555b62] hover:bg-[#f1f4f6] hover:text-[#222325]"
          >
            <svg aria-hidden="true" className="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="m7.5 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Meeting lists"
            className="inline-flex items-center gap-1 rounded-lg bg-[#f1f4f6] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "upcoming"}
              onClick={() => setTab("upcoming")}
              className={`min-h-6 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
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
              className={`min-h-6 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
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
          <Link
            href="/schedule"
            aria-label="Calendar options"
            className="grid size-7 place-items-center rounded-md text-[#555b62] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="6" cy="12" r="1.4" />
              <circle cx="12" cy="12" r="1.4" />
              <circle cx="18" cy="12" r="1.4" />
            </svg>
          </Link>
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
          <div className="px-5 py-8 text-center">
            {/* Soft periwinkle beach umbrella illustration matching app.zoom.us/wc/home */}
            <svg
              aria-hidden="true"
              className="mx-auto mb-2.5 size-14"
              viewBox="0 0 64 64"
              fill="none"
            >
              <ellipse cx="32" cy="52" rx="22" ry="5" fill="#EEF0FA" />
              <path
                d="M34 15 26 49"
                stroke="#B8BEE6"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M15 26c4-9 17-14 27-10 8 3 13 11 11 18-6-4-13-5-19-5-7-1-13 0-19-3Z"
                fill="#D8DCF5"
              />
              <path
                d="M28 15c5 2 8 9 7 15-4-1-9-2-14-1 1-6 4-11 7-14Z"
                fill="#C4C9EE"
              />
            </svg>
            <p className="text-sm font-normal leading-5 text-[#555b62]">
              {tab === "upcoming"
                ? "No meetings scheduled."
                : "No recent meetings yet."}
            </p>
            {tab === "upcoming" && (
              <Link
                href="/schedule"
                className="mt-3 inline-flex min-h-8 items-center rounded-xl bg-[#0d6bde] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0b5ed7]"
              >
                Schedule Meeting
              </Link>
            )}
          </div>
        ))}
    </section>
  );
}
