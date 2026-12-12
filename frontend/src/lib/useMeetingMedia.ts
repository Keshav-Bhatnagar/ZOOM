"use client";

import { useEffect, useState } from "react";

export function useMeetingMedia(
  kind: "audio" | "video",
  joined: boolean,
  { startEnabled = true, deviceId = "", noiseSuppression = true } = {}
) {
  const [enabledOverride, setEnabled] = useState<boolean | null>(null);
  const enabled = enabledOverride ?? startEnabled;
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  function toggle() {
    setUnavailable(false);
    setStream(null);
    setEnabled(!enabled);
  }

  useEffect(() => {
    if (!enabled || !joined) return;
    let active = true;
    let acquired: MediaStream | undefined;

    function fail() {
      if (!active) return;
      setStream(null);
      setUnavailable(true);
      setEnabled(false);
    }

    async function start() {
      try {
        const constraints: MediaTrackConstraints = {};
        if (deviceId) constraints.deviceId = { exact: deviceId };
        if (kind === "audio") constraints.noiseSuppression = noiseSuppression;
        acquired = await navigator.mediaDevices.getUserMedia({ [kind]: constraints });
        if (!active) {
          acquired.getTracks().forEach((track) => track.stop());
          return;
        }
        const track = acquired.getTracks().find((item) => item.kind === kind);
        if (!track || track.readyState === "ended") {
          fail();
          return;
        }
        track.addEventListener("ended", fail, { once: true });
        setStream(acquired);
      } catch {
        fail();
      }
    }

    void start();
    return () => {
      active = false;
      acquired?.getTracks().forEach((track) => {
        track.removeEventListener("ended", fail);
        track.stop();
      });
    };
  }, [enabled, joined, kind, deviceId, noiseSuppression]);

  const activeStream = enabled && stream?.getTracks().some((track) => track.readyState === "live") ? stream : null;
  return { enabled, stream: activeStream, unavailable, toggle };
}
