"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("meeting-center-storage", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("meeting-center-storage", callback);
  };
}

export function useLocalCollection<T>(key: string) {
  function read() {
    try {
      return window.localStorage.getItem(key) ?? "[]";
    } catch {
      return "[]";
    }
  }

  const snapshot = useSyncExternalStore(subscribe, read, () => "[]");

  function parse(value: string): T[] {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function update(change: (current: T[]) => T[]) {
    window.localStorage.setItem(key, JSON.stringify(change(parse(read()))));
    window.dispatchEvent(new Event("meeting-center-storage"));
  }

  return [parse(snapshot), update] as const;
}
