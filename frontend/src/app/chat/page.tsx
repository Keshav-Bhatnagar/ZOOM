"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  WorkspacePanel,
  workspaceButton,
  workspaceInput,
  workspaceSecondaryButton,
} from "@/components/WorkspacePanel";
import { createInstantMeeting } from "@/lib/api";
import { useLocalCollection } from "@/lib/useLocalCollection";

interface Thread {
  id: string;
  title: string;
  notes: string[];
  starred?: boolean;
}

type ChatFilter = "all" | "starred" | "active";

export default function ChatPage() {
  const router = useRouter();
  const [threads, updateThreads] = useLocalCollection<Thread>(
    "meeting-center-chats"
  );
  const [selected, select] = useState("");
  const [filter, setFilter] = useState<ChatFilter>("all");
  const [creating, setCreating] = useState(false);
  const [channelsOpen, setChannelsOpen] = useState(true);
  const [starredOpen, setStarredOpen] = useState(true);
  const [title, setTitle] = useState("");
  const [draft, setDraft] = useState("");
  const [launchingMeeting, setLaunchingMeeting] = useState(false);
  const [error, setError] = useState("");

  const thread = threads.find(({ id }) => id === selected);

  const visibleThreads = threads.filter((item) => {
    if (filter === "starred") return Boolean(item.starred);
    if (filter === "active") return item.notes.length > 0;
    return true;
  });

  const starredThreads = threads.filter((item) => Boolean(item.starred));

  function createThread(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    const next: Thread = {
      id: crypto.randomUUID(),
      title: title.trim(),
      notes: [],
      starred: false,
    };
    try {
      updateThreads((current) => [...current, next]);
      select(next.id);
      setTitle("");
      setDraft("");
      setCreating(false);
      setChannelsOpen(true);
      setError("");
    } catch {
      setError("Your browser couldn’t save the chat.");
    }
  }

  function toggleStar(id: string) {
    try {
      updateThreads((current) =>
        current.map((item) =>
          item.id === id ? { ...item, starred: !item.starred } : item
        )
      );
      setError("");
    } catch {
      setError("Your browser couldn’t update the chat.");
    }
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !thread) return;
    try {
      updateThreads((current) =>
        current.map((item) =>
          item.id === thread.id
            ? { ...item, notes: [...item.notes, draft.trim()] }
            : item
        )
      );
      setDraft("");
      setError("");
    } catch {
      setError("Your browser couldn’t save the message.");
    }
  }

  async function startMeetingFromChat() {
    if (!thread) return;
    setLaunchingMeeting(true);
    setError("");
    try {
      const meeting = await createInstantMeeting(thread.title);
      router.push(
        `/meeting/${meeting.meeting_code}?name=${encodeURIComponent("Alex Johnson")}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start meeting.");
      setLaunchingMeeting(false);
    }
  }

  return (
    <WorkspacePanel
      sidebarWidth="md:grid-cols-[16.5rem_minmax(0,1fr)]"
      sidebar={
        <div className="flex flex-1 flex-col gap-3">
          {/* Header Row matching Screenshot 2 ("Chat" + blue circular "+") */}
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[15px] font-semibold text-[#131619]">Chat</h1>
            <button
              type="button"
              aria-label="New chat"
              aria-expanded={creating}
              onClick={() => setCreating((prev) => !prev)}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0B5CFF] text-white transition-colors hover:bg-[#0047D1]"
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

          {/* Filter Pills Row matching Screenshot 2 */}
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "starred", label: "Starred" },
                { id: "active", label: "Active" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={`min-h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                  filter === option.id
                    ? "border-[#93C5FD] bg-[#EAF2FF] text-[#0B5CFF]"
                    : "border-[#E5E8EC] bg-white text-[#525A66] hover:bg-[#F5F6F8]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {creating && (
            <form
              onSubmit={createThread}
              className="space-y-2 rounded-xl border border-[#E5E8EC] bg-[#FAFBFD] p-2.5"
            >
              <input
                aria-label="Chat name"
                placeholder="Channel or person name…"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={workspaceInput}
                maxLength={80}
                autoFocus
                required
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setTitle("");
                  }}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-[#667080] hover:bg-white"
                >
                  Cancel
                </button>
                <button type="submit" className={workspaceButton}>
                  Create
                </button>
              </div>
            </form>
          )}

          {/* Collapsible Accordion Sections matching Screenshot 2 */}
          <div className="mt-1 flex-1 space-y-2 overflow-y-auto">
            <div>
              <button
                type="button"
                onClick={() => setChannelsOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg px-1.5 py-1.5 text-left text-xs font-medium text-[#525A66] hover:bg-[#F5F6F8]"
              >
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="text-[10px]">
                    {channelsOpen ? "▾" : "▸"}
                  </span>
                  Chats &amp; Channels
                </span>
                <span className="tabular-nums text-[#8A94A3]">
                  {visibleThreads.length}
                </span>
              </button>

              {channelsOpen && (
                <ul className="mt-1 space-y-0.5 pl-2">
                  {visibleThreads.map((item) => {
                    const isSelected = item.id === selected;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            select(item.id);
                            setDraft("");
                            setError("");
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            isSelected
                              ? "bg-[#EAF2FF] font-semibold text-[#0B5CFF]"
                              : "font-medium text-[#131619] hover:bg-[#F5F6F8]"
                          }`}
                        >
                          <span className="truncate">{item.title}</span>
                          <span className="shrink-0 tabular-nums text-[#7B8694]">
                            {item.notes.length}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {visibleThreads.length === 0 && (
                    <li className="px-2.5 py-1.5 text-[11px] text-[#8A94A3]">
                      No chats yet
                    </li>
                  )}
                </ul>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setStarredOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg px-1.5 py-1.5 text-left text-xs font-medium text-[#525A66] hover:bg-[#F5F6F8]"
              >
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="text-[10px]">
                    {starredOpen ? "▾" : "▸"}
                  </span>
                  Starred
                </span>
                <span className="tabular-nums text-[#8A94A3]">
                  {starredThreads.length}
                </span>
              </button>

              {starredOpen && starredThreads.length > 0 && (
                <ul className="mt-1 space-y-0.5 pl-2">
                  {starredThreads.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          select(item.id);
                          setDraft("");
                          setError("");
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                          item.id === selected
                            ? "bg-[#EAF2FF] font-semibold text-[#0B5CFF]"
                            : "font-medium text-[#131619] hover:bg-[#F5F6F8]"
                        }`}
                      >
                        <span className="truncate">{item.title}</span>
                        <span aria-hidden="true" className="text-[#D97706]">
                          ★
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      }
    >
      {error && (
        <p role="alert" className="px-6 pt-4 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      {thread ? (
        <div className="flex flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBEEF2] px-6 py-3.5">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#131619]">
                {thread.title}
              </h2>
              <p className="text-xs text-[#667080]">
                {thread.notes.length} message
                {thread.notes.length === 1 ? "" : "s"} · Saved in this browser
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={Boolean(thread.starred)}
                onClick={() => toggleStar(thread.id)}
                className={workspaceSecondaryButton}
              >
                {thread.starred ? "Starred ★" : "Star"}
              </button>
              <button
                type="button"
                disabled={launchingMeeting}
                onClick={startMeetingFromChat}
                className={workspaceButton}
              >
                {launchingMeeting ? "Starting…" : "Meet Now"}
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-6">
            {thread.notes.length > 0 ? (
              thread.notes.map((note, index) => (
                <div key={index} className="flex justify-end">
                  <div className="max-w-[78%] rounded-2xl rounded-br-sm bg-[#0B5CFF] px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-white">
                    {note}
                  </div>
                </div>
              ))
            ) : (
              <div className="m-auto max-w-xs text-center">
                <p className="text-sm font-medium text-[#131619]">
                  No messages in {thread.title} yet
                </p>
                <p className="mt-1 text-xs text-[#667080]">
                  Write a message or meeting note below to start this thread.
                </p>
              </div>
            )}
          </div>

          <form
            onSubmit={saveDraft}
            className="flex flex-col gap-2.5 border-t border-[#EBEEF2] p-4 sm:flex-row sm:items-end"
          >
            <textarea
              aria-label="Message draft"
              placeholder={`Message ${thread.title}…`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className={`${workspaceInput} flex-1 resize-none`}
              maxLength={4000}
              rows={2}
              required
            />
            <button type="submit" className={workspaceButton}>
              Send
            </button>
          </form>
        </div>
      ) : (
        /* Centered Speech-Bubble Empty State matching Screenshot 2 */
        <div className="m-auto flex max-w-xs flex-col items-center px-6 py-12 text-center">
          <svg
            aria-hidden="true"
            width="112"
            height="104"
            viewBox="0 0 112 104"
            fill="none"
            className="mb-5"
          >
            <path
              d="M44 26C25.222 26 10 39.879 10 57c0 6.8 2.4 13.09 6.47 18.2L13 88l14.6-4.2A36.7 36.7 0 0 0 44 88c18.778 0 34-13.879 34-31S62.778 26 44 26Z"
              fill="#E8F1FF"
            />
            <path
              d="M66 12c-19.882 0-36 14.775-36 33s16.118 33 36 33c5.64 0 10.97-1.19 15.72-3.32L96 80l-3.4-12.7C98.48 61.5 102 53.65 102 45c0-18.225-16.118-33-36-33Z"
              fill="#84B5FF"
            />
            <circle cx="52" cy="45" r="4.5" fill="#FFFFFF" />
            <circle cx="66" cy="45" r="4.5" fill="#FFFFFF" />
            <circle cx="80" cy="45" r="4.5" fill="#FFFFFF" />
          </svg>
          <p className="text-sm font-medium text-[#525A66]">
            Start chatting by clicking or creating a chat in the left sidebar.
          </p>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mt-4 inline-flex min-h-9 items-center rounded-lg bg-[#0B5CFF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
          >
            New Chat
          </button>
        </div>
      )}
    </WorkspacePanel>
  );
}
