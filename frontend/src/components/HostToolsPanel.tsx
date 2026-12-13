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
  displayName,
  onRename,
  renaming,
}: {
  settings: HostSettings;
  onToggle: (key: keyof HostSettings) => void;
  displayName: string;
  onRename?: (name: string) => void;
  renaming: boolean;
}) {
  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-4 text-sm">
      {onRename && (
        <form
          key={displayName}
          onSubmit={(event) => {
            event.preventDefault();
            onRename(String(new FormData(event.currentTarget).get("displayName") ?? ""));
          }}
          className="grid gap-2"
        >
          <label htmlFor="host-display-name" className="text-xs font-semibold text-zinc-300">Rename yourself</label>
          <input id="host-display-name" name="displayName" defaultValue={displayName} required maxLength={100} className="min-w-0 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-base text-white md:text-sm" />
          <button type="submit" disabled={renaming} className="justify-self-start rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-60">
            {renaming ? "Saving…" : "Save name"}
          </button>
        </form>
      )}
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
            ["renameSelf", "Allow participants to rename themselves"],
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
