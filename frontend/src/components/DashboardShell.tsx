import Link from "next/link";
import type { ReactNode } from "react";

const navigationStyle = "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-[11px] font-medium leading-none text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-950 focus-visible:outline-2 focus-visible:outline-indigo-600 aria-[current=page]:bg-indigo-100 aria-[current=page]:text-indigo-950 md:min-h-16";
const menuLinkStyle = "flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-slate-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600";

const navigation = [
  { label: "Home", href: "/", icon: "m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 21v-7h6v7" },
  { label: "Chat", href: "/chat", icon: "M4 4h16v12H9l-5 4zM8 8h8m-8 4h5" },
  { label: "Calendar", href: "/calendar", icon: "M4 5h16v15H4zM8 3v4m8-4v4M4 10h16" },
  { label: "Contacts", href: "/contacts", icon: "M5 3h14v18H5zM9 16a3 3 0 0 1 6 0m-1-6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" },
];

export function DashboardShell({ children, pathname }: { children: ReactNode; pathname: string }) {
  return (
    <div className="min-h-screen bg-[#f7f8fc] font-sans text-slate-950">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-[#1d2440] px-4 text-white sm:px-7">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-indigo-100 text-indigo-900">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
              <rect x="2" y="5" width="13" height="14" rx="3" />
              <path d="m15 10 7-4v12l-7-4" />
            </svg>
          </span>
          Meeting Center
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="hidden text-sm text-indigo-100 sm:inline">Alex Johnson</span>
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-indigo-200 text-sm font-semibold text-indigo-950">A</span>
        </div>
      </header>

      <div className="min-h-[calc(100dvh-4rem)] md:grid md:grid-cols-[5.5rem_minmax(0,1fr)]">
        <nav aria-label="Main navigation" className="relative z-20 grid grid-cols-5 gap-1 border-b border-indigo-100 bg-white px-2 py-1.5 md:flex md:flex-col md:border-r md:border-b-0 md:py-3">
          {navigation.map(({ label, href, icon }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={navigationStyle}>
              <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d={icon} />
              </svg>
              {label}
            </Link>
          ))}
          <details key={pathname} className="group md:relative">
            <summary className={`${navigationStyle} cursor-pointer list-none group-open:bg-indigo-50 [&::-webkit-details-marker]:hidden`}>
              <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="1.5" />
                <circle cx="12" cy="12" r="1.5" />
                <circle cx="19" cy="12" r="1.5" />
              </svg>
              More
            </summary>
            <div className="absolute right-2 top-full mt-1 w-48 space-y-1 rounded-xl border border-indigo-100 bg-white p-1.5 shadow-lg md:top-0 md:right-auto md:left-full md:mt-0 md:ml-2">
              <Link href="/schedule" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className={menuLinkStyle}>Schedule meeting</Link>
              <Link href="/#meetings" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className={menuLinkStyle}>Meeting lists</Link>
            </div>
          </details>
        </nav>
        <main className="min-w-0 p-3 sm:p-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
