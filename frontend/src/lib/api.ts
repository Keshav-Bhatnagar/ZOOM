import { Meeting, Participant } from "@/types/meeting";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export function formatMeetingCode(code: string): string {
  const digits = code.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 11) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  }
  return code;
}

export function createInstantMeeting(title = "Instant Meeting") {
  return request<Meeting>("/api/meetings/instant", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export function scheduleMeeting(payload: {
  title: string;
  description?: string;
  scheduled_at: string;
  duration_minutes: number;
}) {
  return request<Meeting>("/api/meetings/schedule", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getUpcomingMeetings(signal?: AbortSignal) {
  return request<Meeting[]>("/api/meetings/upcoming", { signal, cache: "no-store" });
}

export function getRecentMeetings(signal?: AbortSignal) {
  return request<Meeting[]>("/api/meetings/recent", { signal, cache: "no-store" });
}

export function getMeeting(code: string) {
  return request<Meeting>(`/api/meetings/${code}`);
}

export function joinMeeting(code: string, displayName: string) {
  return request<Participant>(`/api/meetings/${code}/join`, {
    method: "POST",
    body: JSON.stringify({ display_name: displayName }),
  });
}

export function getParticipants(code: string) {
  return request<Participant[]>(`/api/meetings/${code}/participants`);
}

export function endMeeting(code: string) {
  return request<Meeting>(`/api/meetings/${code}/end`, {
    method: "POST",
  });
}

export function muteAllParticipants(code: string) {
  return request<Participant[]>(`/api/meetings/${code}/mute-all`, {
    method: "PATCH",
  });
}

export async function removeParticipant(code: string, participantId: number) {
  const res = await fetch(
    `${API_BASE}/api/meetings/${code}/participants/${participantId}`,
    { method: "DELETE" }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
}
