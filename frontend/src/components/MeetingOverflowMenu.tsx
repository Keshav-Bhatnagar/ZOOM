import type { ReactNode } from "react";

const icons = {
  participants: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm9 14v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  chat: "M21 4H3v13h4v4l5-4h9V4ZM7 9h10m-10 4h6",
  reaction: "M20.8 5.6a4.8 4.8 0 0 0-6.8 0L12 7.7l-2.1-2.1a4.8 4.8 0 0 0-6.8 6.8l8.9 8.9 8.8-8.9a4.8 4.8 0 0 0 0-6.8Z",
  record: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  shield: "m12 2 8 4v5c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V6l8-4Zm-3 10 2 2 4-4",
  board: "M3 4h18v14H3V4Zm9 14v4m-5 0h10m-9-8 3-3 2 2 3-4",
  captions: "M3 5h18v14H3V5Zm8 5a2.5 2.5 0 1 0 0 4m7-4a2.5 2.5 0 1 0 0 4",
  settings: "M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4",
  background: "M3 4h18v16H3V4Zm0 12 5-5 4 4 3-3 6 6M16 8h.01",
};

export function MeetingOverflowSection({ title, className = "", children }: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={title} className={`px-1.5 py-1 ${className}`}>
      <p aria-hidden="true" className="px-2 pb-0.5 text-[10px] font-semibold text-zinc-400">{title}</p>
      {children}
    </div>
  );
}

export function MeetingOverflowAction({ icon, children, detail, active, className = "", onClick }: {
  icon: keyof typeof icons;
  children: ReactNode;
  detail?: ReactNode;
  active?: boolean;
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-xs font-medium text-zinc-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-400 aria-pressed:bg-blue-500/15 aria-pressed:text-blue-100 ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 text-zinc-300">
        <path d={icons[icon]} />
      </svg>
      <span className="min-w-0 flex-1">{children}</span>
      {detail !== undefined && <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] tabular-nums text-zinc-200">{detail}</span>}
    </button>
  );
}
