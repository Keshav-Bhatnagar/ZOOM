"use client";

export interface HostSettings {
  waitingRoom: boolean;
  lockMeeting: boolean;
  unmuteSelf: boolean;
  startVideo: boolean;
  chat: boolean;
  renameSelf: boolean;
}

export function HostToolsPanel({
  settings,
  onToggle,
}: {
  settings: HostSettings;
  onToggle: (key: keyof HostSettings) => void;
}) {
  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-4 text-sm">
      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Meeting controls
        </div>
        {(
          [
            ["waitingRoom", "Waiting room"],
            ["lockMeeting", "Lock meeting"],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2"
          >
            <span>{label}</span>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={() => onToggle(key)}
              className="h-4 w-4 accent-[#0B5CFF]"
            />
          </label>
        ))}
      </div>

      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Participant permissions
        </div>
        {(
          [
            ["unmuteSelf", "Unmute self"],
            ["startVideo", "Start video"],
            ["chat", "Chat"],
            ["renameSelf", "Rename self"],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2"
          >
            <span>{label}</span>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={() => onToggle(key)}
              className="h-4 w-4 accent-[#0B5CFF]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
