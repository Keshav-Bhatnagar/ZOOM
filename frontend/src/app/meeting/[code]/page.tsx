"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { HostToolsPanel, type HostSettings } from "@/components/HostToolsPanel";
import { AnnotationOp, ScreenShareStage } from "@/components/ScreenShareStage";
import { WhiteboardModal } from "@/components/WhiteboardModal";
import {
  extractMeetingTakeaways,
  formatTakeawaysText,
  normalizeTranscriptText,
  type TranscriptEntry,
} from "@/lib/meetingNlp";
import { useWebRTC } from "@/lib/useWebRTC";
import {
  admitParticipant,
  clearHostToken,
  endMeeting,
  formatMeetingCode,
  getHostToken,
  getMeeting,
  getMeetingWebSocketUrl,
  getParticipants,
  joinMeeting,
  getJoinedGuestId,
  startMeetingAsHost,
  getAccountToken,
  getCurrentAccount,
  RECORDINGS_ENABLED,
  muteAllParticipants,
  removeParticipant,
  renameParticipant,
  uploadRecording,
} from "@/lib/api";
import { Meeting, Participant } from "@/types/meeting";
import { MeetingCameraPreview } from "@/components/MeetingCameraPreview";
import { MeetingDeviceSelect } from "@/components/MeetingDeviceSelect";
import { MeetingMediaControl } from "@/components/MeetingMediaControl";
import { MeetingOverflowAction, MeetingOverflowSection } from "@/components/MeetingOverflowMenu";
import { MeetingSettings, type SettingsSection } from "@/components/MeetingSettings";
import { useMeetingDevices } from "@/lib/useMeetingDevices";
import { useMeetingCaptions } from "@/lib/useMeetingCaptions";
import { useMeetingMedia } from "@/lib/useMeetingMedia";
import { useMeetingPreferences } from "@/lib/useMeetingPreferences";

const reactions = [
  { emoji: "👍", label: "Thumbs up" },
  { emoji: "👏", label: "Clap" },
  { emoji: "❤️", label: "Heart" },
  { emoji: "😂", label: "Laugh" },
  { emoji: "🎉", label: "Celebrate" },
];

const reactionDurationMs = 2600;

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
  const initialName = searchParams.get("name")?.trim();
  const startSharing = searchParams.get("share") === "1";
  const screenStreamRef = useRef<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [meetingLoaded, setMeetingLoaded] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [displayName, setDisplayName] = useState(initialName || "");
  const [joined, setJoined] = useState(Boolean(initialName));
  const [joining, setJoining] = useState(false);

  const { preferences, initialPreferences, update, saveError } = useMeetingPreferences();
  const [settingsSection, setSettingsSection] = useState<SettingsSection | null>(null);
  const [cameraId, setCameraId] = useState("");
  const [microphoneId, setMicrophoneId] = useState("");
  const [speakerId, setSpeakerId] = useState("");
  const [selfParticipantId, setSelfParticipantId] = useState<number | null>(null);
  const myParticipantRecord = participants.find((p) => p.id === selfParticipantId && !p.left_at);
  const isHostValue = myParticipantRecord?.role === "host";
  const isWaitingGuestValue =
    !isHostValue &&
    joined &&
    (!meetingLoaded || myParticipantRecord?.status !== "admitted");
  const isHost = isHostValue;
  const isWaitingGuest = isWaitingGuestValue;

  const mediaReady = joined && meetingLoaded && !isWaitingGuestValue && initialPreferences !== null;
  const microphone = useMeetingMedia("audio", mediaReady, {
    startEnabled: initialPreferences !== null && !initialPreferences.muteOnJoin,
    deviceId: microphoneId,
    noiseSuppression: preferences.noiseSuppression,
  });
  const camera = useMeetingMedia("video", mediaReady, {
    startEnabled: initialPreferences !== null && !initialPreferences.cameraOffOnJoin,
    deviceId: cameraId,
  });
  const devices = useMeetingDevices(mediaReady, camera.stream, microphone.stream);
  const micOn = microphone.enabled;
  const camOn = camera.enabled;
  const [sharingScreen, setSharingScreen] = useState(false);
  const [sidePanel, setSidePanel] = useState<"participants" | "chat" | "host-tools" | "notes" | null>(null);
  const [notesText, setNotesText] = useState("");
  const [notesTab, setNotesTab] = useState<"notes" | "takeaways">("notes");
  const [captionsOn, setCaptionsOn] = useState(false);
  const [captionLang, setCaptionLang] = useState<"en-US" | "hi-IN" | "en-IN">("en-US");
  const [captionText, setCaptionText] = useState("");
  const [captionSpeaker, setCaptionSpeaker] = useState("");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [statusBanner, setStatusBanner] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [signalingFailed, setSignalingFailed] = useState(false);
  const remoteAudioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());
  const [editingSelfName, setEditingSelfName] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [remoteRecordingBy, setRemoteRecordingBy] = useState<string | null>(null);
  const [remoteBoardShare, setRemoteBoardShare] = useState<{
    sharerId: string;
    sharerName: string;
  } | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const [sharingMode, setSharingMode] = useState<"screen" | "board" | null>(null);
  const [shareAudio, setShareAudio] = useState(true);
  const sharePickerOpen = useRef(false);
  const [sharePrompt, setSharePrompt] = useState(startSharing);
  const [allowParticipantAnnotate, setAllowParticipantAnnotate] = useState(false);
  const annotateSenderIdRef = useRef<string>("");
  const remoteAnnotateHandlerRef = useRef<((op: AnnotationOp) => void) | null>(null);
  const { remoteStreams, handleSignal, announceReady, sendBye, reconnectMedia } = useWebRTC(
    wsRef,
    screenStream ?? camera.stream,
    microphone.stream,
    joined && meetingLoaded && !isWaitingGuestValue,
    displayName || "Guest",
    Boolean(screenStream) || camOn,
    micOn,
    Boolean(screenStream)
  );
  const handleSignalRef = useRef(handleSignal);
  const announceReadyRef = useRef(announceReady);
  const myParticipantIdRef = useRef<number | undefined>(undefined);
  const isWaitingGuestRef = useRef(isWaitingGuestValue);
  const isHostRef = useRef(isHostValue);
  const micForceDisableRef = useRef(microphone.forceDisable);
  const camForceDisableRef = useRef(camera.forceDisable);
  const sendByeRef = useRef(sendBye);

  const myParticipantId = myParticipantRecord?.id;

  useEffect(() => {
    if (!annotateSenderIdRef.current) {
      annotateSenderIdRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  const registerRemoteAnnotateHandler = useCallback(
    (handler: ((op: AnnotationOp) => void) | null) => {
      remoteAnnotateHandlerRef.current = handler;
    },
    []
  );

  const emitAnnotationOp = useCallback((op: AnnotationOp) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "annotate-op",
          senderId: annotateSenderIdRef.current,
          op,
        })
      );
    }
  }, []);

  useEffect(() => {
    handleSignalRef.current = handleSignal;
    announceReadyRef.current = announceReady;
    myParticipantIdRef.current = myParticipantId;
    isWaitingGuestRef.current = isWaitingGuestValue;
    isHostRef.current = isHostValue;
    micForceDisableRef.current = microphone.forceDisable;
    camForceDisableRef.current = camera.forceDisable;
    sendByeRef.current = sendBye;
  }, [
    handleSignal,
    announceReady,
    myParticipantId,
    isWaitingGuestValue,
    isHostValue,
    microphone.forceDisable,
    camera.forceDisable,
    sendBye,
  ]);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [activePopover, setActivePopover] = useState<
    | "info"
    | "notes"
    | "view"
    | "more"
    | "react"
    | "share"
    | "audio"
    | "video"
    | "participants-more"
    | null
  >(null);
  const [viewMode, setViewMode] = useState<"speaker" | "gallery">("gallery");
  const [hideSelfView, setHideSelfView] = useState(false);
  const [hideNonVideo, setHideNonVideo] = useState(false);
  const [activeReaction, setActiveReaction] = useState<{
    id: number;
    emoji: string;
    label: string;
    sender?: string;
  } | null>(null);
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

  const toggleParticipantAnnotate = useCallback(() => {
    const next = !allowParticipantAnnotate;
    setAllowParticipantAnnotate(next);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "annotate-permission", allow: next })
      );
    }
    setToast(
      next
        ? "Participants can now annotate on your screen"
        : "Participant annotation disabled"
    );
    setTimeout(() => setToast(""), 2500);
  }, [allowParticipantAnnotate, setToast]);

  const cameraSelection = { value: cameraId, onChange: setCameraId };
  const microphoneSelection = { value: microphoneId, onChange: setMicrophoneId };
  const speakerSelection = { value: speakerId, onChange: setSpeakerId };

  const toggleHostSetting = useCallback(
    (key: keyof HostSettings) => {
      const next: HostSettings = { ...hostSettings, [key]: !hostSettings[key] };
      setHostSettings(next);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "host-settings", settings: next })
        );
      }
      if (key === "unmuteSelf" && !next.unmuteSelf) {
        setToast("Participants can no longer unmute themselves");
        setTimeout(() => setToast(""), 2500);
      } else if (key === "startVideo" && !next.startVideo) {
        setToast("Participant video disabled by host");
        setTimeout(() => setToast(""), 2500);
      } else if (key === "renameSelf" && !next.renameSelf) {
        setToast("Participants can no longer rename themselves");
        setTimeout(() => setToast(""), 2500);
      }
    },
    [hostSettings, setToast]
  );

  const handleToggleMic = useCallback(() => {
    if (!isHost && !micOn && !hostSettings.unmuteSelf) {
      setToast("Host disabled unmuting");
      setTimeout(() => setToast(""), 2500);
      return;
    }
    microphone.toggle();
  }, [hostSettings.unmuteSelf, isHost, micOn, microphone, setToast]);

  const handleToggleCam = useCallback(() => {
    if (!isHost && !camOn && !hostSettings.startVideo) {
      setToast("Host disabled starting video");
      setTimeout(() => setToast(""), 2500);
      return;
    }
    camera.toggle();
  }, [camOn, camera, hostSettings.startVideo, isHost, setToast]);

  function openSettings(section: SettingsSection) {
    setActivePopover(null);
    setSettingsSection(section);
  }

  function reactionEmoji(emoji: string) {
    return emoji === "👍" || emoji === "👏" ? emoji + preferences.reactionTone : emoji;
  }

  useEffect(() => {
    function closeOnEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActivePopover(null);
        setEndConfirmOpen(false);
      }
    }
    function closeOnOutside(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      if (target && !target.closest("[data-popover-root]")) {
        setActivePopover(null);
      }
    }
    document.addEventListener("keydown", closeOnEsc);
    document.addEventListener("mousedown", closeOnOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEsc);
      document.removeEventListener("mousedown", closeOnOutside);
    };
  }, []);

  useEffect(() => {
    if (!activeReaction) return;
    const timer = window.setTimeout(() => {
      setActiveReaction((current) => current === activeReaction ? null : current);
    }, reactionDurationMs);
    return () => window.clearTimeout(timer);
  }, [activeReaction]);

  useEffect(() => {
    let active = true;

    async function loadMeeting() {
      try {
        const savedHostToken = getHostToken(code);
        const [room, account] = await Promise.all([
          getMeeting(code),
          getAccountToken() ? getCurrentAccount().catch(() => null) : Promise.resolve(null),
        ]);
        let data = room;
        if (!active) return;

        const isSignedInOwner = account !== null && account.id === data.host_id;
        const canEnterWithHostToken = Boolean(savedHostToken) && !initialName;
        let enteredAsHost = false;

        if (isSignedInOwner || canEnterWithHostToken) {
          try {
            const host = await startMeetingAsHost(code);
            if (!active) return;
            setSelfParticipantId(host.id);
            setDisplayName(host.display_name);
            setJoined(true);
            enteredAsHost = true;
            data = await getMeeting(code);
          } catch (startErr) {
            clearHostToken(code);
            if (isSignedInOwner) {
              throw startErr;
            }
          }
        }

        if (!enteredAsHost && (account || initialName) && data.status !== "ended") {
          const savedId = getJoinedGuestId(code);
          const savedGuest = data.participants.find((p) =>
            p.id === savedId && p.role === "guest" && !p.left_at &&
            (account ? p.user_id === account.id : !p.user_id && p.display_name === initialName)
          );
          const guest = savedGuest ?? await joinMeeting(code, account?.name ?? initialName ?? "Guest");
          if (!active) return;
          setSelfParticipantId(guest.id);
          setDisplayName(guest.display_name);
          setJoined(true);
          if (!savedGuest) data = await getMeeting(code);
        }
        if (!active) return;
        if (!enteredAsHost && data.status === "ended") {
          setError("This meeting has already ended");
          return;
        }

        setMeeting(data);
        setParticipants(data.participants || []);
        setMeetingLoaded(true);
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : "Meeting not found");
      }
    }

    void loadMeeting();
    return () => { active = false; };
  }, [code, initialName]);

  useEffect(() => {
    if (!joined || !meetingLoaded) return;
    getParticipants(code)
      .then(setParticipants)
      .catch(() => {});
  }, [code, joined, meetingLoaded]);

  useEffect(() => {
    if (!joined) return;
    const t = window.setTimeout(() => {
      const saved = localStorage.getItem(`meeting_notes_${code}`);
      if (saved) setNotesText(saved);
    }, 0);
    return () => window.clearTimeout(t);
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    localStorage.setItem(`meeting_notes_${code}`, notesText);
  }, [code, joined, notesText]);

  const handleDownloadNotes = () => {
    const blob = new Blob([notesText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meeting-${code}-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const recognition = useMeetingCaptions({
    enabled: mediaReady && captionsOn,
    track: microphone.stream?.getAudioTracks()[0] ?? null,
    useSystemMicrophone: microphoneId === "",
    microphoneHasSignal: isSpeaking,
    language: captionLang,
    onResult: (raw, isFinal) => {
      const normalized = normalizeTranscriptText(raw);
      if (!normalized) return;
      const speaker = displayName || "You";
      setCaptionText(normalized);
      setCaptionSpeaker(speaker);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "caption",
            senderId: annotateSenderIdRef.current,
            sender: speaker,
            rawText: raw,
            text: normalized,
            isFinal,
            lang: captionLang,
          })
        );
      }
      if (isFinal) {
        const timestamp = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        setTranscript((prev) => [
          ...prev.slice(-199),
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            sender: speaker,
            rawText: raw,
            text: normalized,
            timestamp,
            lang: captionLang,
          },
        ]);
      }
    },
  });

  function toggleCaptions() {
    setCaptionText("");
    setCaptionSpeaker("");
    setCaptionsOn((current) => !current);
  }

  useEffect(() => {
    if (!captionText) return;
    const t = window.setTimeout(() => {
      setCaptionText("");
      setCaptionSpeaker("");
    }, 5500);
    return () => window.clearTimeout(t);
  }, [captionText]);

  useEffect(() => {
    if (!joined || !micOn) return;
    const activeStream = microphone.stream;
    if (!activeStream || activeStream.getAudioTracks().length === 0) return;

    let rafId = 0;
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(activeStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        setIsSpeaking(avg > 15);
        rafId = requestAnimationFrame(checkVolume);
      };
      checkVolume();
    } catch {
      // ignore if AudioContext is blocked
    }
    return () => {
      cancelAnimationFrame(rafId);
      ctx?.close().catch(() => {});
    };
  }, [joined, micOn, microphone.stream]);

  useEffect(() => {
    if (!joined || !meetingLoaded) return;
    let disposed = false;
    const ws = new WebSocket(getMeetingWebSocketUrl(code));
    wsRef.current = ws;

    ws.onopen = () => {
      if (disposed) {
        ws.close();
        return;
      }
      setSignalingFailed(false);
      if (myParticipantIdRef.current) {
        ws.send(
          JSON.stringify({
            type: "register-participant",
            participantId: myParticipantIdRef.current,
            accountToken: getAccountToken(),
            hostToken: getHostToken(code),
          })
        );
      }
      ws.send(JSON.stringify({ type: "participant-joined" }));
      if (!isWaitingGuestRef.current) {
        announceReadyRef.current();
      }
    };

    ws.onerror = ws.onclose = () => {
      if (!disposed) setSignalingFailed(true);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type?.startsWith("webrtc-") || msg.type === "media-state") {
          handleSignalRef.current(msg);
        } else if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (msg.type === "meeting-ended") {
          router.push("/");
        } else if (
          msg.type === "annotate-op" &&
          msg.op &&
          msg.senderId !== annotateSenderIdRef.current
        ) {
          remoteAnnotateHandlerRef.current?.(msg.op as AnnotationOp);
        } else if (
          msg.type === "annotate-permission" &&
          typeof msg.allow === "boolean"
        ) {
          setAllowParticipantAnnotate(msg.allow);
        } else if (msg.type === "host-settings" && msg.settings) {
          if (!isHostRef.current) {
            const incoming = msg.settings as HostSettings;
            setHostSettings(incoming);
            if (!incoming.unmuteSelf) {
              micForceDisableRef.current();
            }
            if (!incoming.startVideo) {
              camForceDisableRef.current();
            }
            if (!incoming.renameSelf) {
              setEditingSelfName(false);
            }
          }
        } else if (
          msg.type === "caption" &&
          msg.senderId !== annotateSenderIdRef.current &&
          msg.text
        ) {
          const speaker = typeof msg.sender === "string" && msg.sender ? msg.sender : "Participant";
          const normalized = normalizeTranscriptText(String(msg.text));
          if (normalized) {
            setCaptionText(normalized);
            setCaptionSpeaker(speaker);
            if (msg.isFinal) {
              const timestamp = new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });
              setTranscript((prev) => [
                ...prev.slice(-199),
                {
                  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  sender: speaker,
                  rawText: String(msg.rawText || msg.text),
                  text: normalized,
                  timestamp,
                  lang: String(msg.lang || "en-US"),
                },
              ]);
            }
          }
        } else if (
          msg.type === "reaction" &&
          msg.senderId !== annotateSenderIdRef.current &&
          msg.emoji
        ) {
          setActiveReaction({
            id: Date.now(),
            emoji: String(msg.emoji),
            label: String(msg.label || "Reaction"),
            sender: typeof msg.sender === "string" ? msg.sender : undefined,
          });
        } else if (
          RECORDINGS_ENABLED && msg.type === "recording-state" &&
          msg.senderId !== annotateSenderIdRef.current
        ) {
          const recorderName = typeof msg.by === "string" && msg.by ? msg.by : "Host";
          setRemoteRecordingBy(msg.active ? recorderName : null);
          setToast(
            msg.active
              ? `${recorderName} started recording this meeting`
              : `${recorderName} stopped recording`
          );
          setTimeout(() => setToast(""), 4000);
        } else if (
          msg.type === "whiteboard-state" &&
          msg.sharerId !== annotateSenderIdRef.current
        ) {
          setRemoteBoardShare(
            msg.active
              ? {
                  sharerId: String(msg.sharerId || ""),
                  sharerName: String(msg.sharerName || "Participant"),
                }
              : null
          );
        } else if (msg.type === "ask-all-unmute") {
          if (!isHostRef.current) {
            setToast("Host is asking you to unmute your microphone");
            setTimeout(() => setToast(""), 3500);
          }
        } else if (msg.type === "mute-all") {
          if (!isHostRef.current) {
            micForceDisableRef.current();
            setToast("Host muted all participants");
            setTimeout(() => setToast(""), 2500);
          }
          getParticipants(code).then(setParticipants).catch(() => {});
        } else if (msg.type === "participant-removed") {
          if (
            typeof msg.participantId === "number" &&
            msg.participantId === myParticipantIdRef.current
          ) {
            sendByeRef.current();
            router.push("/");
            return;
          }
          getParticipants(code).then(setParticipants).catch(() => {});
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-joined" ||
          msg.type === "participant-renamed"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      disposed = true;
      if (ws.readyState < WebSocket.CLOSING) {
        ws.close();
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, [code, joined, meetingLoaded, router]);

  useEffect(() => {
    if (joined && meetingLoaded && !isWaitingGuestValue) {
      announceReadyRef.current();
    }
  }, [joined, meetingLoaded, isWaitingGuestValue]);

  useEffect(() => {
    for (const audio of remoteAudioRefs.current.values()) {
      void audio.setSinkId?.(speakerId).catch(() => {});
    }
  }, [speakerId]);

  useEffect(() => {
    if (!joined || !myParticipantId) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "register-participant",
          participantId: myParticipantId,
          accountToken: getAccountToken(),
          hostToken: getHostToken(code),
        })
      );
    }
  }, [code, joined, myParticipantId]);

  useEffect(() => {
    if (!joined) return;
    const poll = setInterval(() => {
      getParticipants(code).then(setParticipants).catch(() => {});
    }, 15000);
    return () => clearInterval(poll);
  }, [code, joined]);

  useEffect(() => {
    if (!joined || !isHost) return;
    let hideTimer = 0;
    const showTimer = window.setTimeout(() => {
      setStatusBanner("You are host now.");
      hideTimer = window.setTimeout(() => setStatusBanner(""), 4000);
    }, 0);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [joined, isHost]);

  useEffect(() => {
    if (!joined) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [joined]);

  useEffect(() => {
    if (!joined || (!screenStream && sharingMode !== "board")) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "annotate-permission",
          allow: allowParticipantAnnotate,
        })
      );
    }
  }, [allowParticipantAnnotate, joined, remoteStreams.length, screenStream, sharingMode]);

  useEffect(() => {
    if (!joined || !isHost) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "host-settings", settings: hostSettings })
      );
    }
  }, [hostSettings, isHost, joined, participants.length, remoteStreams.length]);

  useEffect(() => {
    if (!joined) return;
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
    if (sharingMode === "board") {
      wsRef.current.send(
        JSON.stringify({
          type: "whiteboard-state",
          active: true,
          sharerId: annotateSenderIdRef.current,
          sharerName: displayName || "Host",
        })
      );
    }
    if (recording) {
      wsRef.current.send(
        JSON.stringify({
          type: "recording-state",
          active: true,
          by: displayName || "Host",
          senderId: annotateSenderIdRef.current,
        })
      );
    }
  }, [displayName, joined, participants.length, recording, remoteStreams.length, sharingMode]);

  const stopScreenShare = useCallback((showNotice = true) => {
    const activeStream = screenStreamRef.current;
    if (activeStream) {
      activeStream.getTracks().forEach((track: MediaStreamTrack) => {
        track.onended = null;
        track.stop();
      });
      screenStreamRef.current = null;
    }
    setScreenStream(null);
    setSharingScreen(false);
    setSharingMode(null);
    setAllowParticipantAnnotate(false);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "annotate-permission", allow: false })
      );
      wsRef.current.send(
        JSON.stringify({
          type: "whiteboard-state",
          active: false,
          sharerId: annotateSenderIdRef.current,
        })
      );
    }
    if (showNotice) {
      setToast("Screen sharing stopped");
      setTimeout(() => setToast(""), 2000);
    }
  }, [setToast]);

  useEffect(() => {
    return () => {
      sharePickerOpen.current = false;
      const activeStream = screenStreamRef.current;
      if (activeStream) {
        activeStream.getTracks().forEach((track: MediaStreamTrack) => {
          track.onended = null;
          track.stop();
        });
        screenStreamRef.current = null;
      }
    };
  }, []);

  const toggleShareScreen = async () => {
    setActivePopover(null);
    setSharePrompt(false);
    if (sharingScreen || screenStreamRef.current || sharingMode) {
      stopScreenShare();
      return;
    }
    if (sharePickerOpen.current) return;
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setToast("This browser cannot share a screen. You can still share a whiteboard.");
      setTimeout(() => setToast(""), 3500);
      return;
    }
    sharePickerOpen.current = true;
    try {
      type FocusController = { setFocusBehavior?: (behavior: "no-focus-change") => void };
      const CaptureController = (window as Window & { CaptureController?: new () => FocusController }).CaptureController;
      const controller = CaptureController ? new CaptureController() : undefined;
      controller?.setFocusBehavior?.("no-focus-change");
      const options: DisplayMediaStreamOptions & { controller?: FocusController } = {
        video: true,
        audio: shareAudio,
      };
      if (controller) options.controller = controller;
      const stream = await navigator.mediaDevices.getDisplayMedia(options);
      if (!sharePickerOpen.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      screenStreamRef.current = stream;
      setScreenStream(stream);
      setSharingMode("screen");
      setSharingScreen(true);
      setSidePanel(null);
      const handleStreamEnded = () => {
        stopScreenShare();
      };
      stream.getVideoTracks().forEach((track) => {
        track.onended = handleStreamEnded;
      });
      stream.addEventListener("inactive", handleStreamEnded, { once: true });
    } catch {
      setToast("Screen share cancelled or not permitted");
      setTimeout(() => setToast(""), 2500);
    } finally {
      sharePickerOpen.current = false;
    }
  };

  const startBoardShare = () => {
    if (sharePickerOpen.current) return;
    setActivePopover(null);
    setSharePrompt(false);
    stopScreenShare(false);
    setSharingMode("board");
    setSharingScreen(true);
    setSidePanel(null);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "whiteboard-state",
          active: true,
          sharerId: annotateSenderIdRef.current,
          sharerName: displayName || "Host",
        })
      );
    }
  };

  const toggleRecording = () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "recording-state",
            active: false,
            by: displayName || "Host",
            senderId: annotateSenderIdRef.current,
          })
        );
      }
      return;
    }

    const tracks: MediaStreamTrack[] = [];
    if (screenStreamRef.current) {
      tracks.push(...screenStreamRef.current.getTracks());
    } else if (camera.stream) {
      tracks.push(...camera.stream.getTracks());
    }
    if (microphone.stream) {
      tracks.push(...microphone.stream.getAudioTracks());
    }

    if (tracks.length === 0) {
      setToast("No active camera, mic, or screen stream to record");
      setTimeout(() => setToast(""), 2500);
      return;
    }

    try {
      const combined = new MediaStream(tracks);
      const recorder = new MediaRecorder(combined, { mimeType: "video/webm" });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "video/webm" });
        try {
          await uploadRecording(code, blob);
          setToast("Recording saved to server");
        } catch {
          setToast("Could not upload recording");
        }
        setTimeout(() => setToast(""), 3000);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "recording-state",
            active: true,
            by: displayName || "Host",
            senderId: annotateSenderIdRef.current,
          })
        );
      }
    } catch {
      setToast("Recording not supported in this browser");
      setTimeout(() => setToast(""), 2500);
    }
  };

  const handleCopyInvite = async () => {
    const inviteUrl = new URL(`/meeting/${code}`, window.location.origin).href;
    await navigator.clipboard.writeText(inviteUrl);
    setToast("Invite link copied to clipboard");
    setTimeout(() => setToast(""), 2500);
  };

  const handleLeave = async (endForAll = false) => {
    try {
      sendBye();
      if (endForAll && isHost) {
        await endMeeting(code);
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "meeting-ended" }));
        }
      }
    } finally {
      stopScreenShare(false);
      camera.stream?.getTracks().forEach((track) => track.stop());
      microphone.stream?.getTracks().forEach((track) => track.stop());
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      router.push("/");
    }
  };

  const handlePreJoin = async (e: FormEvent) => {
    e.preventDefault();
    const name = displayName.trim() || "Guest";
    setJoining(true);
    try {
      const participant = await joinMeeting(code, name);
      const [updatedMeeting, updatedParticipants] = await Promise.all([
        getMeeting(code),
        getParticipants(code),
      ]);
      setMeeting(updatedMeeting);
      setParticipants(updatedParticipants);
      setSelfParticipantId(participant.id);
      setDisplayName(participant.display_name);
      setJoined(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join meeting");
    } finally {
      setJoining(false);
    }
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!isHost && !hostSettings.chat) {
      setToast("Chat disabled by host");
      setTimeout(() => setToast(""), 2000);
      return;
    }
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    const sender = displayName || "You";
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "chat", sender, text }));
    } else {
      setMessages((prev) => [...prev, { sender, text }]);
    }
    setChatInput("");
  };

  const handleMuteAll = async () => {
    try {
      const updated = await muteAllParticipants(code);
      setParticipants(updated);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "mute-all" }));
      }
      setToast("All participants muted");
      setTimeout(() => setToast(""), 2000);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not mute all");
      setTimeout(() => setToast(""), 2000);
    }
  };

  const handleAdmitParticipant = async (participantId: number) => {
    try {
      const updated = await admitParticipant(code, participantId);
      setParticipants((prev) =>
        prev.map((p) => (p.id === participantId ? updated : p))
      );
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "participant-admitted", participantId }));
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not admit participant");
      setTimeout(() => setToast(""), 2000);
    }
  };

  const handleRemoveParticipant = async (participantId: number) => {
    try {
      await removeParticipant(code, participantId);
      setParticipants((prev) => prev.filter((p) => p.id !== participantId));
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "participant-removed", participantId })
        );
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not remove participant");
      setTimeout(() => setToast(""), 2000);
    }
  };

  const handleRenameSelf = async (name: string) => {
    if (!myParticipantId || renaming) return;
    if (!isHost && !hostSettings.renameSelf) {
      setEditingSelfName(false);
      setToast("Host disabled renaming");
      setTimeout(() => setToast(""), 2500);
      return;
    }
    const nextName = name.trim();
    if (!nextName || nextName === displayName) return;
    setRenaming(true);
    try {
      const updated = await renameParticipant(code, myParticipantId, nextName);
      setSelfParticipantId(updated.id);
      setDisplayName(updated.display_name);
      setParticipants((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      setEditingSelfName(false);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "participant-renamed",
            participantId: updated.id,
            displayName: updated.display_name,
          })
        );
      }
      setToast(`Renamed to ${updated.display_name}`);
      setTimeout(() => setToast(""), 2000);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not rename");
      setTimeout(() => setToast(""), 2000);
    } finally {
      setRenaming(false);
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

  if (!meetingLoaded) {
    return <div role="status" className="grid min-h-48 flex-1 place-items-center bg-[#131619] text-zinc-300">Loading meeting…</div>;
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
            <label htmlFor="prejoin-display-name" className="mb-1.5 block text-sm font-medium text-zinc-300">
              Your Display Name
            </label>
            <input
              id="prejoin-display-name"
              name="displayName"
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

  const waitingParticipants = participants.filter((p) => !p.left_at && p.status === "waiting");
  const admittedParticipants = participants.filter((p) => !p.left_at && p.status !== "waiting");

  if (isWaitingGuest) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#131619] p-6 text-zinc-100">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0B5CFF]/20 text-2xl text-[#0B5CFF]">
            ⏳
          </div>
          <h1 className="text-xl font-bold">
            Please wait, the meeting host will let you in soon.
          </h1>
          <p className="text-sm text-zinc-400">
            {meeting?.title || "Zoom Meeting"} • ID: {formatMeetingCode(code)}
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-2 rounded-lg border border-zinc-700 px-5 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            Leave Waiting Room
          </button>
        </div>
      </div>
    );
  }

  const otherParticipants = admittedParticipants.filter(
    (p) => p.id !== myParticipantId
  );
  const activeRemoteShare =
    !screenStream && sharingMode !== "board"
      ? remoteStreams.find(
          (r) =>
            r.sharingScreen &&
            admittedParticipants.some(
              (p) => p.display_name.toLowerCase() === r.name.toLowerCase()
            )
        )
      : undefined;
  const waitingForAudio = otherParticipants.length > 0 && (
    remoteStreams.length === 0 ||
    remoteStreams.some(({ micOn: remoteMicOn, stream }) =>
      remoteMicOn && stream.getAudioTracks().every((track) => track.muted || track.readyState !== "live")
    )
  );

  const reaction = activeReaction && (
    <div
      key={activeReaction.id}
      className={`flex flex-col items-center gap-1 ${preferences.animateReactions ? "motion-safe:animate-[meeting-reaction-rise_var(--reaction-duration)_ease-out_both]" : ""}`}
      style={{ "--reaction-duration": `${reactionDurationMs}ms` } as React.CSSProperties}
    >
      <span className="flex size-20 items-center justify-center rounded-full bg-black/60 text-5xl shadow-xl">
        <span aria-hidden="true">{activeReaction.emoji}</span>
        <span className="sr-only">{activeReaction.label} reaction</span>
      </span>
      {activeReaction.sender && (
        <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-white shadow">
          {activeReaction.sender}
        </span>
      )}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-[#0c0d0f] text-zinc-100">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      {/* Compact Zoom Top Info Bar */}
      <header className="relative flex h-9 shrink-0 items-center justify-between bg-[#0c0d0f] px-3">
        <div className="relative flex items-center gap-2" data-popover-root>
          <button
            type="button"
            onClick={() =>
              setActivePopover((p) => (p === "info" ? null : "info"))
            }
            className="flex items-center gap-1.5 rounded-full bg-[#1a1c1f] px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 hover:bg-[#24262b]"
          >
            <span className="flex size-3.5 items-center justify-center rounded-full border border-zinc-500 text-[9px]">
              i
            </span>
            <span>{meeting?.title || "Zoom Meeting"}</span>
          </button>
          <span className="font-mono text-[11px] tabular-nums text-zinc-400">
            {formatTimer(elapsedSeconds)}
          </span>

          {activePopover === "info" && (
            <div className="absolute top-8 left-0 z-50 w-72 rounded-xl border border-zinc-700 bg-[#1a1b1f] p-4 text-xs shadow-2xl">
              <div className="font-semibold text-white">
                {meeting?.title || "Zoom Meeting"}
              </div>
              <div className="mt-2 space-y-1 text-zinc-400">
                <div>Meeting ID: {formatMeetingCode(code)}</div>
                <div>Host: {meeting?.host?.name || "Alex Johnson"}</div>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="mt-3 w-full rounded-lg bg-[#0d6bde] py-1.5 font-medium text-white hover:bg-[#0b5ed7]"
              >
                Copy invite link
              </button>
            </div>
          )}
        </div>

        <div className="relative flex items-center gap-1" data-popover-root>
          {audioBlocked && (
            <button
              type="button"
              onClick={async () => {
                const retry = Array.from(remoteAudioRefs.current.values())
                  .filter((audio) => audio.srcObject)
                  .map((audio) => audio.play());
                const results = await Promise.allSettled(retry);
                setAudioBlocked(results.some((result) => result.status === "rejected"));
              }}
              className="mr-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-black hover:bg-amber-400"
            >
              Enable Audio
            </button>
          )}
          {(recording || remoteRecordingBy) && (
            <span
              role="status"
              title={
                recording
                  ? "You are recording this meeting"
                  : `${remoteRecordingBy} is recording this meeting`
              }
              className="flex items-center gap-1.5 rounded-md bg-red-600/20 px-2 py-0.5 text-[11px] font-semibold text-red-400"
            >
              <span className="size-2 animate-pulse rounded-full bg-red-500" aria-hidden="true" />
              <span>REC</span>
            </span>
          )}
          {hostSettings.lockMeeting && (
            <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-300">
              Locked
            </span>
          )}
          {hostSettings.waitingRoom && (
            <span className="hidden rounded-md bg-[#1a1c1f] px-2 py-0.5 text-[11px] text-zinc-400 sm:inline">
              Waiting Room On
            </span>
          )}
          <span
            role="img"
            aria-label="Meeting encryption status"
            title="Encrypted"
            className="flex size-7 items-center justify-center rounded-md text-[#15c872] hover:bg-zinc-800/80"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1 14l-3.5-3.5 1.41-1.41L11 13.17l4.59-4.59L17 10l-6 6z" />
            </svg>
          </span>
          <button
            type="button"
            title="My Notes"
            onClick={() =>
              setActivePopover((p) => (p === "notes" ? null : "notes"))
            }
            className="flex size-7 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800/80"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
          <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-zinc-800" />
          <button
            type="button"
            title="View"
            onClick={() =>
              setActivePopover((p) => (p === "view" ? null : "view"))
            }
            className="flex size-7 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800/80"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <rect x="3" y="3" width="7.5" height="7.5" rx="1" />
              <rect x="13.5" y="3" width="7.5" height="7.5" rx="1" />
              <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1" />
              <rect x="3" y="13.5" width="7.5" height="7.5" rx="1" />
            </svg>
          </button>

          {activePopover === "notes" && (
            <div className="absolute top-9 right-0 z-50 w-72 rounded-xl border border-zinc-700 bg-[#1a1b1f] p-4 text-xs shadow-2xl">
              <div className="font-semibold text-white">My Notes</div>
              <p className="mt-1 text-zinc-400">
                Take notes or use meeting transcript to create a personal summary.
              </p>
              <div className="mt-3 space-y-2">
                <label className="flex items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2">
                  <span>Use meeting transcript</span>
                  <input type="checkbox" defaultChecked className="accent-[#0d6bde]" />
                </label>
                <label className="flex items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2">
                  <span>Auto-start note</span>
                  <input type="checkbox" className="accent-[#0d6bde]" />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSidePanel("notes");
                  setActivePopover(null);
                }}
                className="mt-3 w-full rounded-lg border border-zinc-600 py-1.5 font-medium text-white hover:bg-zinc-800"
              >
                Start taking notes
              </button>
            </div>
          )}

          {activePopover === "view" && (
            <div className="absolute top-9 right-0 z-50 w-56 rounded-xl border border-zinc-700/80 bg-[#18191c] py-1.5 text-xs text-zinc-200 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setViewMode("speaker");
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <span className="w-3 text-center text-[11px]">{viewMode === "speaker" ? "✓" : ""}</span>
                  <span>Speaker View</span>
                </span>
                <svg aria-hidden="true" className="size-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M9 4v16" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode("gallery");
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <span className="w-3 text-center text-[11px]">{viewMode === "gallery" ? "✓" : ""}</span>
                  <span>Gallery View</span>
                </span>
                <svg aria-hidden="true" className="size-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="4" width="8" height="7" rx="1" />
                  <rect x="13" y="4" width="8" height="7" rx="1" />
                  <rect x="3" y="13" width="8" height="7" rx="1" />
                  <rect x="13" y="13" width="8" height="7" rx="1" />
                </svg>
              </button>
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                onClick={() => {
                  setHideSelfView((v) => !v);
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <span className="w-3 text-center text-[11px]">{hideSelfView ? "✓" : ""}</span>
                  <span>{hideSelfView ? "Show Self View" : "Hide Self View"}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHideNonVideo((v) => !v);
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <span className="w-3 text-center text-[11px]">{hideNonVideo ? "✓" : ""}</span>
                  <span>Hide Non-video Participants</span>
                </span>
              </button>
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                onClick={() => {
                  document.documentElement.requestFullscreen?.();
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <span className="w-3" />
                  <span>Fullscreen</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </header>

      {signalingFailed ? (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-2 border-b border-amber-500/30 bg-zinc-800 px-3 py-2 text-xs">
          <span>The meeting connection was lost. Reload to reconnect.</span>
          <button type="button" onClick={() => window.location.reload()} className="rounded bg-zinc-700 px-2 py-1 font-semibold hover:bg-zinc-600">Reconnect</button>
        </div>
      ) : waitingForAudio && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-zinc-700 bg-zinc-800 px-3 py-2 text-xs">
          <span role="status">Waiting for participant audio…</span>
          <button type="button" onClick={reconnectMedia} className="rounded bg-zinc-700 px-2 py-1 font-semibold hover:bg-zinc-600">Retry audio connection</button>
        </div>
      )}

      {!(screenStream || sharingMode === "board" || activeRemoteShare || remoteBoardShare) &&
        (statusBanner || !micOn || (mediaReady && !microphone.stream)) && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-40 -translate-x-1/2 rounded-xl bg-black/80 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {microphone.failure || statusBanner || (micOn ? "Waiting for browser microphone access…" : "Your mic is muted.")}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 right-6 z-50 rounded-xl border border-emerald-500/30 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-emerald-400 shadow-lg">
          {toast}
        </div>
      )}

      {captionsOn && (
        <div aria-label="Live captions" className="fixed bottom-20 left-1/2 z-40 flex w-max max-w-[min(44rem,calc(100%-2rem))] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-zinc-700/80 bg-black/85 px-4 py-2 text-center text-sm text-white shadow-xl">
          <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
            {captionSpeaker && (
              <span className="font-semibold text-[#60A5FA]">
                {captionSpeaker}:
              </span>
            )}
            {captionText ? (
              <span>{captionText}</span>
            ) : (
              <span role="status" className="text-xs text-zinc-200">
                {recognition.installing ? "Downloading the caption language pack…" : recognition.status}
              </span>
            )}
          </div>
          {!captionText && recognition.action && !recognition.installing && (
            <button
              type="button"
              onClick={recognition.action === "download" ? recognition.download : recognition.retry}
              className="rounded-md bg-zinc-800 px-2.5 py-1 text-xs font-semibold hover:bg-zinc-700"
            >
              {recognition.action === "download" ? "Set up on-device captions" : "Retry captions"}
            </button>
          )}
          <select
            aria-label="Live caption language"
            value={captionLang}
            onChange={(e) => setCaptionLang(e.target.value as "en-US" | "hi-IN" | "en-IN")}
            className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[11px] text-zinc-200 focus:outline-none"
          >
            <option value="en-US">EN-US</option>
            <option value="hi-IN">HI/Hinglish</option>
            <option value="en-IN">EN-IN</option>
          </select>
        </div>
      )}

      <WhiteboardModal
        open={whiteboardOpen}
        onClose={() => setWhiteboardOpen(false)}
      />

      {/* Main Video Grid / Active Screen Share */}
      <section aria-label="Meeting stage" className="relative flex min-h-0 flex-1 overflow-hidden">
        {sharePrompt && !sharingScreen && (
          <div className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-zinc-700 bg-[#18191c]/95 px-3.5 py-2 text-xs text-zinc-100 shadow-2xl">
            <span>Choose a window, tab, or screen to share</span>
            <button
              type="button"
              onClick={toggleShareScreen}
              className="rounded-lg bg-[#16a34a] px-3 py-1 font-semibold text-white hover:bg-[#15803d]"
            >
              Share Screen
            </button>
            <button
              type="button"
              aria-label="Dismiss share prompt"
              onClick={() => setSharePrompt(false)}
              className="text-zinc-400 hover:text-white"
            >
              ×
            </button>
          </div>
        )}

        {screenStream || sharingMode === "board" ? (
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <ScreenShareStage
              screenStream={screenStream}
              mode={sharingMode ?? "screen"}
              defaultAnnotateOpen={sharingMode === "board"}
              allowParticipantAnnotate={allowParticipantAnnotate}
              onToggleParticipantAnnotate={toggleParticipantAnnotate}
              onAnnotationOp={emitAnnotationOp}
              registerRemoteAnnotateHandler={registerRemoteAnnotateHandler}
              onStopShare={() => stopScreenShare()}
            />

            {/* Floating Bottom-Right PiP Participant Tiles Over Shared Stage */}
            {(!hideSelfView || otherParticipants.length > 0) && (
              <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex max-w-[calc(100%-5rem)] gap-2 overflow-x-auto">
                {!hideSelfView && (
                  <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-zinc-700/80 bg-[#18191b] shadow-xl">
                    <MeetingCameraPreview
                      stream={camera.stream}
                      enabled={camOn}
                      unavailable={camera.unavailable}
                      initials={getInitials(displayName || "You")}
                      mirrored={preferences.mirrorVideo}
                      softened={preferences.softenPreview}
                      compact
                    />
                    <div className="absolute bottom-1.5 left-2 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {displayName || "You"}
                    </div>
                  </div>
                )}

                {remoteStreams
                  .filter(({ name }) =>
                    admittedParticipants.some(
                      (p) => p.display_name.toLowerCase() === name.toLowerCase()
                    )
                  )
                  .map(({ peerId, name, stream, videoOn }) => (
                    <div
                      key={`share-tile-${peerId}`}
                      className="relative flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-700/80 bg-[#18191b] shadow-xl"
                    >
                      <video
                        autoPlay
                        playsInline
                        muted
                        ref={(el) => {
                          if (el && el.srcObject !== stream) {
                            el.srcObject = stream;
                            el.play().catch(() => {});
                          }
                        }}
                        className={`h-full w-full object-contain ${videoOn ? "block" : "hidden"}`}
                      />
                      {!videoOn && (
                        <div className="flex size-10 items-center justify-center rounded-[8px] bg-[#9c3ee6] text-xs font-medium text-white">
                          {getInitials(name)}
                        </div>
                      )}
                      <div className="absolute bottom-1.5 left-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {name}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ) : activeRemoteShare || remoteBoardShare ? (
          <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0b0d10]">
            <ScreenShareStage
              screenStream={activeRemoteShare ? activeRemoteShare.stream : null}
              mode={activeRemoteShare ? "screen" : "board"}
              viewerName={activeRemoteShare ? activeRemoteShare.name : remoteBoardShare!.sharerName}
              canAnnotate={allowParticipantAnnotate}
              onAnnotationOp={emitAnnotationOp}
              registerRemoteAnnotateHandler={registerRemoteAnnotateHandler}
            />

            {/* Floating Bottom-Right Compact Participant PiP Strip */}
            {(!hideSelfView || otherParticipants.length > 1) && (
              <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex max-w-[calc(100%-2rem)] gap-2 overflow-x-auto">
                {!hideSelfView && (
                  <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-zinc-700/80 bg-[#18191b] shadow-xl">
                    <MeetingCameraPreview
                      stream={camera.stream}
                      enabled={camOn}
                      unavailable={camera.unavailable}
                      initials={getInitials(displayName || "You")}
                      mirrored={preferences.mirrorVideo}
                      softened={preferences.softenPreview}
                      compact
                    />
                    <div className="absolute bottom-1.5 left-2 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {displayName || "You"}
                    </div>
                  </div>
                )}

                {remoteStreams
                  .filter(
                    ({ peerId, name }) =>
                      peerId !== activeRemoteShare?.peerId &&
                      admittedParticipants.some(
                        (p) => p.display_name.toLowerCase() === name.toLowerCase()
                      )
                  )
                  .map(({ peerId, name, stream, videoOn }) => (
                    <div
                      key={`viewer-pip-${peerId}`}
                      className="relative flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-700/80 bg-[#18191b] shadow-xl"
                    >
                      <video
                        autoPlay
                        playsInline
                        muted
                        ref={(el) => {
                          if (el && el.srcObject !== stream) {
                            el.srcObject = stream;
                            el.play().catch(() => {});
                          }
                        }}
                        className={`h-full w-full object-contain ${videoOn ? "block" : "hidden"}`}
                      />
                      {!videoOn && (
                        <div className="flex size-10 items-center justify-center rounded-[8px] bg-[#9c3ee6] text-xs font-medium text-white">
                          {getInitials(name)}
                        </div>
                      )}
                      <div className="absolute bottom-1.5 left-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {name}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ) : (
        <div
          className={`relative grid min-h-0 min-w-0 flex-1 auto-rows-fr ${
            admittedParticipants.length <= 1
              ? "grid-cols-1 p-0"
              : viewMode === "speaker"
              ? "grid-cols-1 gap-2 p-2.5"
              : admittedParticipants.length === 2
              ? "gap-2 p-2.5 sm:grid-cols-2"
              : "gap-2 p-2.5 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {/* Speaker View Filmstrip when other participants are present */}
          {viewMode === "speaker" && otherParticipants.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {otherParticipants.map((p) => (
                <div
                  key={`strip-${p.id}`}
                  className="flex h-20 w-36 shrink-0 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#18191b] px-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#9c3ee6] text-xs font-medium text-white">
                    {getInitials(p.display_name)}
                  </div>
                  <span className="mt-1 truncate text-[11px] text-zinc-300">
                    {p.display_name}
                  </span>
                </div>
              ))}
            </div>
          )}
          {/* Self-View Tile (edge-to-edge on solo, crisp tile in multi-party) */}
          {!hideSelfView && (
            <div
              className={`relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden bg-[#18191b] transition ${
                admittedParticipants.length <= 1 ? "rounded-none" : "rounded-xl"
              } ${
                isSpeaking && micOn
                  ? "border-2 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.2)]"
                  : admittedParticipants.length <= 1
                    ? ""
                    : "border border-zinc-800/80"
              }`}
            >
              <MeetingCameraPreview
                stream={camera.stream}
                enabled={camOn}
                unavailable={camera.unavailable}
                initials={getInitials(displayName || "You")}
                mirrored={preferences.mirrorVideo}
                softened={preferences.softenPreview}
              />
              <div className="absolute bottom-2.5 left-3 flex items-center gap-1 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                {!micOn && (
                  <svg aria-hidden="true" className="size-3 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 2.5a3 3 0 0 0-3 3v6.5a3 3 0 0 0 6 0V5.5a3 3 0 0 0-3-3ZM18.5 11v1a6.5 6.5 0 0 1-13 0v-1M12 18.5V22"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                )}
                <span>{displayName || "You"}</span>
              </div>
            </div>
          )}

          {/* Remote WebRTC Video Streams (only admitted participants) */}
          {viewMode !== "speaker" &&
            remoteStreams
              .filter(
                ({ name, videoOn }) =>
                  (!hideNonVideo || videoOn) &&
                  admittedParticipants.some(
                    (p) => p.display_name.toLowerCase() === name.toLowerCase()
                  )
              )
              .map(({ peerId, name, stream, videoOn, micOn: remoteMicOn }) => (
              <div
                key={peerId}
                className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-800/80 bg-[#18191b]"
              >
                <video
                  autoPlay
                  playsInline
                  muted
                  ref={(el) => {
                    if (el && el.srcObject !== stream) {
                      el.srcObject = stream;
                      el.play().catch(() => {});
                    }
                  }}
                  className={`h-full max-h-full w-full max-w-full object-contain ${
                    videoOn ? "block" : "hidden"
                  }`}
                />
                {!videoOn && (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex size-[76px] items-center justify-center rounded-[10px] bg-[#9c3ee6] text-2xl font-normal text-white">
                      {getInitials(name)}
                    </div>
                  </div>
                )}
                <div className="absolute bottom-2.5 left-3 flex items-center gap-1 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                  {!remoteMicOn && (
                    <svg aria-hidden="true" className="size-3 shrink-0" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 2.5a3 3 0 0 0-3 3v6.5a3 3 0 0 0 6 0V5.5a3 3 0 0 0-3-3ZM18.5 11v1a6.5 6.5 0 0 1-13 0v-1M12 18.5V22"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
                    </svg>
                  )}
                  <span>{name}</span>
                </div>
              </div>
            ))}

          {/* Other Participant Tiles (hidden in Speaker View or when WebRTC stream is active) */}
          {viewMode !== "speaker" &&
            !hideNonVideo &&
            remoteStreams.length === 0 &&
            otherParticipants.map((p) => (
            <div
              key={p.id}
              className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-800/80 bg-[#18191b]"
            >
              <div className="flex size-[76px] items-center justify-center rounded-[10px] bg-[#9c3ee6] text-2xl font-normal text-white">
                {getInitials(p.display_name)}
              </div>
              <div className="absolute bottom-2.5 left-3 flex items-center gap-1 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                {p.is_muted && (
                  <svg aria-hidden="true" className="size-3 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2.5a3 3 0 0 0-3 3v6.5a3 3 0 0 0 6 0V5.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="2" />
                    <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                )}
                <span>{p.display_name}</span>
              </div>
            </div>
          ))}
          {!preferences.reactionsByToolbar && <div role="status" className="pointer-events-none absolute inset-x-0 bottom-[16%] z-10 flex justify-center">{reaction}</div>}
        </div>
        )}

        {/* Always play remote WebRTC audio across Grid, Speaker, and Screen Share modes */}
        {remoteStreams.map(({ peerId, stream }) => (
          <audio
            key={`audio-${peerId}`}
            autoPlay
            playsInline
            ref={(el) => {
              if (!el) {
                remoteAudioRefs.current.delete(peerId);
                return;
              }
              remoteAudioRefs.current.set(peerId, el);
              const audioTracks = stream.getAudioTracks();
              if (audioTracks.length === 0) return;
              const currentTracks =
                el.srcObject instanceof MediaStream ? el.srcObject.getAudioTracks() : [];
              if (
                currentTracks.length !== audioTracks.length ||
                currentTracks[0]?.id !== audioTracks[0]?.id
              ) {
                el.srcObject = new MediaStream(audioTracks);
                if (speakerId) void el.setSinkId?.(speakerId).catch(() => {});
                el.play().catch((error) => {
                  if (error?.name !== "AbortError") setAudioBlocked(true);
                });
              }
            }}
          />
        ))}

      </section>

      {/* Compact Zoom Bottom Toolbar */}
      <footer className="@container relative flex min-w-0 shrink-0 items-center justify-between gap-1 bg-[#0c0d0f] px-2 pt-1.5 pb-[max(.375rem,env(safe-area-inset-bottom))] md:px-3">
        {preferences.reactionsByToolbar && <div role="status" className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 flex justify-center">{reaction}</div>}
        <div className="flex items-center gap-1" data-popover-root>
          <MeetingMediaControl
            label={micOn ? "Audio" : "Unmute"}
            optionsLabel="Audio options"
            enabled={micOn}
            open={activePopover === "audio"}
            onToggle={handleToggleMic}
            onMenu={() => setActivePopover((current) => current === "audio" ? null : "audio")}
            issue={microphone.unavailable ? { title: "Microphone unavailable", detail: microphone.failure || "Check permissions or choose another input." } : undefined}
            actions={<MeetingOverflowAction icon="settings" onClick={() => openSettings("Audio")}>Audio settings</MeetingOverflowAction>}
            icon={
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5a3 3 0 0 0-3 3v6.5a3 3 0 0 0 6 0V5.5a3 3 0 0 0-3-3ZM18.5 11v1a6.5 6.5 0 0 1-13 0v-1M12 18.5V22m-3 0h6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {!micOn && (
                  <>
                    <path d="M4.5 19.5 19.5 4.5" stroke="#111317" strokeWidth="3.6" strokeLinecap="round" />
                    <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
                  </>
                )}
              </svg>
            }
          >
            <MeetingDeviceSelect compact label="Microphone" kind="audioinput" devices={devices} {...microphoneSelection} />
            <MeetingDeviceSelect compact label="Speaker" kind="audiooutput" devices={devices} {...speakerSelection} />
          </MeetingMediaControl>
          <MeetingMediaControl
            label={camOn ? "Stop Video" : "Video"}
            optionsLabel="Video options"
            enabled={camOn}
            open={activePopover === "video"}
            onToggle={handleToggleCam}
            onMenu={() => setActivePopover((current) => current === "video" ? null : "video")}
            issue={camera.unavailable ? { title: "Camera unavailable", detail: camera.failure || "Check permissions or choose another camera." } : undefined}
            actions={
              <>
                <MeetingOverflowAction icon="background" onClick={() => openSettings("Background")}>Preview appearance</MeetingOverflowAction>
                <MeetingOverflowAction icon="settings" onClick={() => openSettings("Video")}>Video settings</MeetingOverflowAction>
              </>
            }
            icon={
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="6" width="14" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16 10 5.5-3.2v10.4L16 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                {!camOn && (
                  <>
                    <path d="M4.5 19.5 19.5 4.5" stroke="#111317" strokeWidth="3.6" strokeLinecap="round" />
                    <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
                  </>
                )}
              </svg>
            }
          >
            <MeetingDeviceSelect compact label="Camera" kind="videoinput" devices={devices} {...cameraSelection} />
          </MeetingMediaControl>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <div className="hidden items-center @min-[32rem]:flex">
            <button
              type="button"
              onClick={() =>
                setSidePanel((p) => (p === "participants" ? null : "participants"))
              }
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight transition ${
                sidePanel === "participants"
                  ? "bg-zinc-800/90 text-white"
                  : "text-zinc-200 hover:bg-zinc-800/80"
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <svg aria-hidden="true" width="19" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="7.5" r="3.25" />
                  <path d="M3 19v-1.25A4.25 4.25 0 0 1 7.25 13.5h3.5A4.25 4.25 0 0 1 15 17.75V19" />
                  <circle cx="16.5" cy="9" r="2.25" />
                  <path d="M17.5 13.75A3.25 3.25 0 0 1 21 17v2" />
                </svg>
                <span className="ml-0.5 self-start text-[10px] leading-none font-semibold tabular-nums text-zinc-200">
                  {admittedParticipants.length || 1}
                </span>
              </span>
              <span>Participants</span>
            </button>
            <button
              type="button"
              aria-label="Participants options"
              onClick={() => setSidePanel("participants")}
              className="hidden h-8 w-4 place-items-center rounded text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 sm:grid"
            >
              <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="m4 10 4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="hidden items-center @min-[32rem]:flex">
            <button
              type="button"
              onClick={() => setSidePanel((p) => (p === "chat" ? null : "chat"))}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight transition ${
                sidePanel === "chat"
                  ? "bg-zinc-800/90 text-white"
                  : "text-zinc-200 hover:bg-zinc-800/80"
              }`}
            >
              <svg aria-hidden="true" width="18" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 4.5h14A2.5 2.5 0 0 1 21.5 7v8a2.5 2.5 0 0 1-2.5 2.5H9.5L4.5 21v-3.5H5A2.5 2.5 0 0 1 2.5 15V7A2.5 2.5 0 0 1 5 4.5Z" />
              </svg>
              <span>Chat</span>
            </button>
            <button
              type="button"
              aria-label="Chat options"
              onClick={() => setSidePanel("chat")}
              className="hidden h-8 w-4 place-items-center rounded text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 sm:grid"
            >
              <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="m4 10 4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="@min-[32rem]:relative" data-popover-root>
            <button
              type="button"
              aria-expanded={activePopover === "react"}
              onClick={() =>
                setActivePopover((p) => (p === "react" ? null : "react"))
              }
              className="hidden flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight text-zinc-200 transition hover:bg-zinc-800/80 @min-[32rem]:flex"
            >
              <svg aria-hidden="true" width="18" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.4 5.4a5.2 5.2 0 0 0-7.4 0L12 6.5l-1-1.1a5.2 5.2 0 0 0-7.4 7.4l1 1L12 21l7.4-7.2 1-1a5.2 5.2 0 0 0 0-7.4Z" />
              </svg>
              <span>React</span>
            </button>
            {activePopover === "react" && (
              <div role="group" aria-label="Meeting reactions" className="absolute bottom-full left-1/2 z-50 mb-2 flex -translate-x-1/2 gap-1 rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 shadow-xl">
                {reactions.map(({ emoji, label }) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={label}
                    onClick={() => {
                      const nextEmoji = reactionEmoji(emoji);
                      setActiveReaction((previous) => ({
                        id: (previous?.id ?? 0) + 1,
                        emoji: nextEmoji,
                        label,
                        sender: displayName || "You",
                      }));
                      if (wsRef.current?.readyState === WebSocket.OPEN) {
                        wsRef.current.send(
                          JSON.stringify({
                            type: "reaction",
                            senderId: annotateSenderIdRef.current,
                            sender: displayName || "You",
                            emoji: nextEmoji,
                            label,
                          })
                        );
                      }
                      setActivePopover(null);
                    }}
                    className="grid size-9 place-items-center rounded-lg text-lg hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-blue-400 motion-safe:transition-transform motion-safe:hover:scale-110"
                  >
                    {reactionEmoji(emoji)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center @min-[32rem]:relative" data-popover-root>
            <button
              type="button"
              aria-expanded={!sharingScreen ? activePopover === "share" : undefined}
              onClick={() => {
                if (sharingScreen) void toggleShareScreen();
                else setActivePopover((current) => current === "share" ? null : "share");
              }}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight transition ${
                sharingScreen
                  ? "text-emerald-400 hover:bg-zinc-800/80"
                  : "text-zinc-200 hover:bg-zinc-800/80"
              }`}
            >
              <svg aria-hidden="true" width="18" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="15" rx="3" />
                <path d="M12 15V8.5m0 0-3 3m3-3 3 3" />
              </svg>
              <span>{sharingScreen ? "Stop Share" : "Share"}</span>
            </button>
            <button
              type="button"
              aria-label="Share options"
              aria-expanded={activePopover === "share"}
              onClick={() =>
                setActivePopover((p) => (p === "share" ? null : "share"))
              }
              className="hidden h-8 w-4 place-items-center rounded text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 @min-[32rem]:grid"
            >
              <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="m4 10 4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {activePopover === "share" && (
              <div className="absolute inset-x-2 bottom-full z-50 mb-2 rounded-xl border border-zinc-700/80 bg-[#18191c] py-1.5 text-xs text-zinc-200 shadow-2xl @min-[32rem]:inset-x-auto @min-[32rem]:right-0 @min-[32rem]:w-64">
                <button
                  type="button"
                  onClick={toggleShareScreen}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left hover:bg-white/10"
                >
                  <span>{sharingScreen ? "Stop sharing" : "Choose a tab, window, or screen"}</span>
                </button>
                <button
                  type="button"
                  onClick={startBoardShare}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left hover:bg-white/10"
                >
                  <span>Share Whiteboard (with Annotate)</span>
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <label className="flex cursor-pointer items-center justify-between px-3.5 py-1.5 hover:bg-white/10">
                  <span>Share with system audio</span>
                  <input
                    type="checkbox"
                    checked={shareAudio}
                    onChange={(e) => setShareAudio(e.target.checked)}
                    className="size-3.5 accent-[#0d6bde]"
                  />
                </label>
              </div>
            )}
          </div>

          {RECORDINGS_ENABLED && (
            <button
              type="button"
              onClick={toggleRecording}
              className={`hidden flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight transition @min-[42rem]:flex ${
                recording
                  ? "text-red-400 hover:bg-zinc-800/80"
                  : "text-zinc-200 hover:bg-zinc-800/80"
              }`}
            >
              <svg aria-hidden="true" width="18" height="17" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="12" r="6" />
              </svg>
              <span>{recording ? "Stop Rec" : "Record"}</span>
            </button>
          )}

          {isHost && (
            <button
              type="button"
              onClick={() =>
                setSidePanel((p) => (p === "host-tools" ? null : "host-tools"))
              }
              className={`hidden flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight transition @min-[42rem]:flex ${
                sidePanel === "host-tools"
                  ? "bg-zinc-800/90 text-white"
                  : "text-zinc-200 hover:bg-zinc-800/80"
              }`}
            >
              <svg aria-hidden="true" width="18" height="17" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5 4.5 5.2v6.1c0 5 3.2 8.7 7.5 10.2 4.3-1.5 7.5-5.2 7.5-10.2V5.2L12 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path d="M12 3.2 5.4 5.6V12H12V3.2Z" fill="currentColor" />
                <path d="M12 12v8.7c3.6-1.3 6.4-4.5 6.6-8.7H12Z" fill="currentColor" />
              </svg>
              <span>Host tools</span>
            </button>
          )}

          <div data-popover-root>
            <button
              type="button"
              aria-label="More meeting controls"
              aria-expanded={activePopover === "more"}
              aria-controls={activePopover === "more" ? "meeting-overflow" : undefined}
              onClick={() =>
                setActivePopover((p) => (p === "more" ? null : "more"))
              }
              className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] leading-tight text-zinc-200 transition hover:bg-zinc-800/80"
            >
              <svg aria-hidden="true" width="18" height="17" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.75" />
                <circle cx="8" cy="12" r="1.25" fill="currentColor" />
                <circle cx="12" cy="12" r="1.25" fill="currentColor" />
                <circle cx="16" cy="12" r="1.25" fill="currentColor" />
              </svg>
              <span>More</span>
            </button>
            {activePopover === "more" && (
              <div id="meeting-overflow" aria-label="More meeting controls" className="absolute right-2 bottom-full z-50 mb-2 max-h-[min(23rem,65dvh)] w-60 max-w-[calc(100%-1rem)] divide-y divide-white/10 overflow-y-auto overscroll-contain rounded-xl border border-zinc-700 bg-[#1b1e25] py-1 shadow-xl">
                <MeetingOverflowSection title="People" className="@min-[32rem]:hidden">
                  <MeetingOverflowAction icon="participants" detail={admittedParticipants.length || 1} active={sidePanel === "participants"} onClick={() => {
                    setActivePopover(null);
                    setSidePanel((current) => current === "participants" ? null : "participants");
                  }}>Participants</MeetingOverflowAction>
                  <MeetingOverflowAction icon="chat" active={sidePanel === "chat"} onClick={() => {
                    setActivePopover(null);
                    setSidePanel((current) => current === "chat" ? null : "chat");
                  }}>Chat</MeetingOverflowAction>
                  <MeetingOverflowAction icon="reaction" onClick={() => setActivePopover("react")}>React</MeetingOverflowAction>
                </MeetingOverflowSection>
                <MeetingOverflowSection title="Meeting tools">
                  {RECORDINGS_ENABLED && (
                    <MeetingOverflowAction icon="record" active={recording} onClick={() => {
                      setActivePopover(null);
                      toggleRecording();
                    }} className="@min-[42rem]:hidden">{recording ? "Stop recording" : "Record meeting"}</MeetingOverflowAction>
                  )}
                  {isHost && (
                    <MeetingOverflowAction icon="shield" active={sidePanel === "host-tools"} onClick={() => {
                      setActivePopover(null);
                      setSidePanel((current) => current === "host-tools" ? null : "host-tools");
                    }} className="@min-[42rem]:hidden">Host tools</MeetingOverflowAction>
                  )}
                  <MeetingOverflowAction icon="board" onClick={startBoardShare}>Share whiteboard</MeetingOverflowAction>
                </MeetingOverflowSection>
                <MeetingOverflowSection title="Preferences">
                  <MeetingOverflowAction icon="captions" active={captionsOn} onClick={() => {
                    toggleCaptions();
                    setActivePopover(null);
                  }}>{captionsOn ? "Hide captions" : "Show captions"}</MeetingOverflowAction>
                  <MeetingOverflowAction icon="settings" onClick={() => openSettings("General")}>Meeting settings</MeetingOverflowAction>
                </MeetingOverflowSection>
              </div>
            )}
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              if (isHost) {
                setEndConfirmOpen((o) => !o);
              } else {
                void handleLeave(false);
              }
            }}
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-2.5 py-1 text-[11px] leading-tight text-zinc-100 transition hover:bg-zinc-800/80 md:min-h-0"
          >
            <svg aria-hidden="true" width="19" height="17" viewBox="0 0 24 24" fill="none">
              <path
                d="M7.5 3h9l4.5 4.5v9L16.5 21h-9L3 16.5v-9L7.5 3Z"
                fill="#e02828"
              />
              <path
                d="m9.5 9.5 5 5m0-5-5 5"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span>{isHost ? "End" : "Leave"}</span>
          </button>

          {endConfirmOpen && isHost && (
            <div className="absolute right-0 bottom-12 z-50 w-52 space-y-2 rounded-xl border border-zinc-700 bg-[#1E2228] p-3 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setEndConfirmOpen(false);
                  void handleLeave(true);
                }}
                className="w-full rounded-lg bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                End Meeting for All
              </button>
              <button
                type="button"
                onClick={() => {
                  setEndConfirmOpen(false);
                  void handleLeave(false);
                }}
                className="w-full rounded-lg bg-zinc-800 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
              >
                Leave Meeting
              </button>
              <button
                type="button"
                onClick={() => setEndConfirmOpen(false)}
                className="w-full rounded-lg py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </footer>
      </div>

      {/* Full-Height Zoom Docked Right Panel (Participants / Chat / Host tools / Notes) */}
      {sidePanel && (
        <aside className="fixed inset-x-0 bottom-0 z-40 flex h-[min(72dvh,38rem)] min-h-0 shrink-0 flex-col rounded-t-2xl border-t border-zinc-700 bg-[#1b1c1f] pb-[env(safe-area-inset-bottom)] shadow-2xl md:static md:m-1.5 md:ml-1.5 md:h-auto md:w-[304px] md:rounded-xl md:border md:border-zinc-800/80 md:pb-0 md:shadow-none">
          <div className="relative flex items-center justify-center border-b border-zinc-800/70 px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-zinc-100">
              {sidePanel === "participants"
                ? `Participants (${admittedParticipants.length || 1})`
                : sidePanel === "host-tools"
                ? "Host tools"
                : sidePanel === "notes"
                ? "My Notes"
                : "In-Meeting Chat"}
            </h2>
            <button
              type="button"
              aria-label="Close side panel"
              onClick={() => setSidePanel(null)}
              className="absolute right-3 grid size-6 place-items-center rounded text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" className="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="m6 6 8 8M14 6l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {sidePanel === "participants" ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {isHost && waitingParticipants.length > 0 && (
                <div className="border-b border-zinc-800/80 bg-zinc-900/50 p-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                    Waiting Room ({waitingParticipants.length})
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {waitingParticipants.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-zinc-950/70 px-2.5 py-1.5"
                      >
                        <span className="truncate">{p.display_name}</span>
                        <div className="flex shrink-0 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdmitParticipant(p.id)}
                            className="rounded bg-[#0d6bde] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[#0b5ed7]"
                          >
                            Admit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveParticipant(p.id)}
                            className="rounded bg-red-600/20 px-2 py-0.5 text-[11px] font-medium text-red-400 hover:bg-red-600/35"
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2 text-[13px]">
                {admittedParticipants.length ? (
                  admittedParticipants.map((p) => {
                    const isSelfRow = p.id === myParticipantId;
                    const rowMuted = isSelfRow ? !micOn : Boolean(p.is_muted);
                    const rowVideoOff = isSelfRow ? !camOn : false;
                    return (
                      <li
                        key={p.id}
                        className="rounded-lg px-2 py-1.5 hover:bg-white/5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`grid size-7 shrink-0 place-items-center rounded-[8px] text-[11px] font-medium text-white ${
                                p.role === "host" ? "bg-[#9c3ee6]" : "bg-[#0d6bde]"
                              }`}
                            >
                              {getInitials(p.display_name)}
                            </span>
                            <span className="truncate text-zinc-100">
                              {p.display_name}
                              <span className="ml-1 text-zinc-400">
                                {p.role === "host" && isSelfRow
                                  ? "(Host, me)"
                                  : p.role === "host"
                                    ? "(Host)"
                                    : isSelfRow
                                      ? "(me)"
                                      : ""}
                              </span>
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {isSelfRow && (isHost || hostSettings.renameSelf) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRenameDraft(p.display_name);
                                  setEditingSelfName((open) => !open);
                                }}
                                className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-zinc-700"
                              >
                                Rename
                              </button>
                            )}
                            {rowMuted && (
                              <svg aria-label="Muted" className="size-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none">
                                <path d="M12 2.5a3 3 0 0 0-3 3v6.5a3 3 0 0 0 6 0V5.5a3 3 0 0 0-3-3ZM18.5 11v1a6.5 6.5 0 0 1-13 0v-1" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                                <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
                              </svg>
                            )}
                            {rowVideoOff && (
                              <svg aria-label="Video off" className="size-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none">
                                <rect x="2" y="6" width="14" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
                                <path d="m16 10 5-3v10l-5-3" stroke="currentColor" strokeWidth="1.9" />
                                <path d="M4.5 19.5 19.5 4.5" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
                              </svg>
                            )}
                            {isHost && p.role !== "host" && (
                              <button
                                type="button"
                                onClick={() => handleRemoveParticipant(p.id)}
                                className="rounded bg-red-600/20 px-1.5 py-0.5 text-[11px] font-medium text-red-400 hover:bg-red-600/35"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                        {isSelfRow && editingSelfName && (
                          <form
                            onSubmit={(event) => {
                              event.preventDefault();
                              void handleRenameSelf(renameDraft);
                            }}
                            className="mt-2 flex items-center gap-1.5 pl-9"
                          >
                            <input
                              type="text"
                              aria-label="New display name"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              maxLength={100}
                              autoFocus
                              className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-white focus:border-[#0d6bde] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={renaming}
                              className="rounded bg-[#0d6bde] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#0b5ed7]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSelfName(false)}
                              className="rounded bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-700"
                            >
                              Cancel
                            </button>
                          </form>
                        )}
                      </li>
                    );
                  })
                ) : (
                  <li className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-[#9c3ee6] text-[11px] font-medium text-white">
                      {getInitials(displayName || "You")}
                    </span>
                    <span className="truncate">{displayName || "You"} (me)</span>
                  </li>
                )}
              </ul>

              {/* Zoom Participants Footer: Invite | Mute All | More */}
              <div className="relative border-t border-zinc-800/70 px-3 py-2.5" data-popover-root>
                {activePopover === "participants-more" && (
                  <div className="absolute right-3 bottom-12 z-50 w-52 rounded-xl border border-zinc-700/80 bg-[#25262a] py-1.5 text-xs text-zinc-200 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => {
                        if (wsRef.current?.readyState === WebSocket.OPEN) {
                          wsRef.current.send(JSON.stringify({ type: "ask-all-unmute" }));
                        }
                        setToast("Asked all participants to unmute");
                        setTimeout(() => setToast(""), 2000);
                        setActivePopover(null);
                      }}
                      className="block w-full px-3.5 py-1.5 text-left hover:bg-white/10"
                    >
                      Ask all to unmute
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleHostSetting("unmuteSelf");
                        setActivePopover(null);
                      }}
                      className="block w-full px-3.5 py-1.5 text-left hover:bg-white/10"
                    >
                      {hostSettings.unmuteSelf ? "Mute all upon entry (On)" : "Allow participants to unmute"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSidePanel("host-tools");
                        setActivePopover(null);
                      }}
                      className="block w-full px-3.5 py-1.5 text-left hover:bg-white/10"
                    >
                      Host tools for participants
                    </button>
                  </div>
                )}

                <div className={`grid gap-2 ${isHost ? "grid-cols-3" : "grid-cols-1"}`}>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="rounded-full bg-[#2a2b30] py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#35373d]"
                  >
                    Invite
                  </button>
                  {isHost && (
                    <>
                      <button
                        type="button"
                        onClick={handleMuteAll}
                        className="rounded-full bg-[#2a2b30] py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#35373d]"
                      >
                        Mute All
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePopover((p) =>
                            p === "participants-more" ? null : "participants-more"
                          )
                        }
                        className={`rounded-full py-1.5 text-xs font-medium transition ${
                          activePopover === "participants-more"
                            ? "border border-[#0d6bde] bg-[#2a2b30] text-white"
                            : "bg-[#2a2b30] text-zinc-200 hover:bg-[#35373d]"
                        }`}
                      >
                        More
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : sidePanel === "notes" ? (
            (() => {
              const takeaways = extractMeetingTakeaways(transcript);
              const handleDownloadSummary = () => {
                const content = formatTakeawaysText(takeaways, transcript, {
                  title: meeting?.title || "Zoom Meeting",
                  meetingCode: formatMeetingCode(code),
                  durationLabel: formatTimer(elapsedSeconds),
                  participants: admittedParticipants.map(
                    (p) => `${p.display_name} (${p.role})`
                  ),
                  notesText,
                  chatMessages: messages,
                });
                const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `meeting-${code}-ai-summary.txt`;
                a.click();
                URL.revokeObjectURL(url);
              };
              const handleInsertTakeaways = () => {
                const summaryText = formatTakeawaysText(takeaways, []);
                setNotesText((prev) =>
                  prev.trim() ? `${prev.trim()}\n\n${summaryText}` : summaryText
                );
                setNotesTab("notes");
              };
              return (
                <div className="flex min-h-0 flex-1 flex-col p-3">
                  <div className="mb-2.5 flex items-center gap-1 rounded-lg bg-zinc-900 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setNotesTab("notes")}
                      className={`flex-1 rounded-md py-1.5 font-medium transition ${
                        notesTab === "notes"
                          ? "bg-[#0d6bde] text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotesTab("takeaways")}
                      className={`flex-1 rounded-md py-1.5 font-medium transition ${
                        notesTab === "takeaways"
                          ? "bg-[#0d6bde] text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Takeaways ({transcript.length})
                    </button>
                  </div>

                  {notesTab === "notes" ? (
                    <>
                      <textarea
                        value={notesText}
                        onChange={(e) => setNotesText(e.target.value)}
                        placeholder="Write your meeting notes here... (auto-saved)"
                        className="flex-1 resize-none rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-[#0B5CFF] focus:outline-none"
                      />
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-[11px] text-zinc-500">Auto-saved locally</span>
                        <button
                          type="button"
                          onClick={handleDownloadNotes}
                          disabled={!notesText.trim()}
                          className="rounded-lg bg-[#0B5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1] disabled:opacity-50"
                        >
                          Download .txt
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden text-xs">
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-2">
                        <button
                          type="button"
                          onClick={toggleCaptions}
                          className={`rounded-md px-2.5 py-1 font-semibold text-white transition ${
                            captionsOn
                              ? "bg-emerald-600 hover:bg-emerald-500"
                              : "bg-[#0d6bde] hover:bg-[#0b5ed7]"
                          }`}
                        >
                          {captionsOn ? "Live Transcript: On" : "Start Live Transcript"}
                        </button>
                        <select
                          aria-label="Transcription language"
                          value={captionLang}
                          onChange={(e) =>
                            setCaptionLang(e.target.value as "en-US" | "hi-IN" | "en-IN")
                          }
                          className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 focus:outline-none"
                        >
                          <option value="en-US">EN (US)</option>
                          <option value="hi-IN">HI / Hinglish</option>
                          <option value="en-IN">EN (India)</option>
                        </select>
                      </div>

                      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                        {takeaways.summary.length > 0 && (
                          <div className="rounded-lg border border-violet-500/25 bg-violet-950/20 p-2.5">
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                              AI Summary Highlights
                            </div>
                            {takeaways.topics.length > 0 && (
                              <div className="mb-1.5 flex flex-wrap gap-1">
                                {takeaways.topics.map((topic) => (
                                  <span
                                    key={topic}
                                    className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-medium text-violet-200"
                                  >
                                    {topic}
                                  </span>
                                ))}
                              </div>
                            )}
                            <ul className="space-y-1 text-zinc-200">
                              {takeaways.summary.map((line, idx) => (
                                <li key={`sum-${idx}`}>• {line}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {takeaways.decisions.length > 0 && (
                          <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/20 p-2.5">
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                              Decisions ({takeaways.decisions.length})
                            </div>
                            <ul className="space-y-1 text-zinc-200">
                              {takeaways.decisions.map((d, idx) => (
                                <li key={`dec-${idx}`}>
                                  <span className="font-semibold text-emerald-300">{d.owner}:</span>{" "}
                                  {d.text}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {takeaways.actions.length > 0 && (
                          <div className="rounded-lg border border-blue-500/25 bg-blue-950/20 p-2.5">
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                              Action Items ({takeaways.actions.length})
                            </div>
                            <ul className="space-y-1 text-zinc-200">
                              {takeaways.actions.map((a, idx) => (
                                <li key={`act-${idx}`}>
                                  <span className="font-semibold text-blue-300">{a.owner}:</span>{" "}
                                  {a.text}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {takeaways.questions.length > 0 && (
                          <div className="rounded-lg border border-amber-500/25 bg-amber-950/20 p-2.5">
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                              Questions &amp; Blockers ({takeaways.questions.length})
                            </div>
                            <ul className="space-y-1 text-zinc-200">
                              {takeaways.questions.map((q, idx) => (
                                <li key={`q-${idx}`}>
                                  <span className="font-semibold text-amber-300">{q.owner}:</span>{" "}
                                  {q.text}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div>
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                            Live Transcript
                          </div>
                          {transcript.length === 0 ? (
                            <p className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 text-zinc-400">
                              Turn on <strong>Start Live Transcript</strong> (or <strong>More → Show captions</strong>) to capture zero-cost browser speech subtitles and auto-extract Decisions, Action Items, and Questions.
                            </p>
                          ) : (
                            <ul className="space-y-1.5">
                              {transcript.map((item) => (
                                <li
                                  key={item.id}
                                  className="rounded-lg bg-zinc-900/75 px-2.5 py-1.5 text-zinc-200"
                                >
                                  <span className="mr-1.5 text-[10px] text-zinc-500">
                                    [{item.timestamp}]
                                  </span>
                                  <span className="mr-1 font-semibold text-[#60A5FA]">
                                    {item.sender}:
                                  </span>
                                  <span>{item.text}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-zinc-800 pt-2">
                        <button
                          type="button"
                          onClick={handleInsertTakeaways}
                          disabled={transcript.length === 0}
                          className="rounded-lg bg-zinc-800 px-2.5 py-1.5 font-medium text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
                        >
                          Add to Notes
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadSummary}
                          disabled={
                            transcript.length === 0 &&
                            !notesText.trim() &&
                            messages.length === 0
                          }
                          className="rounded-lg bg-[#0B5CFF] px-2.5 py-1.5 font-semibold text-white hover:bg-[#0047D1] disabled:opacity-50"
                        >
                          Export Summary
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()
          ) : sidePanel === "host-tools" ? (
            <HostToolsPanel
              settings={hostSettings}
              onToggle={toggleHostSetting}
              displayName={displayName}
              onRename={myParticipantId ? handleRenameSelf : undefined}
              renaming={renaming}
            />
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
                        {preferences.chatAvatars && <span aria-hidden="true" className="mr-2 inline-grid size-6 place-items-center rounded-full bg-indigo-900 text-indigo-100">{getInitials(m.sender)}</span>}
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
                  id="meeting-chat-input"
                  name="message"
                  type="text"
                  aria-label="In-meeting chat message"
                  disabled={!isHost && !hostSettings.chat}
                  placeholder={
                    isHost || hostSettings.chat
                      ? "Type a message..."
                      : "Chat disabled by host"
                  }
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-[#0B5CFF] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!isHost && !hostSettings.chat}
                  className="rounded-lg bg-[#0B5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1] disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </aside>
      )}

      {settingsSection && (
        <MeetingSettings
          section={settingsSection}
          onSection={setSettingsSection}
          onClose={() => setSettingsSection(null)}
          preferences={preferences}
          update={update}
          saveError={saveError}
          devices={devices}
          cameraSelection={cameraSelection}
          microphoneSelection={microphoneSelection}
          speakerSelection={speakerSelection}
          camera={camera}
          microphone={microphone}
          initials={getInitials(displayName || "You")}
          hideSelfView={hideSelfView}
          onHideSelfView={setHideSelfView}
          participantCount={participants.length || 1}
        />
      )}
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
