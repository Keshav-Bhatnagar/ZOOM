"use client";

import { useCallback, useEffect, useState } from "react";

export function useMeetingMedia(
  kind: "audio" | "video",
  joined: boolean,
  { startEnabled = true, deviceId = "", noiseSuppression = true } = {}
) {
  const [enabledOverride, setEnabled] = useState<boolean | null>(null);
  const enabled = enabledOverride ?? startEnabled;
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [failure, setFailure] = useState("");

  function toggle() {
    setUnavailable(false);
    setFailure("");
    setStream(null);
    setEnabled(!enabled);
  }

  const forceDisable = useCallback(() => {
    setStream(null);
    setEnabled(false);
  }, []);

  useEffect(() => {
    if (!enabled || !joined) return;
    let active = true;
    let acquired: MediaStream | undefined;

    function fail(reason: string) {
      if (!active) return;
      setStream(null);
      setUnavailable(true);
      setFailure(reason);
      setEnabled(false);
    }

    async function start() {
      try {
        const constraints: MediaTrackConstraints = {};
        if (deviceId) constraints.deviceId = { exact: deviceId };
        if (kind === "audio") constraints.noiseSuppression = noiseSuppression;
        if (!navigator.mediaDevices?.getUserMedia) {
          fail("Your browser can’t access media on this page. Open the meeting over HTTPS or localhost.");
          return;
        }
        acquired = await navigator.mediaDevices.getUserMedia({ [kind]: constraints });
        if (!active) {
          acquired.getTracks().forEach((track) => track.stop());
          return;
        }
        const track = acquired.getTracks().find((item) => item.kind === kind);
        if (!track || track.readyState === "ended") {
          fail("No working device was found. Select a different device and try again.");
          return;
        }
        track.addEventListener("ended", onEnded, { once: true });
        setStream(acquired);
      } catch (error) {
        const name = error instanceof DOMException ? error.name : "";
        const reasons: Record<string, string> = {
          NotAllowedError: "Device permission was denied. Allow access in the browser’s site settings, then try again.",
          NotFoundError: "No matching device was found. Connect a device or choose System default.",
          NotReadableError: "The browser couldn’t open this device. Check whether it’s disconnected or in use by another app.",
          OverconstrainedError: "The selected device is unavailable. Choose System default or another device.",
        };
        fail(reasons[name] ?? "The browser couldn’t start this device. Try another device.");
      }
    }

    function onEnded() {
      fail("The device disconnected. Reconnect it or select another device.");
    }

    void start();
    return () => {
      active = false;
      acquired?.getTracks().forEach((track) => {
        track.removeEventListener("ended", onEnded);
        track.stop();
      });
    };
  }, [enabled, joined, kind, deviceId, noiseSuppression]);

  const activeStream = enabled && stream?.getTracks().some((track) => track.readyState === "live") ? stream : null;
  return { enabled, stream: activeStream, unavailable, failure, toggle, forceDisable };
}
