import { Meeting, Participant, Recording } from "@/types/meeting";

export const PERSONAL_MEETING_ID = "9238462779";
export const RECORDINGS_ENABLED = process.env.NEXT_PUBLIC_ENABLE_RECORDINGS === "true";
export function hostMeetingPath(code: string, share = false) {
  return `/meeting/${code}?host=1${share ? "&share=1" : ""}`;
}

export const PERSONAL_ROOM_HOST_PATH = hostMeetingPath(PERSONAL_MEETING_ID);

function normalizeApiBase(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  const protocol = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(cleaned)
    ? "http://"
    : "https://";
  return `${protocol}${cleaned}`;
}

export const API_BASE = normalizeApiBase(
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
);

export function getMeetingWebSocketUrl(code: string): string {
  return `${API_BASE.replace(/^http/, "ws")}/ws/meetings/${code}`;
}

export type Account = { id: number; name: string; email: string };
const accountSessionKey = "meeting-center-account";

export function getAccountToken(): string | null {
  try {
    return window.sessionStorage.getItem(accountSessionKey);
  } catch {
    return null;
  }
}

function accountHeaders(): Record<string, string> {
  const token = getAccountToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = accountHeaders();
  if (options?.body) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options?.headers as Record<string, string>) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && headers.Authorization && path !== "/api/auth/signin") {
      window.sessionStorage.removeItem(accountSessionKey);
    }
    throw new Error(typeof body.detail === "string" ? body.detail : `Request failed (${res.status})`);
  }
  return res.json();
}

export async function authenticate(mode: "signin" | "signup", fields: { email: string; password: string; name?: string }) {
  const result = await request<{ token: string; account: Account }>(`/api/auth/${mode}`, {
    method: "POST",
    body: JSON.stringify(fields),
  });
  window.sessionStorage.setItem(accountSessionKey, result.token);
  return result.account;
}

export function getCurrentAccount() {
  return request<Account>("/api/auth/me", { cache: "no-store" });
}

export async function signOut() {
  const response = await fetch(`${API_BASE}/api/auth/signout`, { method: "POST", headers: accountHeaders() });
  if (!response.ok) throw new Error("Couldn’t sign out. Try again.");
  window.sessionStorage.removeItem(accountSessionKey);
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

export async function createInstantMeeting(title = "Instant Meeting") {
  const signal = AbortSignal.timeout(10_000);
  try {
    return await request<Meeting>("/api/meetings/instant", {
      method: "POST",
      body: JSON.stringify({ title }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) {
      throw new Error("The meeting server took too long to respond. Try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the meeting server. Check that it is running and try again.");
    }
    throw error;
  }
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

function participantSessionKey(code: string) {
  return `meeting-participant:${code.replace(/\D/g, "")}`;
}

export function getJoinedGuestId(code: string): number | null {
  try {
    const id = Number(window.sessionStorage.getItem(participantSessionKey(code)));
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export async function joinMeeting(code: string, displayName: string) {
  const participant = await request<Participant>(`/api/meetings/${code}/join`, {
    method: "POST",
    body: JSON.stringify({ display_name: displayName }),
  });
  try {
    window.sessionStorage.setItem(participantSessionKey(code), String(participant.id));
  } catch {
    // The current room can still use the returned participant identity.
  }
  return participant;
}

export function startMeetingAsHost(code: string) {
  return request<Participant>(`/api/meetings/${code}/start`, { method: "POST" });
}

export function getAccountPersonalRoom() {
  return request<Meeting>("/api/meetings/personal", { method: "POST" });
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
    { method: "DELETE", headers: accountHeaders() }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
}

export function admitParticipant(code: string, participantId: number) {
  return request<Participant>(
    `/api/meetings/${code}/participants/${participantId}/admit`,
    { method: "PATCH" }
  );
}

export function renameParticipant(
  code: string,
  participantId: number,
  displayName: string
) {
  return request<Participant>(
    `/api/meetings/${code}/participants/${participantId}/rename`,
    {
      method: "PATCH",
      body: JSON.stringify({ display_name: displayName }),
    }
  );
}

export async function uploadRecording(code: string, blob: Blob): Promise<Recording> {
  const formData = new FormData();
  formData.append("file", blob, `${code}.webm`);
  const res = await fetch(`${API_BASE}/api/meetings/${code}/recordings`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Upload failed (${res.status})`);
  }
  return res.json();
}
