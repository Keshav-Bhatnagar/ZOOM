"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import avatarAlex from "@/assets/images/avatar_alex_johnson_1797067607230.jpg";
import { JoinMeetingModal } from "@/components/JoinMeetingModal";
import { ScheduleMeetingModal } from "@/components/ScheduleMeetingModal";
import {
  getAccountToken,
  getCurrentAccount,
  formatMeetingCode,
  getRecentMeetings,
  getUpcomingMeetings,
  openPersonalRoomAsHost,
  PERSONAL_MEETING_ID,
  prepareHostRoomPath,
  signOut,
  type Account,
} from "@/lib/api";
import type { Meeting } from "@/types/meeting";

const RAIL_ITEMS = [
  {
    label: "Home",
    href: "/",
    icon: "M3 10.25 12 3l9 7.25V19a2 2 0 0 1-2 2h-4.5v-5.5a1.5 1.5 0 0 0-1.5-1.5h-2a1.5 1.5 0 0 0-1.5 1.5V21H5a2 2 0 0 1-2-2v-8.75Z",
  },
  {
    label: "Chat",
    href: "/chat",
    icon: "M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.5V16.5A2.5 2.5 0 0 1 4 14V6Zm4 3h8m-8 3.5h5",
  },
  {
    label: "Calendar",
    href: "/calendar",
    icon: "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11ZM8 2.5v3m8-3v3M4 9.5h16",
  },
  {
    label: "Contacts",
    href: "/contacts",
    icon: "M5 4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15Zm7 7a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Zm-4 5a4 4 0 0 1 8 0",
  },
];

const MORE_SHORTCUTS = [
  {
    label: "Scheduler",
    href: "/schedule",
    icon: "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm4-3v4m8-4v4M4 10h16",
  },
  {
    label: "Personal Room",
    href: "#personal-room",
    icon: "M2.5 6.5A2.5 2.5 0 0 1 5 4h8.5A2.5 2.5 0 0 1 16 6.5v11a2.5 2.5 0 0 1-2.5 2.5H5a2.5 2.5 0 0 1-2.5-2.5v-11Zm13.5 4 5.5-3.2v9.4L16 13.5",
  },
  {
    label: "Notes",
    href: "/chat",
    icon: "M6 3.5h12A1.5 1.5 0 0 1 19.5 5v14a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5ZM8 8h8M8 12h8M8 16h5",
  },
  {
    label: "Agenda",
    href: "/#meetings",
    icon: "M4 6h16M4 12h16M4 18h10",
  },
  {
    label: "Directory",
    href: "/contacts",
    icon: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m11-11a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z",
  },
  {
    label: "Week View",
    href: "/calendar",
    icon: "M3.5 5.5h17v13h-17v-13Zm0 4h17M9 9.5v9m6-9v9",
  },
];

export function DashboardShell({
  children,
  pathname,
}: {
  children: ReactNode;
  pathname: string;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [copiedPmi, setCopiedPmi] = useState(false);

  // Global search state (Ctrl+K)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMeetings, setSearchMeetings] = useState<Meeting[]>([]);
  const [searchLoaded, setSearchLoaded] = useState(false);

  // Settings preferences (persisted in localStorage)
  const [userName, setUserName] = useState("Alex Johnson");
  const [account, setAccount] = useState<Account | null>(null);
  const [accountError, setAccountError] = useState("");
  const [autoMute, setAutoMute] = useState(false);
  const [autoVideoOff, setAutoVideoOff] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    if (!getAccountToken()) return;
    let active = true;
    getCurrentAccount().then((user) => {
      if (!active) return;
      setAccount(user);
      setUserName(user.name);
    }).catch((error) => {
      if (active) setAccountError(error instanceof Error ? error.message : "Couldn’t load your account.");
    });
    return () => { active = false; };
  }, []);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      }
      if (event.key === "Escape") {
        setMenuOpen(false);
        setMoreOpen(false);
        setSearchOpen(false);
        setSettingsOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!searchOpen || searchLoaded) return;
    const controller = new AbortController();
    Promise.all([
      getUpcomingMeetings(controller.signal),
      getRecentMeetings(controller.signal),
    ])
      .then(([upcoming, recent]) => {
        if (!controller.signal.aborted) {
          setSearchMeetings([...upcoming, ...recent]);
          setSearchLoaded(true);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [searchOpen, searchLoaded]);

  async function handleCopyPmi() {
    try {
      await navigator.clipboard.writeText(PERSONAL_MEETING_ID);
      setCopiedPmi(true);
      setTimeout(() => setCopiedPmi(false), 1800);
    } catch {
      setCopiedPmi(false);
    }
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const matchingMeetings = normalizedSearch
    ? searchMeetings
        .filter(
          (m) =>
            m.title.toLowerCase().includes(normalizedSearch) ||
            m.meeting_code.includes(normalizedSearch.replace(/\D/g, ""))
        )
        .slice(0, 5)
    : searchMeetings.slice(0, 4);

  const isMeetingRoute = pathname.startsWith("/meeting/");
  const accountInitials = account?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div
      className={`flex min-h-dvh flex-col bg-[#f1f4f6] text-[#222325] ${
        isMeetingRoute ? "h-dvh overflow-hidden" : ""
      }`}
    >
      {/* Zoom Workplace Exact 64px Top Header */}
      <header className={`sticky top-0 z-30 shrink-0 bg-white ${isMeetingRoute ? "hidden md:block" : ""}`}>
        <div className="flex h-16 items-center justify-between gap-4 px-4">
          {/* Left: zoom | Workplace Brand Lockup + Leading Nav */}
          <div className="flex items-center gap-6">
            <Link
              href="/"
              aria-label="Zoom Workplace Home"
              className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d6bde]"
            >
              {/* Authentic geometric Zoom SVG wordmark (82x19) */}
              <svg
                aria-hidden="true"
                width="82"
                height="19"
                viewBox="0 0 132 30"
                fill="none"
              >
                <path
                  d="M2.2 6.8h17.6c1.5 0 2.5 1.6 1.6 2.9L10.3 22.8h9.8c1.1 0 2 .9 2 2v.4c0 1.1-.9 2-2 2H2.4c-1.5 0-2.5-1.6-1.6-2.9L12 11.2H2.2c-1.1 0-2-.9-2-2v-.4c0-1.1.9-2 2-2Zm24.4 9.8c0-5.7 4.4-10.1 10.2-10.1s10.2 4.4 10.2 10.1-4.4 10.1-10.2 10.1-10.2-4.4-10.2-10.1Zm15.3 0c0-3.2-2.2-5.5-5.1-5.5s-5.1 2.3-5.1 5.5 2.2 5.5 5.1 5.5 5.1-2.3 5.1-5.5Zm8.4 0c0-5.7 4.4-10.1 10.2-10.1s10.2 4.4 10.2 10.1-4.4 10.1-10.2 10.1-10.2-4.4-10.2-10.1Zm15.3 0c0-3.2-2.2-5.5-5.1-5.5s-5.1 2.3-5.1 5.5 2.2 5.5 5.1 5.5 5.1-2.3 5.1-5.5Zm8.7-1.9c0-4.9 3.6-8.2 8.2-8.2 2.9 0 5.3 1.3 6.7 3.4 1.5-2.1 4-3.4 7-3.4 4.7 0 8.1 3.3 8.1 8.2v9.9c0 1.2-.9 2.1-2.1 2.1h-.8c-1.2 0-2.1-.9-2.1-2.1v-9.4c0-2.5-1.6-4.1-3.8-4.1-2.3 0-4 1.6-4 4.1v9.4c0 1.2-.9 2.1-2.1 2.1h-.8c-1.2 0-2.1-.9-2.1-2.1v-9.4c0-2.5-1.6-4.1-3.8-4.1-2.3 0-4 1.6-4 4.1v9.4c0 1.2-.9 2.1-2.1 2.1h-.8c-1.2 0-2.1-.9-2.1-2.1v-9.9Z"
                  fill="#0B5CFF"
                />
              </svg>
              <span aria-hidden="true" className="h-[18px] w-px bg-[#dfe3e8]" />
              <span className="text-[19px] font-medium leading-6 tracking-[-0.015em] text-[#222325]">
                Workplace
              </span>
            </Link>
          </div>

          {/* Center: Back / Forward / History + Search (Ctrl+K) */}
          <div className="flex min-w-0 max-w-md flex-1 items-center justify-center gap-2">
            <div className="hidden items-center sm:flex">
              <button
                type="button"
                aria-label="Go back"
                onClick={() => router.back()}
                className="grid size-6 place-items-center rounded-md text-[#686f79] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path d="M12.5 5 7.5 10l5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Go forward"
                onClick={() => router.forward()}
                className="grid size-6 place-items-center rounded-md text-[#686f79] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path d="m7.5 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <Link
                href="/#meetings"
                aria-label="Meeting history"
                className="grid size-6 place-items-center rounded-md text-[#686f79] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325]"
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </Link>
            </div>

            <div className="w-full min-w-0 max-w-[260px] sm:relative" ref={searchRef}>
              <div className="relative">
                {!searchOpen && !searchQuery && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 text-[13px] font-normal text-[#555b62]"
                  >
                    <svg
                      className="size-3.5 shrink-0 text-[#555b62]"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <circle cx="9" cy="9" r="5.5" />
                      <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
                    </svg>
                    <span>Search &nbsp;(Ctrl+K)</span>
                  </span>
                )}
                {(searchOpen || searchQuery.length > 0) && (
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#555b62]"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <circle cx="9" cy="9" r="5.5" />
                    <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
                  </svg>
                )}
                <input
                  id="global-search"
                  name="search"
                  ref={searchInputRef}
                  type="search"
                  aria-label="Search meetings and pages"
                  placeholder={searchOpen ? "Search  (Ctrl+K)" : ""}
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  className={`h-8 w-full rounded-[10px] border border-transparent bg-[#f1f4f6] text-[13px] font-normal text-[#222325] placeholder:text-[#555b62] transition-colors focus:border-[#0d6bde] focus:bg-white focus:outline-none ${
                    searchOpen || searchQuery.length > 0 ? "pl-8 pr-3" : "px-3"
                  }`}
                />
              </div>

              {searchOpen && (
                <div className="absolute inset-x-3 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-[#E5E8EC] bg-white shadow-lg sm:inset-x-0">
                  <div className="border-b border-[#F0F2F5] px-3 py-2 text-[11px] font-semibold text-[#667080]">
                    {normalizedSearch ? "Matching Meetings" : "Quick Jump"}
                  </div>
                  {matchingMeetings.length > 0 ? (
                    <ul className="divide-y divide-[#F3F5F8]">
                      {matchingMeetings.map((m) => (
                        <li key={m.id}>
                          {m.status === "ended" ? (
                            <Link
                              href="/calendar"
                              onClick={() => {
                                setSearchOpen(false);
                                setSearchQuery("");
                              }}
                              className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs transition-colors hover:bg-[#F5F7FA]"
                            >
                              <span className="truncate font-medium text-[#131619]">
                                {m.title}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#667080]">
                                {formatMeetingCode(m.meeting_code)}
                              </span>
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                setSearchOpen(false);
                                setSearchQuery("");
                                try {
                                  const path = await prepareHostRoomPath(m.meeting_code);
                                  router.push(path);
                                } catch {
                                  router.push(`/meeting/${m.meeting_code}`);
                                }
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors hover:bg-[#F5F7FA]"
                            >
                              <span className="truncate font-medium text-[#131619]">
                                {m.title}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#667080]">
                                {formatMeetingCode(m.meeting_code)}
                              </span>
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-4 text-center text-xs text-[#667080]">
                      No matching meetings found.
                    </p>
                  )}
                  <div className="flex items-center justify-between border-t border-[#F0F2F5] bg-[#FAFBFD] px-3 py-2 text-[11px]">
                    <Link
                      href="/schedule"
                      onClick={() => setSearchOpen(false)}
                      className="font-semibold text-[#0B5CFF] hover:underline"
                    >
                      Schedule new meeting
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setJoinOpen(true);
                      }}
                      className="font-medium text-[#667080] hover:text-[#131619]"
                    >
                      Join by ID
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Join Pill + Primary Schedule CTA + Bell + 32px Squircle Avatar */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="hidden h-8 items-center whitespace-nowrap rounded-[10px] bg-[#f1f4f6] px-3.5 text-[13px] font-medium text-[#0d6bde] transition-colors hover:bg-[#e5eaef] md:inline-flex"
            >
              Join
            </button>
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="hidden h-8 items-center whitespace-nowrap rounded-[10px] bg-[#0d6bde] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0b5ed7] sm:inline-flex"
            >
              Schedule
            </button>
            <button
              type="button"
              aria-label="Activity Center"
              onClick={() => setSettingsOpen(true)}
              className="hidden size-8 place-items-center rounded-full text-[#555b62] transition-colors hover:bg-[#f1f4f6] hover:text-[#222325] sm:grid"
            >
              <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label={`Account menu for ${userName}`}
                className="relative grid size-8 place-items-center overflow-visible rounded-[10px] bg-[#6d28d9] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6bde]"
              >
                {account ? <span aria-hidden="true" className="text-xs font-semibold text-white">{accountInitials}</span> : <img
                  src={avatarAlex.src}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-[10px] object-cover"
                />}
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white bg-[#239a58]"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-[#E5E8EC] bg-white shadow-lg"
                >
                  <div className="flex items-center gap-3 border-b border-[#F0F2F5] p-4">
                    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-indigo-700 text-sm font-semibold text-white">
                      {account ? <span aria-hidden="true">{accountInitials}</span> : <img
                        src={avatarAlex.src}
                        alt={userName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#131619]">
                        {userName}
                      </p>
                      <p className="truncate text-xs text-[#667080]">
                        {account?.email ?? "Demo workspace"}
                      </p>
                    </div>
                  </div>

                  {!account && <div className="border-b border-[#F0F2F5] px-4 py-3">
                    <p className="text-[11px] font-medium text-[#667080]">
                      Personal Meeting ID
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#131619]">
                        {formatMeetingCode(PERSONAL_MEETING_ID)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPmi}
                        className="text-xs font-semibold text-[#0B5CFF] hover:underline"
                      >
                        {copiedPmi ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>}

                  <div className="p-1.5">
                    {account ? (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await signOut();
                            window.location.replace("/");
                          } catch (error) {
                            setAccountError(error instanceof Error ? error.message : "Couldn’t sign out.");
                          }
                        }}
                        className="flex min-h-9 w-full items-center rounded-lg px-3 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                      >
                        Sign out
                      </button>
                    ) : (
                      <Link href="/signin" onClick={() => setMenuOpen(false)} className="flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">
                        Sign in or create an account
                      </Link>
                    )}
                    {accountError && <p role="alert" className="px-3 py-2 text-xs text-red-700">{accountError}</p>}
                    <button
                      type="button"
                      onClick={async () => {
                        setAccountError("");
                        try {
                          const path = await openPersonalRoomAsHost();
                          setMenuOpen(false);
                          router.push(path);
                        } catch (error) {
                          setAccountError(
                            error instanceof Error
                              ? error.message
                              : "Personal Room is currently hosted in another session."
                          );
                        }
                      }}
                      className="flex min-h-9 w-full items-center rounded-lg px-3 text-left text-xs font-medium text-[#131619] transition-colors hover:bg-[#F5F6F8]"
                    >
                      Start Personal Meeting Room
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setSettingsOpen(true);
                      }}
                      className="flex min-h-9 w-full items-center rounded-lg px-3 text-left text-xs font-medium text-[#131619] transition-colors hover:bg-[#F5F6F8]"
                    >
                      Meeting Preferences
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workplace Body: Narrow Left Icon Rail + Rounded Canvas */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Desktop Narrow Left Rail (80px wide matching app.zoom.us/wc/home) */}
        <aside
          aria-label="Primary navigation"
          className="relative z-20 hidden w-20 shrink-0 flex-col items-center justify-between bg-[#f1f4f6] px-1 pt-2 pb-4 md:sticky md:top-16 md:flex md:h-[calc(100dvh-4rem)]"
        >
          <nav className="flex w-full flex-col items-center gap-0.5">
            {RAIL_ITEMS.map(({ label, href, icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 w-[72px] flex-col items-center justify-center rounded-lg pt-3 pb-2 text-[10px] font-normal leading-[14px] tracking-[0.12px] transition-colors focus-visible:outline-2 focus-visible:outline-[#0d6bde] ${
                    active
                      ? "bg-white text-[#222325]"
                      : "text-[#555b62] hover:bg-white/60 hover:text-[#222325]"
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    className="size-[18px] shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={icon} />
                  </svg>
                  <span className="mt-1 leading-[14px]">{label}</span>
                </Link>
              );
            })}

            {/* More (...) Popover */}
            <div className="relative flex w-full justify-center" ref={moreRef}>
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((prev) => !prev)}
                className={`flex min-h-14 w-[72px] flex-col items-center justify-center rounded-lg pt-3 pb-2 text-[10px] font-normal leading-[14px] tracking-[0.12px] transition-colors focus-visible:outline-2 focus-visible:outline-[#0d6bde] ${
                  moreOpen || pathname === "/schedule"
                    ? "bg-white text-[#222325]"
                    : "text-[#555b62] hover:bg-white/60 hover:text-[#222325]"
                }`}
              >
                <svg
                  aria-hidden="true"
                  className="size-[18px] shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <circle cx="6" cy="12" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                  <circle cx="18" cy="12" r="1.5" />
                </svg>
                <span className="mt-1 leading-[14px]">More</span>
              </button>

              {moreOpen && (
                <div className="absolute bottom-0 left-full z-50 ml-2.5 w-64 rounded-2xl border border-[#E5E8EC] bg-white p-3.5 shadow-xl">
                  <div className="grid grid-cols-3 gap-2">
                    {MORE_SHORTCUTS.map((item) =>
                      item.href === "#personal-room" ? (
                        <button
                          key={item.label}
                          type="button"
                          onClick={async () => {
                            setMoreOpen(false);
                            try {
                              const path = await openPersonalRoomAsHost();
                              router.push(path);
                            } catch {
                              router.push(`/meeting/${PERSONAL_MEETING_ID}`);
                            }
                          }}
                          className="flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-center text-[11px] font-medium text-[#131619] transition-colors hover:bg-[#F4F6F9]"
                        >
                          <svg
                            aria-hidden="true"
                            className="size-[18px] text-[#374151]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d={item.icon} />
                          </svg>
                          <span className="leading-tight">{item.label}</span>
                        </button>
                      ) : (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setMoreOpen(false)}
                          className="flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-center text-[11px] font-medium text-[#131619] transition-colors hover:bg-[#F4F6F9]"
                        >
                          <svg
                            aria-hidden="true"
                            className="size-[18px] text-[#374151]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d={item.icon} />
                          </svg>
                          <span className="leading-tight">{item.label}</span>
                        </Link>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Bottom Settings Trigger matching app.zoom.us/wc/home */}
          <div className="mt-auto flex w-full justify-center">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex min-h-14 w-[72px] flex-col items-center justify-center rounded-lg pt-3 pb-2 text-[10px] font-normal leading-[14px] tracking-[0.12px] text-[#555b62] transition-colors hover:bg-white/60 hover:text-[#222325] focus-visible:outline-2 focus-visible:outline-[#0d6bde]"
            >
              <svg
                aria-hidden="true"
                className="size-[18px] shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
              <span className="mt-1 leading-[14px]">Settings</span>
            </button>
          </div>
        </aside>

        {/* Mobile Compact Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className={`items-center justify-around border-b border-[#EAECEF] bg-white px-2 md:hidden ${isMeetingRoute ? "hidden" : "flex"}`}
        >
          {RAIL_ITEMS.map(({ label, href, icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium whitespace-nowrap ${
                  active ? "text-[#0B5CFF]" : "text-[#525A66]"
                }`}
              >
                <svg
                  aria-hidden="true"
                  className="size-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icon} />
                </svg>
                <span>{label}</span>
              </Link>
            );
          })}
          <Link
            href="/schedule"
            aria-current={pathname === "/schedule" ? "page" : undefined}
            className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium whitespace-nowrap ${
              pathname === "/schedule" ? "text-[#0B5CFF]" : "text-[#525A66]"
            }`}
          >
            <svg
              aria-hidden="true"
              className="size-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>Schedule</span>
          </Link>
        </nav>

        {/* Main Canvas Container (dark seamless frame on /meeting/*, border-radius 12px white card elsewhere) */}
        <main
          className={`flex min-h-0 min-w-0 flex-1 ${
            isMeetingRoute
              ? "md:p-2 md:pl-0"
              : "p-1.5 md:pt-0 md:pr-0 md:pb-0 md:pl-0"
          }`}
        >
          <div
            className={`flex min-h-0 w-full flex-1 flex-col ${
              isMeetingRoute
                ? "overflow-hidden bg-[#0B0C0E] md:rounded-xl"
                : pathname === "/calendar" ||
                    pathname === "/chat" ||
                    pathname === "/contacts"
                  ? "overflow-hidden rounded-tl-xl border-t border-l border-[#eaedf1] bg-white"
                  : "rounded-tl-xl border-t border-l border-[#eaedf1] bg-white pb-6"
            }`}
          >
            {children}
          </div>
        </main>
      </div>

      {/* Settings Dialog */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1221]/45 p-4 backdrop-blur-xs"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E5E8EC] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="settings-title" className="text-base font-semibold text-[#131619]">
                Workplace Settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="grid size-8 place-items-center rounded-lg text-[#667080] hover:bg-[#F5F6F8] hover:text-[#131619]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="settings-display-name"
                  className="mb-1.5 block text-xs font-semibold text-[#374151]"
                >
                  Display name
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DBE4] px-3 py-2 text-sm text-[#131619] focus:border-[#0B5CFF] focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 border-t border-[#F0F2F5] pt-4">
                <p className="text-xs font-semibold text-[#374151]">
                  Default Join Behavior
                </p>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
                  <input
                    type="checkbox"
                    checked={autoMute}
                    onChange={(e) => setAutoMute(e.target.checked)}
                    className="size-4 rounded border-[#D4DBE4] accent-[#0B5CFF]"
                  />
                  Mute microphone when joining a meeting
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
                  <input
                    type="checkbox"
                    checked={autoVideoOff}
                    onChange={(e) => setAutoVideoOff(e.target.checked)}
                    className="size-4 rounded border-[#D4DBE4] accent-[#0B5CFF]"
                  />
                  Turn off camera when joining a meeting
                </label>
              </div>

              <div className="flex items-center justify-between border-t border-[#F0F2F5] pt-4">
                <span className="text-xs font-medium text-[#0E8A56]">
                  {settingsSaved ? "Preferences saved" : ""}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="min-h-9 rounded-lg border border-[#D4DBE4] px-3.5 py-1.5 text-xs font-medium text-[#131619] hover:bg-[#F5F6F8]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsSaved(true);
                      setTimeout(() => setSettingsSaved(false), 2000);
                    }}
                    className="min-h-9 rounded-lg bg-[#0B5CFF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <JoinMeetingModal open={joinOpen} onClose={() => setJoinOpen(false)} />
      <ScheduleMeetingModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
      />
    </div>
  );
}
