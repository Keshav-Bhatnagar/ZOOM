import { useId, type ReactNode } from "react";
import { MeetingOverflowSection } from "@/components/MeetingOverflowMenu";

export function MeetingMediaControl({ label, optionsLabel, enabled, open, onToggle, onMenu, icon, issue, actions, children }: {
  label: string;
  optionsLabel: string;
  enabled: boolean;
  open: boolean;
  onToggle: () => void;
  onMenu: () => void;
  icon: ReactNode;
  issue?: { title: string; detail: string };
  actions: ReactNode;
  children: ReactNode;
}) {
  const panelId = useId();

  return (
    <div className="flex shrink-0 items-center @min-[32rem]:relative">
      <button type="button" onClick={onToggle} aria-pressed={enabled} className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-normal leading-tight text-zinc-200 hover:bg-zinc-800/80 md:min-h-0">
        {icon}
        <span>{label}</span>
      </button>
      <button type="button" aria-label={optionsLabel} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onMenu} className="grid h-11 w-8 place-items-center rounded-md text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-blue-400 aria-expanded:bg-blue-500/20 aria-expanded:text-blue-100 md:h-8 md:w-4">
        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="m4 10 4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <section id={panelId} aria-label={optionsLabel} className="absolute bottom-full left-2 z-50 mb-2 w-64 max-w-[calc(100%-1rem)] max-h-[min(23rem,65dvh)] overflow-y-auto overscroll-contain rounded-xl border border-zinc-700 bg-[#1b1e25] text-zinc-100 shadow-xl @min-[32rem]:left-0 @min-[32rem]:max-w-none">
          <h3 className="sticky top-0 z-10 border-b border-white/10 bg-[#1b1e25] px-3 py-2 text-xs font-semibold">{optionsLabel}</h3>
          {issue && (
            <div role="status" className="mx-2 mt-2 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/10 px-2 py-1.5 text-amber-100">
              <svg aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="10" cy="10" r="7.5" />
                <path d="M10 6.5v4M10 13.5h.01" />
              </svg>
              <div>
                <p className="text-xs font-semibold">{issue.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-amber-100/85">{issue.detail}</p>
              </div>
            </div>
          )}
          <div role="group" aria-label="Devices" className="space-y-2 border-b border-white/10 px-3 py-2">
            {children}
          </div>
          <MeetingOverflowSection title="Preferences">{actions}</MeetingOverflowSection>
        </section>
      )}
    </div>
  );
}
