"use client";

import { useEffect, useState } from "react";

const storageKey = "meeting-room-preferences";

export const reactionTones = ["", "🏻", "🏼", "🏽", "🏾", "🏿"] as const;

const defaults = {
  cameraOffOnJoin: false,
  muteOnJoin: false,
  mirrorVideo: false,
  softenPreview: false,
  noiseSuppression: true,
  animateReactions: true,
  reactionsByToolbar: false,
  chatAvatars: false,
  reactionTone: "" as typeof reactionTones[number],
};

export type MeetingPreferences = typeof defaults;

export function useMeetingPreferences() {
  const [preferences, setPreferences] = useState(defaults);
  const [initialPreferences, setInitialPreferences] = useState<MeetingPreferences | null>(null);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let saved = defaults;
      try {
        saved = { ...defaults, ...JSON.parse(window.localStorage.getItem(storageKey) ?? "{}") };
      } catch {
        // A blocked or unreadable preference store uses the defaults.
      }
      setInitialPreferences(saved);
      setPreferences(saved);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function update(change: Partial<MeetingPreferences>) {
    const next = { ...preferences, ...change };
    setPreferences(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setSaveError("");
    } catch {
      setSaveError("Preferences could only be applied to this meeting.");
    }
  }

  return { preferences, initialPreferences, saveError, update };
}
