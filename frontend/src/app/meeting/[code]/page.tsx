"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import {
  endMeeting,
  formatMeetingCode,
  getMeeting,
  getParticipants,
  joinMeeting,
  muteAllParticipants,
  removeParticipant,
} from "@/lib/api";
import { Meeting, Participant } from "@/types/meeting";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "GU";
}

function formatTimer(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function MeetingRoomContent() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const code = params.code;
  const initialName = searchParams.get("name");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [displayName, setDisplayName] = useState(initialName || "");
  const [joined, setJoined] = useState(Boolean(initialName));
  const [joining, setJoining] = useState(false);

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sidePanel, setSidePanel] = useState<"participants" | "chat" | "host-tools" | null>("participants");
  const [showReactions, setShowReactions] = useState(false);
  const [activeReaction, setActiveReaction] = useState("");
  const [hostSettings, setHostSettings] = useState({
    waitingRoom: true,
    lockMeeting: false,
    unmuteSelf: true,
    startVideo: true,
    chat: true,
    renameSelf: true,
  });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<{ sender: string; text: string }[]>([]);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getMeeting(code)
      .then((data) => {
        setMeeting(data);
        setParticipants(data.participants || []);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Meeting not found")
      );
  }, [code]);

  useEffect(() => {
    if (!joined) return;
    getParticipants(code)
      .then(setParticipants)
      .catch(() => {});
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [joined]);

  useEffect(() => {
    if (!joined) return;
    let active = true;
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setCamOn(false);
        setMicOn(false);
      });

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [joined]);

  const toggleMic = () => {
    const next = !micOn;
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicOn(next);
  };

  const toggleCam = () => {
    const next = !camOn;
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamOn(next);
  };

  const handleCopyInvite = async () => {
    const inviteUrl =
      meeting?.invite_link || `${window.location.origin}/meeting/${code}`;
    await navigator.clipboard.writeText(inviteUrl);
    setToast("Invite link copied to clipboard");
    setTimeout(() => setToast(""), 2500);
  };

  const handleLeave = async () => {
    try {
      await endMeeting(code);
    } finally {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      router.push("/");
    }
  };

  const handlePreJoin = async (e: FormEvent) => {
    e.preventDefault();
    const name = displayName.trim() || "Guest";
    setJoining(true);
    try {
      await joinMeeting(code, name);
      const [updatedMeeting, updatedParticipants] = await Promise.all([
        getMeeting(code),
        getParticipants(code),
      ]);
      setMeeting(updatedMeeting);
      setParticipants(updatedParticipants);
      setDisplayName(name);
      setJoined(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join meeting");
    } finally {
      setJoining(false);
    }
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setMessages((prev) => [
      ...prev,
      { sender: displayName || "You", text: chatInput.trim() },
    ]);
    setChatInput("");
  };

  const isHost =
    (meeting?.host?.name || "Alex Johnson").toLowerCase() ===
    (displayName || "").toLowerCase();

  const handleMuteAll = async () => {
    try {
      const updated = await muteAllParticipants(code);
      setParticipants(updated);
      setToast("All participants muted");
      setTimeout(() => setToast(""), 2000);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not mute all");
      setTimeout(() => setToast(""), 2000);
    }
  };

  const handleRemoveParticipant = async (participantId: number) => {
    try {
      await removeParticipant(code, participantId);
      setParticipants((prev) => prev.filter((p) => p.id !== participantId));
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not remove participant");
      setTimeout(() => setToast(""), 2000);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#131619] text-zinc-100">
        <p className="text-red-400">{error}</p>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="rounded-lg bg-zinc-800 px-4 py-2 text-sm hover:bg-zinc-700"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!joined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#131619] p-6 text-zinc-100">
        <form
          onSubmit={handlePreJoin}
          className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl"
        >
          <div>
            <h1 className="text-xl font-bold">
              {meeting?.title || "Join Meeting"}
            </h1>
            <p className="mt-1 font-mono text-xs text-zinc-400">
              Meeting ID: {formatMeetingCode(code)}
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-300">
              Your Display Name
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Enter your name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#0B5CFF] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={joining}
              className="rounded-lg bg-[#0B5CFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0047D1] disabled:opacity-60"
            >
              {joining ? "Joining..." : "Join Meeting"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const otherParticipants = participants.filter(
    (p) => p.display_name.toLowerCase() !== (displayName || "").toLowerCase()
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#131619] text-zinc-100">
      {/* Top Info Bar */}
      <header className="flex items-center justify-between border-b border-zinc-800 bg-[#1A1D21] px-6 py-3">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-sm font-semibold text-white">
              {meeting?.title || "Meeting Room"}
            </h1>
            <p className="font-mono text-xs text-zinc-400">
              ID: {formatMeetingCode(code)}
            </p>
          </div>
          {recording && (
            <span className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-red-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              Recording
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-md bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-300">
            {formatTimer(elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700"
          >
            Copy invite link
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-24 right-6 z-50 rounded-xl border border-emerald-500/30 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-emerald-400 shadow-lg">
          {toast}
        </div>
      )}

      {/* Main Video Grid + Side Panel */}
      <main className="flex flex-1 overflow-hidden">
        <div className="grid flex-1 auto-rows-fr gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Self-View Tile */}
          <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-[#1E2228]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${camOn ? "block" : "hidden"}`}
            />
            {!camOn && (
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#0B5CFF] text-2xl font-bold text-white">
                  {getInitials(displayName || "You")}
                </div>
              </div>
            )}
            {activeReaction && (
              <div className="absolute top-3 left-3 rounded-full bg-black/70 px-3 py-1 text-2xl shadow-lg">
                {activeReaction}
              </div>
            )}
            <div className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium">
              {displayName || "You"} (You) {!micOn && "• Muted"}
            </div>
          </div>

          {/* Other Participant Tiles */}
          {otherParticipants.map((p) => (
            <div
              key={p.id}
              className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-[#1E2228]"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-purple-600 text-2xl font-bold text-white">
                {getInitials(p.display_name)}
              </div>
              <div className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium">
                {p.display_name}
              </div>
            </div>
          ))}
        </div>

        {/* Side Panel: Participants or Chat */}
        {sidePanel && (
          <aside className="fixed inset-y-0 right-0 z-40 flex w-80 shrink-0 flex-col border-l border-zinc-800 bg-[#1A1D21] shadow-2xl md:static md:shadow-none">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <h2 className="text-sm font-semibold">
                {sidePanel === "participants"
                  ? `Participants (${participants.length || 1})`
                  : sidePanel === "host-tools"
                  ? "Host tools"
                  : "In-Meeting Chat"}
              </h2>
              <button
                type="button"
                onClick={() => setSidePanel(null)}
                className="text-xs text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {sidePanel === "participants" ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                {isHost && (
                  <div className="border-b border-zinc-800 px-4 py-2.5">
                    <button
                      type="button"
                      onClick={handleMuteAll}
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-800 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700"
                    >
                      Mute all
                    </button>
                  </div>
                )}
                <ul className="flex-1 space-y-2 overflow-y-auto p-4 text-sm">
                  {participants.length ? (
                    participants.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900/80 px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B5CFF] text-xs font-semibold">
                            {getInitials(p.display_name)}
                          </span>
                          <span className="truncate">{p.display_name}</span>
                          {p.is_muted && (
                            <span className="text-[10px] text-red-400">Muted</span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs capitalize text-zinc-400">
                            {p.role}
                          </span>
                          {isHost && p.role !== "host" && (
                            <button
                              type="button"
                              onClick={() => handleRemoveParticipant(p.id)}
                              className="rounded bg-red-600/20 px-2 py-0.5 text-[11px] font-medium text-red-400 hover:bg-red-600/35"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </li>
                    ))
                  ) : (
                    <li className="rounded-lg bg-zinc-900/80 px-3 py-2">
                      {displayName || "You"}
                    </li>
                  )}
                </ul>
              </div>
            ) : sidePanel === "host-tools" ? (
              <div className="flex-1 space-y-5 overflow-y-auto p-4 text-sm">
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
                        checked={hostSettings[key]}
                        onChange={() =>
                          setHostSettings((s) => ({ ...s, [key]: !s[key] }))
                        }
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
                      ["renameSelf", "Rename self"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={hostSettings[key]}
                        onChange={() =>
                          setHostSettings((s) => ({ ...s, [key]: !s[key] }))
                        }
                        className="h-4 w-4 accent-[#0B5CFF]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col">
                <div className="flex-1 space-y-2 overflow-y-auto p-4 text-sm">
                  {messages.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      No messages yet. Say hello!
                    </p>
                  ) : (
                    messages.map((m, i) => (
                      <div key={i} className="rounded-lg bg-zinc-900/80 p-2.5">
                        <div className="text-xs font-semibold text-[#60A5FA]">
                          {m.sender}
                        </div>
                        <div className="mt-0.5 text-zinc-200">{m.text}</div>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={handleSendChat}
                  className="flex gap-2 border-t border-zinc-800 p-3"
                >
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-[#0B5CFF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0B5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1]"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </main>

      {/* Bottom Toolbar */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#1A1D21] px-6 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMic}
            className={`rounded-xl px-4 py-2 text-xs font-medium transition ${
              micOn
                ? "bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                : "bg-red-600/85 text-white hover:bg-red-600"
            }`}
          >
            {micOn ? "Mute" : "Unmute"}
          </button>
          <button
            type="button"
            onClick={toggleCam}
            className={`rounded-xl px-4 py-2 text-xs font-medium transition ${
              camOn
                ? "bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                : "bg-red-600/85 text-white hover:bg-red-600"
            }`}
          >
            {camOn ? "Stop Video" : "Start Video"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSidePanel((p) => (p === "participants" ? null : "participants"))
            }
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              sidePanel === "participants"
                ? "bg-[#0B5CFF] text-white"
                : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            Participants ({participants.length || 1})
          </button>
          <button
            type="button"
            onClick={() => setSidePanel((p) => (p === "chat" ? null : "chat"))}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              sidePanel === "chat"
                ? "bg-[#0B5CFF] text-white"
                : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            Chat
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowReactions((r) => !r)}
              className="rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
            >
              React
            </button>
            {showReactions && (
              <div className="absolute bottom-12 left-1/2 flex -translate-x-1/2 gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 shadow-xl">
                {["👍", "👏", "❤️", "😂", "🎉"].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setActiveReaction(emoji);
                      setShowReactions(false);
                      setTimeout(() => setActiveReaction(""), 3000);
                    }}
                    className="text-lg transition hover:scale-125"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
          {isHost && (
            <button
              type="button"
              onClick={() =>
                setSidePanel((p) => (p === "host-tools" ? null : "host-tools"))
              }
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                sidePanel === "host-tools"
                  ? "bg-[#0B5CFF] text-white"
                  : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
            >
              Host tools
            </button>
          )}
          <button
            type="button"
            onClick={() => setSharingScreen((s) => !s)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              sharingScreen
                ? "bg-emerald-600 text-white"
                : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            {sharingScreen ? "Stop Share" : "Share Screen"}
          </button>
          <button
            type="button"
            onClick={() => setRecording((r) => !r)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              recording
                ? "bg-red-600/90 text-white"
                : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            {recording ? "Stop Record" : "Record"}
          </button>
        </div>

        <button
          type="button"
          onClick={handleLeave}
          className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-red-500"
        >
          Leave
        </button>
      </footer>
    </div>
  );
}

export default function MeetingRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#131619] text-zinc-400">
          Loading meeting room...
        </div>
      }
    >
      <MeetingRoomContent />
    </Suspense>
  );
}
