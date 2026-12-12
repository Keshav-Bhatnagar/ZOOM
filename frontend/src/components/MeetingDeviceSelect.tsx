export function MeetingDeviceSelect({ label, kind, devices, value, onChange }: {
  label: string;
  kind: MediaDeviceKind;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (value: string) => void;
}) {
  const options = devices.filter((device) => device.kind === kind && device.deviceId && device.deviceId !== "default");
  const selectId = `device-select-${kind}`;

  return (
    <label htmlFor={selectId} className="grid min-w-0 gap-1.5 text-sm font-medium">
      {label}
      <select
        id={selectId}
        name={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 rounded-lg border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm text-white"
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
