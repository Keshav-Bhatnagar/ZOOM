"use client";

import Link from "next/link";
import { useState } from "react";

export function Navbar({ onToggleSidebar }: { onToggleSidebar?: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="sticky top-0 z-30">
      {/* Top dark utility bar */}
      <div className="hidden h-8 items-center justify-end gap-5 bg-[#00053D] px-6 text-xs text-white/85 sm:flex">
        <span className="cursor-pointer hover:text-white">Search</span>
        <span className="cursor-pointer hover:text-white">Support</span>
        <span className="cursor-pointer hover:text-white">Contact Sales</span>
        <span className="cursor-pointer hover:text-white">Request a Demo</span>
      </div>

      {/* Main white navbar */}
      <header className="flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-7">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation"
            className="rounded-lg p-2 text-[#4B5563] hover:bg-[#F3F4F6] md:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-[#0B5CFF]">
            zoom
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#4B5563] lg:flex">
            <span className="cursor-pointer hover:text-[#0B5CFF]">Products</span>
            <span className="cursor-pointer hover:text-[#0B5CFF]">Solutions</span>
            <span className="cursor-pointer hover:text-[#0B5CFF]">Resources</span>
            <span className="cursor-pointer hover:text-[#0B5CFF]">Plans &amp; Pricing</span>
          </nav>
        </div>

        <div className="flex items-center gap-5 text-sm font-medium text-[#374151]">
          <Link href="/schedule" className="hidden hover:text-[#0B5CFF] sm:inline">
            Schedule
          </Link>
          <Link href="/#join" className="hidden hover:text-[#0B5CFF] sm:inline">
            Join
          </Link>
          <Link href="/#host" className="hidden hover:text-[#0B5CFF] sm:inline">
            Host ▾
          </Link>
          <span className="hidden cursor-pointer hover:text-[#0B5CFF] md:inline">
            Web App ▾
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#9333EA] text-sm font-semibold text-white transition hover:opacity-90"
              title="Alex Johnson"
            >
              A
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-lg">
                <div className="border-b border-[#F3F4F6] px-3 py-2">
                  <p className="text-sm font-semibold text-[#131619]">
                    Alex Johnson
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    alex.johnson@zoomclone.local
                  </p>
                </div>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 block rounded-lg px-3 py-2 text-sm text-[#374151] hover:bg-[#F7F8FA]"
                >
                  Home
                </Link>
                <Link
                  href="/schedule"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-[#374151] hover:bg-[#F7F8FA]"
                >
                  Schedule a Meeting
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
