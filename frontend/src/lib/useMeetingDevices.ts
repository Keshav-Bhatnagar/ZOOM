"use client";

import { useEffect, useState } from "react";

export function useMeetingDevices(active: boolean, camera: MediaStream | null, microphone: MediaStream | null) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!active || !media?.enumerateDevices) return;
    let current = true;

    function refresh() {
      void media.enumerateDevices()
        .then((available) => {
          if (current) setDevices(available);
        })
        .catch(() => {
          if (current) setDevices([]);
        });
    }

    refresh();
    media.addEventListener("devicechange", refresh);
    return () => {
      current = false;
      media.removeEventListener("devicechange", refresh);
    };
  }, [active, camera, microphone]);

  return devices;
}
