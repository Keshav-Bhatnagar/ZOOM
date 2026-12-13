import { useId } from "react";

export function MeetingDeviceSelect({ label, kind, devices, value, onChange, compact = false }: {
  label: string;
  kind: MediaDeviceKind;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  const options = devices.filter((device) => device.kind === kind && device.deviceId && device.deviceId !== "default");
  const selectId = useId();

  return (
    <label htmlFor={selectId} className={`grid min-w-0 font-medium ${compact ? "gap-1 text-[11px] text-zinc-300" : "gap-1.5 text-sm"}`}>
      {label}
      <select
        id={selectId}
        name={`device-select-${kind}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full min-w-0 rounded-lg border border-zinc-600 bg-zinc-900 text-white focus-visible:outline-2 focus-visible:outline-blue-400 ${compact ? "h-8 px-2 text-xs" : "px-3 py-2 text-sm"}`}
      >
        <option value="">System default</option>
        {value && !options.some((device) => device.deviceId === value) && <option value={value}>Previously selected device</option>}
        {options.map((device, index) => (
          <option key={device.deviceId} value={device.deviceId}>{device.label || `${label} ${index + 1}`}</option>
        ))}
      </select>
    </label>
  );
}
