import type { ReactNode } from "react";

export function MeetingMediaControl({ label, optionsLabel, enabled, open, onToggle, onMenu, icon, children }: {
  label: string;
  optionsLabel: string;
  enabled: boolean;
  open: boolean;
  onToggle: () => void;
  onMenu: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-center sm:relative">
      <button type="button" onClick={onToggle} aria-pressed={enabled} className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] hover:bg-zinc-800 ${enabled ? "text-zinc-100" : "text-rose-300"}`}>
        {icon}
        <span>{label}</span>
      </button>
      <button type="button" aria-label={optionsLabel} aria-expanded={open} onClick={onMenu} className="grid h-9 w-6 place-items-center rounded-lg text-zinc-300 hover:bg-zinc-700">
        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m4 10 4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute inset-x-3 bottom-full z-50 mb-2 grid max-h-[55dvh] gap-3 overflow-y-auto rounded-xl border border-zinc-600 bg-[#262933] p-4 text-sm shadow-xl sm:inset-x-auto sm:left-0 sm:w-64">
          {children}
        </div>
      )}
    </div>
  );
}
