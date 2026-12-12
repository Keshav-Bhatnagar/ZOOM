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

interface Contact {
  id: string;
  name: string;
  email: string;
  starred: boolean;
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "CN";
}

export default function ContactsPage() {
  const router = useRouter();
  const [contacts, updateContacts] = useLocalCollection<Contact>(
    "meeting-center-contacts"
  );
  const [query, setQuery] = useState("");
  const [starredOpen, setStarredOpen] = useState(true);
  const [allOpen, setAllOpen] = useState(true);
  const [selected, select] = useState("");
  const [adding, setAdding] = useState(false);
  const [meetingNow, setMeetingNow] = useState(false);
  const [error, setError] = useState("");

  const contact = contacts.find(({ id }) => id === selected);
  const search = query.trim().toLowerCase();
  const matches = contacts.filter(
    ({ name, email }) =>
      name.toLowerCase().includes(search) || email.toLowerCase().includes(search)
  );
  const starredMatches = matches.filter((c) => c.starred);

  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim();
    if (!name || !email) return;
    const next = { id: crypto.randomUUID(), name, email, starred: false };
    try {
      updateContacts((current) => [...current, next]);
      select(next.id);
      setAdding(false);
      setQuery("");
      setAllOpen(true);
      setError("");
    } catch {
      setError("Your browser couldn’t save the contact.");
    }
  }

  function toggleStar(id: string) {
    try {
      updateContacts((current) =>
        current.map((item) =>
          item.id === id ? { ...item, starred: !item.starred } : item
        )
      );
      setError("");
    } catch {
      setError("Your browser couldn’t update the contact.");
    }
  }

  async function meetContactNow() {
    if (!contact) return;
    setMeetingNow(true);
    setError("");
    try {
      const meeting = await createInstantMeeting(`Meeting with ${contact.name}`);
      router.push(
        `/meeting/${meeting.meeting_code}?name=${encodeURIComponent("Alex Johnson")}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start meeting.");
      setMeetingNow(false);
    }
  }

  return (
    <WorkspacePanel
      sidebarWidth="md:grid-cols-[17rem_minmax(0,1fr)]"
      sidebar={
        <div className="flex flex-1 flex-col gap-4">
          {/* Search + Blue Circular "+" matching Screenshot 4 */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#667080]"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                aria-label="Search contacts"
                placeholder="Search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-9 w-full rounded-lg border border-[#D4DBE4] bg-white pl-8 pr-3 text-xs text-[#131619] placeholder:text-[#7B8694] focus:border-[#0B5CFF] focus:outline-none"
              />
            </div>

            <button
              type="button"
              aria-label="Add contact"
              onClick={() => {
                setAdding(true);
                setError("");
              }}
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

          <h1 className="text-[13px] font-bold text-[#131619]">My Contacts</h1>

          <div className="flex-1 space-y-2 overflow-y-auto">
            {/* Starred Accordion matching Screenshot 4 */}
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
                <span className="tabular-nums text-[#7B8694]">
                  {starredMatches.length}
                </span>
              </button>

              {starredOpen && starredMatches.length > 0 && (
                <ul className="mt-1 space-y-0.5 pl-2">
                  {starredMatches.map((item) => {
                    const active = !adding && selected === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            select(item.id);
                            setAdding(false);
                            setError("");
                          }}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#EAF2FF] font-semibold text-[#0B5CFF]"
                              : "font-medium text-[#131619] hover:bg-[#F5F6F8]"
                          }`}
                        >
                          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#0B5CFF] text-[10px] font-semibold text-white">
                            {initialsFor(item.name)}
                          </span>
                          <span className="min-w-0 flex-1 truncate">
                            {item.name}
                          </span>
                          <span aria-hidden="true" className="text-[#D97706]">
                            ★
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* All Contacts Accordion */}
            <div>
              <button
                type="button"
                onClick={() => setAllOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg px-1.5 py-1.5 text-left text-xs font-medium text-[#525A66] hover:bg-[#F5F6F8]"
              >
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="text-[10px]">
                    {allOpen ? "▾" : "▸"}
                  </span>
                  All Contacts
                </span>
                <span className="tabular-nums text-[#7B8694]">
                  {matches.length}
                </span>
              </button>

              {allOpen && (
                <ul className="mt-1 space-y-0.5 pl-2">
                  {matches.map((item) => {
                    const active = !adding && selected === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            select(item.id);
                            setAdding(false);
                            setError("");
                          }}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs transition-colors ${
                            active
                              ? "bg-[#EAF2FF] font-semibold text-[#0B5CFF]"
                              : "font-medium text-[#131619] hover:bg-[#F5F6F8]"
                          }`}
                        >
                          <span
                            className={`grid size-6 shrink-0 place-items-center rounded-md text-[10px] font-semibold ${
                              active
                                ? "bg-[#0B5CFF] text-white"
                                : "bg-[#E5E8EC] text-[#374151]"
                            }`}
                          >
                            {initialsFor(item.name)}
                          </span>
                          <span className="min-w-0 flex-1 truncate">
                            {item.name}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {!matches.length && (
                    <li className="px-2 py-1.5 text-[11px] text-[#8A94A3]">
                      No matching contacts
                    </li>
                  )}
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

      {adding ? (
        <div className="p-6 sm:p-8">
          <form onSubmit={addContact} className="max-w-md space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#131619]">
                Add Contact
              </h2>
              <p className="mt-1 text-xs text-[#667080]">
                Save a contact to your personal directory for one-click meetings.
              </p>
            </div>
            <label className="block space-y-1.5 text-xs font-semibold text-[#374151]">
              <span>Full name</span>
              <input
                name="name"
                required
                maxLength={100}
                placeholder="Priya Patel"
                autoFocus
                className={workspaceInput}
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-[#374151]">
              <span>Email address</span>
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                placeholder="priya@company.com"
                className={workspaceInput}
              />
            </label>
            <div className="flex items-center gap-2.5 pt-2">
              <button type="submit" className={workspaceButton}>
                Save Contact
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setError("");
                }}
                className={workspaceSecondaryButton}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : contact ? (
        <div className="p-6 sm:p-8">
          <div className="max-w-lg space-y-6">
            <div className="flex items-center gap-4 border-b border-[#F0F2F5] pb-6">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#0B5CFF] text-xl font-semibold text-white">
                {initialsFor(contact.name)}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-[#131619]">
                  {contact.name}
                </h2>
                <a
                  href={`mailto:${contact.email}`}
                  className="mt-0.5 block truncate text-sm text-[#0B5CFF] hover:underline"
                >
                  {contact.email}
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={meetingNow}
                onClick={meetContactNow}
                className={workspaceButton}
              >
                {meetingNow ? "Starting…" : "Meet Now"}
              </button>
              <button
                type="button"
                aria-pressed={contact.starred}
                onClick={() => toggleStar(contact.id)}
                className={workspaceSecondaryButton}
              >
                {contact.starred ? "Remove Star" : "Star Contact"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Centered Address Book Card Empty State matching Screenshot 4 */
        <div className="m-auto flex max-w-xs flex-col items-center px-6 py-12 text-center">
          <svg
            aria-hidden="true"
            width="92"
            height="100"
            viewBox="0 0 92 100"
            fill="none"
            className="mb-5"
          >
            <rect x="74" y="16" width="8" height="14" rx="2.5" fill="#F05252" />
            <rect x="74" y="34" width="8" height="14" rx="2.5" fill="#F59E0B" />
            <rect x="74" y="52" width="8" height="14" rx="2.5" fill="#10B981" />
            <rect x="74" y="70" width="8" height="14" rx="2.5" fill="#2563EB" />
            <rect
              x="12"
              y="8"
              width="65"
              height="84"
              rx="10"
              fill="#F3F5F8"
              stroke="#E5E8EC"
              strokeWidth="1.5"
            />
            <circle cx="44.5" cy="40" r="10.5" fill="#C4CBD5" />
            <path
              d="M27 68c0-9.113 7.835-16.5 17.5-16.5S62 58.887 62 68v2H27v-2Z"
              fill="#C4CBD5"
            />
          </svg>
          <p className="text-sm font-medium text-[#525A66]">
            View Contact info by clicking a contact in the left panel
          </p>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-4 inline-flex min-h-9 items-center rounded-lg bg-[#0B5CFF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
          >
            Add Contact
          </button>
        </div>
      )}
    </WorkspacePanel>
  );
}
