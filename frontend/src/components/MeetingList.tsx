"use client";

import { useEffect, useState } from "react";
import { MeetingCard } from "@/components/MeetingCard";
import { getRecentMeetings, getUpcomingMeetings } from "@/lib/api";
import type { Meeting } from "@/types/meeting";

const lists = {
  upcoming: { title: "Upcoming meetings", load: getUpcomingMeetings },
  recent: { title: "Recent meetings", load: getRecentMeetings },
};

type ListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; meetings: Meeting[] };

export function MeetingList({ kind }: { kind: keyof typeof lists }) {
  return <MeetingListPanel key={kind} kind={kind} />;
}

function MeetingListPanel({ kind }: { kind: keyof typeof lists }) {
  const { title, load } = lists[kind];
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal)
      .then((meetings) => {
        if (!controller.signal.aborted) setState({ status: "ready", meetings });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });

    return () => controller.abort();
  }, [attempt, load]);

  return (
    <section aria-label={title} className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-xs">
      <h2 className="border-b border-slate-100 px-5 py-4 text-lg font-semibold text-slate-950">{title}</h2>

      {state.status === "loading" && (
        <div role="status" className="px-5 py-8 text-center text-sm text-slate-600">
          Loading {kind} meetings…
        </div>
      )}

      {state.status === "error" && (
        <div className="px-5 py-8 text-center text-sm text-slate-600">
          <p role="alert">Couldn’t load {kind} meetings.</p>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((previous) => previous + 1);
            }}
            className="mt-3 font-semibold text-blue-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {state.status === "ready" && (
        state.meetings.length ? (
          <ul className="space-y-3 p-4">
            {state.meetings.map((meeting) => (
              <li key={meeting.id}><MeetingCard meeting={meeting} /></li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-slate-600">No {kind} meetings yet.</p>
        )
      )}
    </section>
  );
}
