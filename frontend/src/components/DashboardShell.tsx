"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import avatarAlex from "@/assets/images/avatar_alex_johnson_1797067607230.jpg";
import { JoinMeetingModal } from "@/components/JoinMeetingModal";
import {
  formatMeetingCode,
  getRecentMeetings,
  getUpcomingMeetings,
} from "@/lib/api";
import type { Meeting } from "@/types/meeting";

const PERSONAL_MEETING_ID = "9238462779";

const RAIL_ITEMS = [
  {
    label: "Home",
    href: "/",
    icon: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z",
  },
  {
    label: "Chat",
    href: "/chat",
    icon: "M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8A2.5 2.5 0 0 1 17.5 16H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z",
  },
  {
    label: "Calendar",
    href: "/calendar",
    icon: "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm4-3v4m8-4v4M4 10h16",
  },
  {
    label: "Contacts",
    href: "/contacts",
    icon: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm7 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-4.5 5a4.5 4.5 0 0 1 9 0",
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
    href: `/meeting/${PERSONAL_MEETING_ID}?name=${encodeURIComponent("Alex Johnson")}`,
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
  const [copiedPmi, setCopiedPmi] = useState(false);

  // Global search state (Ctrl+K)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMeetings, setSearchMeetings] = useState<Meeting[]>([]);
  const [searchLoaded, setSearchLoaded] = useState(false);

  // Settings preferences (persisted in localStorage)
  const [userName, setUserName] = useState("Alex Johnson");
  const [autoMute, setAutoMute] = useState(false);
  const [autoVideoOff, setAutoVideoOff] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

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

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F6F8] text-[#131619] md:[@media(min-height:30rem)]:h-dvh md:[@media(min-height:30rem)]:overflow-hidden">
      {/* Zoom Workplace Latest Top Header */}
      <header className="relative z-30 shrink-0 border-b border-[#EAECEF] bg-white">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-5">
          {/* Left: zoom | Workplace Brand Lockup */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5CFF]"
          >
            <span className="text-[22px] font-bold leading-none tracking-[-0.04em] text-[#0B5CFF]">
              zoom
            </span>
            <span aria-hidden="true" className="h-4 w-px bg-[#D8DDE5]" />
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#131619]">
              Workplace
            </span>
          </Link>

          {/* Center: Back / Forward + Global Search (Ctrl+K) */}
          <div className="flex min-w-0 max-w-md flex-1 items-center justify-center gap-2">
            <div className="hidden items-center gap-0.5 sm:flex">
              <button
                type="button"
                aria-label="Go back"
                onClick={() => router.back()}
                className="grid size-7 place-items-center rounded-md text-[#667080] transition-colors hover:bg-[#F2F4F7] hover:text-[#131619]"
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
                className="grid size-7 place-items-center rounded-md text-[#667080] transition-colors hover:bg-[#F2F4F7] hover:text-[#131619]"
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
            </div>

            <div className="w-full min-w-0 max-w-xs sm:relative sm:max-w-sm" ref={searchRef}>
              <div className="relative">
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
                  ref={searchInputRef}
                  type="search"
                  aria-label="Search meetings and pages"
                  placeholder="Search  (Ctrl+K)"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  className="h-9 w-full rounded-lg border border-transparent bg-[#F2F4F7] pl-8 pr-3 text-xs text-[#131619] placeholder:text-[#667080] transition-colors focus:border-[#0B5CFF] focus:bg-white focus:outline-none"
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
                          <Link
                            href={
                              m.status === "ended"
                                ? "/calendar"
                                : `/meeting/${m.meeting_code}?name=${encodeURIComponent(userName)}`
                            }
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

          {/* Right: Primary Schedule CTA + Profile Avatar */}
          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/schedule"
              className="hidden min-h-8 items-center whitespace-nowrap rounded-lg bg-[#0B5CFF] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0047D1] sm:inline-flex"
            >
              Schedule
            </Link>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label={`Account menu for ${userName}`}
                className="relative grid size-9 place-items-center overflow-hidden rounded-xl border border-[#E5E8EC] bg-[#0B5CFF] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5CFF]"
              >
                <img
                  src={avatarAlex.src}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-[#E5E8EC] bg-white shadow-lg"
                >
                  <div className="flex items-center gap-3 border-b border-[#F0F2F5] p-4">
                    <span className="size-10 shrink-0 overflow-hidden rounded-xl bg-[#0B5CFF]">
                      <img
                        src={avatarAlex.src}
                        alt={userName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#131619]">
                        {userName}
                      </p>
                      <p className="truncate text-xs text-[#667080]">
                        alex.johnson@zoomclone.local
                      </p>
                    </div>
                  </div>

                  <div className="border-b border-[#F0F2F5] px-4 py-3">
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
                  </div>

                  <div className="p-1.5">
                    <Link
                      href={`/meeting/${PERSONAL_MEETING_ID}?name=${encodeURIComponent(userName)}`}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-9 items-center rounded-lg px-3 text-xs font-medium text-[#131619] transition-colors hover:bg-[#F5F6F8]"
                    >
                      Start Personal Meeting Room
                    </Link>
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
        {/* Desktop Narrow Left Rail (matches latest Zoom Web screenshots) */}
        <aside
          aria-label="Primary navigation"
          className="relative z-20 hidden w-[72px] shrink-0 flex-col items-center justify-between py-2.5 md:flex"
        >
          <nav className="flex w-full flex-col items-center gap-1 px-1.5">
            {RAIL_ITEMS.map(({ label, href, icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5CFF] ${
                    active
                      ? "bg-white text-[#131619] ring-1 ring-[#0B5CFF]/70 shadow-2xs"
                      : "text-[#525A66] hover:bg-[#ECEFF4] hover:text-[#131619]"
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
                  <span className="leading-none">{label}</span>
                </Link>
              );
            })}

            {/* More (...) Popover matching Screenshot 5 */}
            <div className="relative w-full" ref={moreRef}>
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((prev) => !prev)}
                className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5CFF] ${
                  moreOpen || pathname === "/schedule"
                    ? "bg-white text-[#131619] ring-1 ring-[#0B5CFF]/70 shadow-2xs"
                    : "text-[#525A66] hover:bg-[#ECEFF4] hover:text-[#131619]"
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
                <span className="leading-none">More</span>
              </button>

              {moreOpen && (
                <div className="absolute bottom-0 left-full z-50 ml-2.5 w-64 rounded-2xl border border-[#E5E8EC] bg-white p-3.5 shadow-xl">
                  <div className="grid grid-cols-3 gap-2">
                    {MORE_SHORTCUTS.map((item) => (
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
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Bottom Settings Trigger matching all 5 screenshots */}
          <div className="w-full px-1.5">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex w-full flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-medium text-[#525A66] transition-colors hover:bg-[#ECEFF4] hover:text-[#131619] focus-visible:outline-2 focus-visible:outline-[#0B5CFF]"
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
              <span className="leading-none">Settings</span>
            </button>
          </div>
        </aside>

        {/* Mobile Compact Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center justify-around border-b border-[#EAECEF] bg-white px-2 md:hidden"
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

        {/* Main Canvas Container (dark seamless frame on /meeting/*, crisp white rounded card elsewhere) */}
        <main
          className={`flex min-h-0 min-w-0 flex-1 ${
            isMeetingRoute
              ? "p-1.5 sm:p-2 md:pl-0"
              : "p-2.5 sm:p-3 md:pl-0"
          }`}
        >
          <div
            className={`flex min-h-0 w-full flex-1 flex-col ${
              isMeetingRoute
                ? "overflow-hidden rounded-xl bg-[#0B0C0E]"
                : pathname === "/calendar" ||
                    pathname === "/chat" ||
                    pathname === "/contacts"
                  ? "overflow-hidden rounded-2xl border border-[#EAECEF] bg-white"
                  : "overflow-y-auto rounded-2xl border border-[#EAECEF] bg-white"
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
    </div>
  );
}
