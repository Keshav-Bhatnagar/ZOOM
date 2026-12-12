"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import {
  admitParticipant,
  endMeeting,
  formatMeetingCode,
  getMeeting,
  getParticipants,
  joinMeeting,
  muteAllParticipants,
  removeParticipant,
  uploadRecording,
} from "@/lib/api";
import { Meeting, Participant } from "@/types/meeting";
import { MeetingCameraPreview } from "@/components/MeetingCameraPreview";
import { MeetingDeviceSelect } from "@/components/MeetingDeviceSelect";
import { MeetingMediaControl } from "@/components/MeetingMediaControl";
import { MeetingSettings, type SettingsSection } from "@/components/MeetingSettings";
import { useMeetingDevices } from "@/lib/useMeetingDevices";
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
  const initialName = searchParams.get("name");
  const screenRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [displayName, setDisplayName] = useState(initialName || "");
  const [joined, setJoined] = useState(Boolean(initialName));
  const [joining, setJoining] = useState(false);

  const { preferences, initialPreferences, update, saveError } = useMeetingPreferences();
  const [settingsSection, setSettingsSection] = useState<SettingsSection | null>(null);
  const [cameraId, setCameraId] = useState("");
  const [microphoneId, setMicrophoneId] = useState("");
  const [speakerId, setSpeakerId] = useState("");
  const mediaReady = joined && initialPreferences !== null;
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
  const [sidePanel, setSidePanel] = useState<"participants" | "chat" | "host-tools" | "notes" | null>("participants");
  const [notesText, setNotesText] = useState("");
  const [captionsOn, setCaptionsOn] = useState(false);
  const [captionText, setCaptionText] = useState("");
  const [statusBanner, setStatusBanner] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [wbColor, setWbColor] = useState("#0B5CFF");
  const wbCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wbDrawingRef = useRef(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const [activePopover, setActivePopover] = useState<
    "info" | "notes" | "view" | "more" | "react" | "audio" | "video" | null
  >(null);
  const [viewMode, setViewMode] = useState<"speaker" | "gallery">("gallery");
  const [hideSelfView, setHideSelfView] = useState(false);
  const [activeReaction, setActiveReaction] = useState<{
    id: number;
    emoji: string;
    label: string;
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

  const cameraSelection = { value: cameraId, onChange: setCameraId };
  const microphoneSelection = { value: microphoneId, onChange: setMicrophoneId };
  const speakerSelection = { value: speakerId, onChange: setSpeakerId };

  function openSettings(section: SettingsSection) {
    setActivePopover(null);
    setSettingsSection(section);
  }

  function reactionEmoji(emoji: string) {
    return emoji === "👍" || emoji === "👏" ? emoji + preferences.reactionTone : emoji;
  }

  useEffect(() => {
    function closePopover(event: KeyboardEvent) {
      if (event.key === "Escape") setActivePopover(null);
    }
    document.addEventListener("keydown", closePopover);
    return () => document.removeEventListener("keydown", closePopover);
  }, []);

  useEffect(() => {
    if (!activeReaction) return;
    const timer = window.setTimeout(() => {
      setActiveReaction((current) => current === activeReaction ? null : current);
    }, reactionDurationMs);
    return () => window.clearTimeout(timer);
  }, [activeReaction]);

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
    if (!joined || !captionsOn) {
      setCaptionText("");
      return;
    }
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setCaptionText("Live captions are not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition() as {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      start: () => void;
      stop: () => void;
    };
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last && last[0]) {
        setCaptionText(last[0].transcript);
      }
    };
    try {
      recognition.start();
    } catch {
      setCaptionText("Could not start speech recognition.");
    }
    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    };
  }, [joined, captionsOn]);

  useEffect(() => {
    if (!joined || !micOn) {
      setIsSpeaking(false);
      return;
    }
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
  }, [joined, micOn]);

  useEffect(() => {
    if (!joined) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/ws/meetings/${code}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-removed" ||
          msg.type === "participant-joined" ||
          msg.type === "mute-all"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    const hostCheck =
      (meeting?.host?.name || "Alex Johnson").toLowerCase() ===
      (displayName || "").toLowerCase();
    if (hostCheck) {
      setStatusBanner("You are host now.");
      const t = setTimeout(() => setStatusBanner(""), 4000);
      return () => clearTimeout(t);
    }
  }, [joined, meeting, displayName]);

  useEffect(() => {
    if (!joined || !micOn) {
      setIsSpeaking(false);
      return;
    }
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
  }, [joined, micOn]);

  useEffect(() => {
    if (!joined) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/ws/meetings/${code}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-removed" ||
          msg.type === "participant-joined" ||
          msg.type === "mute-all"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    const saved = localStorage.getItem(`meeting_notes_${code}`);
    if (saved) setNotesText(saved);
  }, [code, joined]);

  useEffect(() => {
    if (!joined || !captionsOn) {
      setCaptionText("");
      return;
    }
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setCaptionText("Live captions are not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition() as {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      start: () => void;
      stop: () => void;
    };
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last && last[0]) {
        setCaptionText(last[0].transcript);
      }
    };
    try {
      recognition.start();
    } catch {
      setCaptionText("Could not start speech recognition.");
    }
    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    };
  }, [joined, captionsOn]);

  useEffect(() => {
    if (!joined || !micOn) {
      setIsSpeaking(false);
      return;
    }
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
  }, [joined, micOn]);

  useEffect(() => {
    if (!joined) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/ws/meetings/${code}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-removed" ||
          msg.type === "participant-joined" ||
          msg.type === "mute-all"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    const hostCheck =
      (meeting?.host?.name || "Alex Johnson").toLowerCase() ===
      (displayName || "").toLowerCase();
    if (hostCheck) {
      setStatusBanner("You are host now.");
      const t = setTimeout(() => setStatusBanner(""), 4000);
      return () => clearTimeout(t);
    }
  }, [joined, meeting, displayName]);

  useEffect(() => {
    if (!joined || !micOn) {
      setIsSpeaking(false);
      return;
    }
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
  }, [joined, micOn]);

  useEffect(() => {
    if (!joined) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/ws/meetings/${code}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-removed" ||
          msg.type === "participant-joined" ||
          msg.type === "mute-all"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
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

  useEffect(() => {
    if (!joined || !captionsOn) {
      setCaptionText("");
      return;
    }
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setCaptionText("Live captions are not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition() as {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      start: () => void;
      stop: () => void;
    };
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last && last[0]) {
        setCaptionText(last[0].transcript);
      }
    };
    try {
      recognition.start();
    } catch {
      setCaptionText("Could not start speech recognition.");
    }
    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    };
  }, [joined, captionsOn]);

  useEffect(() => {
    if (!joined || !micOn) {
      setIsSpeaking(false);
      return;
    }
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
  }, [joined, micOn]);

  useEffect(() => {
    if (!joined) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/ws/meetings/${code}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-removed" ||
          msg.type === "participant-joined" ||
          msg.type === "mute-all"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    const hostCheck =
      (meeting?.host?.name || "Alex Johnson").toLowerCase() ===
      (displayName || "").toLowerCase();
    if (hostCheck) {
      setStatusBanner("You are host now.");
      const t = setTimeout(() => setStatusBanner(""), 4000);
      return () => clearTimeout(t);
    }
  }, [joined, meeting, displayName]);

  useEffect(() => {
    if (!joined || !micOn) {
      setIsSpeaking(false);
      return;
    }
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
  }, [joined, micOn]);

  useEffect(() => {
    if (!joined) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/ws/meetings/${code}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat" && msg.sender && msg.text) {
          setMessages((prev) => [
            ...prev,
            { sender: msg.sender, text: msg.text },
          ]);
        } else if (
          msg.type === "participant-admitted" ||
          msg.type === "participant-removed" ||
          msg.type === "participant-joined" ||
          msg.type === "mute-all"
        ) {
          getParticipants(code).then(setParticipants).catch(() => {});
        }
      } catch {
        // ignore malformed ws frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [code, joined]);

  useEffect(() => {
    if (!joined) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [joined]);

  const toggleShareScreen = async () => {
    if (sharingScreen) {
      screenStreamRef.current?.getTracks().forEach((t: MediaStreamTrack) => t.stop());
      screenStreamRef.current = null;
      if (screenRef.current) screenRef.current.srcObject = null;
      setSharingScreen(false);
      return;
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      screenStreamRef.current = screenStream;
      setSharingScreen(true);
      const [videoTrack] = screenStream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          screenStreamRef.current = null;
          setSharingScreen(false);
        };
      }
      setTimeout(() => {
        if (screenRef.current) {
          screenRef.current.srcObject = screenStream;
          screenRef.current.play().catch(() => {});
        }
      }, 0);
    } catch {
      setToast("Screen share cancelled or not permitted");
      setTimeout(() => setToast(""), 2500);
    }
  };

  const toggleRecording = () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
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
    } catch {
      setToast("Recording not supported in this browser");
      setTimeout(() => setToast(""), 2500);
    }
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
      camera.stream?.getTracks().forEach((track) => track.stop());
      microphone.stream?.getTracks().forEach((track) => track.stop());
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
    const text = chatInput.trim();
    const sender = displayName || "You";
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "chat", sender, text }));
    } else {
      setMessages((prev) => [...prev, { sender, text }]);
    }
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

  const waitingParticipants = participants.filter((p) => p.status === "waiting");
  const admittedParticipants = participants.filter((p) => p.status !== "waiting");
  const isWaitingGuest =
    !isHost &&
    participants.some(
      (p) =>
        p.display_name.toLowerCase() === (displayName || "").toLowerCase() &&
        p.status === "waiting"
    );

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
    (p) => p.display_name.toLowerCase() !== (displayName || "").toLowerCase()
  );

  const reaction = activeReaction && (
    <span
      key={activeReaction.id}
      className={`flex size-20 items-center justify-center rounded-full bg-black/55 text-5xl shadow-xl ${preferences.animateReactions ? "motion-safe:animate-[meeting-reaction-rise_var(--reaction-duration)_ease-out_both]" : ""}`}
      style={{ "--reaction-duration": `${reactionDurationMs}ms` } as React.CSSProperties}
    >
      <span aria-hidden="true">{activeReaction.emoji}</span>
      <span className="sr-only">{activeReaction.label} reaction</span>
    </span>
  );

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#131619] text-zinc-100">
      {/* Top Info Bar */}
      <header className="relative flex items-center justify-between border-b border-zinc-800 bg-[#1A1D21] px-4 py-2.5">
        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setActivePopover((p) => (p === "info" ? null : "info"))
            }
            className="flex items-center gap-2 rounded-full bg-zinc-800/80 px-3 py-1 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-zinc-500 text-[10px]">
              i
            </span>
            <span>{meeting?.title || "Zoom Meeting"}</span>
          </button>

          {activePopover === "info" && (
            <div className="absolute top-10 left-0 z-50 w-72 rounded-xl border border-zinc-700 bg-[#1E2228] p-4 text-xs shadow-2xl">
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
                className="mt-3 w-full rounded-lg bg-[#0B5CFF] py-1.5 font-medium text-white hover:bg-[#0047D1]"
              >
                Copy invite link
              </button>
            </div>
          )}
        </div>

        <div className="relative flex items-center gap-2">
          <span className="rounded-md bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-300">
            {formatTimer(elapsedSeconds)}
          </span>
          {hostSettings.lockMeeting && (
            <span className="rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-300">
              Locked
            </span>
          )}
          {hostSettings.waitingRoom && (
            <span className="hidden rounded-md bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400 sm:inline">
              Waiting Room On
            </span>
          )}
          <span
            title="Encrypted"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-400 hover:bg-zinc-800"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1 14l-3.5-3.5 1.41-1.41L11 13.17l4.59-4.59L17 10l-6 6z" />
            </svg>
          </span>
          <button
            type="button"
            title="My Notes"
            onClick={() =>
              setActivePopover((p) => (p === "notes" ? null : "notes"))
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
          <button
            type="button"
            title="View"
            onClick={() =>
              setActivePopover((p) => (p === "view" ? null : "view"))
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
          </button>

          {activePopover === "notes" && (
            <div className="absolute top-10 right-0 z-50 w-72 rounded-xl border border-zinc-700 bg-[#1E2228] p-4 text-xs shadow-2xl">
              <div className="font-semibold text-white">My Notes</div>
              <p className="mt-1 text-zinc-400">
                Take notes or use meeting transcript to create a personal summary.
              </p>
              <div className="mt-3 space-y-2">
                <label className="flex items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2">
                  <span>Use meeting transcript</span>
                  <input type="checkbox" defaultChecked className="accent-[#0B5CFF]" />
                </label>
                <label className="flex items-center justify-between rounded-lg bg-zinc-900/70 px-3 py-2">
                  <span>Auto-start note</span>
                  <input type="checkbox" className="accent-[#0B5CFF]" />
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
            <div className="absolute top-10 right-0 z-50 w-52 rounded-xl border border-zinc-700 bg-[#1E2228] py-1.5 text-xs shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setViewMode("speaker");
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-2 hover:bg-zinc-800"
              >
                <span>Speaker View</span>
                {viewMode === "speaker" && <span>✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode("gallery");
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-2 hover:bg-zinc-800"
              >
                <span>Gallery View</span>
                {viewMode === "gallery" && <span>✓</span>}
              </button>
              <div className="my-1 border-t border-zinc-700" />
              <button
                type="button"
                onClick={() => {
                  setHideSelfView((v) => !v);
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-2 hover:bg-zinc-800"
              >
                <span>{hideSelfView ? "Show Self View" : "Hide Self View"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  document.documentElement.requestFullscreen?.();
                  setActivePopover(null);
                }}
                className="flex w-full items-center justify-between px-3 py-2 hover:bg-zinc-800"
              >
                <span>Fullscreen</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {(statusBanner || !micOn) && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-40 -translate-x-1/2 rounded-xl bg-black/80 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {statusBanner || "Your mic is muted."}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 right-6 z-50 rounded-xl border border-emerald-500/30 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-emerald-400 shadow-lg">
          {toast}
        </div>
      )}

      {captionsOn && captionText && (
        <div className="fixed bottom-20 left-1/2 z-40 max-w-xl -translate-x-1/2 rounded-xl bg-black/80 px-4 py-2 text-center text-sm text-white shadow-lg">
          {captionText}
        </div>
      )}

      {whiteboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-white">Whiteboard</span>
                <div className="flex items-center gap-1.5">
                  {["#0B5CFF", "#FFFFFF", "#10B981", "#EF4444", "#F59E0B"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setWbColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-5 w-5 rounded-full border ${
                        wbColor === c ? "border-white ring-2 ring-[#0B5CFF]" : "border-zinc-600"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const canvas = wbCanvasRef.current;
                    const ctx = canvas?.getContext("2d");
                    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
                  }}
                  className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setWhiteboardOpen(false)}
                  className="rounded-lg bg-zinc-800 px-3 py-1 text-xs text-white hover:bg-zinc-700"
                >
                  Close
                </button>
              </div>
            </div>
            <canvas
              ref={wbCanvasRef}
              width={880}
              height={480}
              onMouseDown={(e) => {
                const canvas = wbCanvasRef.current;
                const ctx = canvas?.getContext("2d");
                if (!canvas || !ctx) return;
                const rect = canvas.getBoundingClientRect();
                ctx.strokeStyle = wbColor;
                ctx.lineWidth = 3;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(
                  ((e.clientX - rect.left) * canvas.width) / rect.width,
                  ((e.clientY - rect.top) * canvas.height) / rect.height
                );
                wbDrawingRef.current = true;
              }}
              onMouseMove={(e) => {
                if (!wbDrawingRef.current) return;
                const canvas = wbCanvasRef.current;
                const ctx = canvas?.getContext("2d");
                if (!canvas || !ctx) return;
                const rect = canvas.getBoundingClientRect();
                ctx.lineTo(
                  ((e.clientX - rect.left) * canvas.width) / rect.width,
                  ((e.clientY - rect.top) * canvas.height) / rect.height
                );
                ctx.stroke();
              }}
              onMouseUp={() => {
                wbDrawingRef.current = false;
              }}
              onMouseLeave={() => {
                wbDrawingRef.current = false;
              }}
              className="w-full cursor-crosshair bg-[#131619]"
            />
          </div>
        </div>
      )}

      {/* Main Video Grid + Side Panel */}
      <main className="flex flex-1 overflow-hidden">
        <div
          className={`relative grid min-w-0 flex-1 auto-rows-fr gap-4 p-4 ${
            viewMode === "speaker" || otherParticipants.length === 0
              ? "grid-cols-1"
              : "sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {/* Self-View Tile */}
          {!hideSelfView && (
            <div
              className={`relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl bg-[#1E2228] transition ${
                isSpeaking && micOn
                  ? "border-2 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.25)]"
                  : "border border-zinc-800"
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
              <div className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium">
                {displayName || "You"} (You) {!micOn && "• Muted"}
              </div>
            </div>
          )}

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
          {!preferences.reactionsByToolbar && <div role="status" className="pointer-events-none absolute inset-x-0 bottom-[16%] z-10 flex justify-center">{reaction}</div>}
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
                  : sidePanel === "notes"
                  ? "My Notes"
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
                {isHost && waitingParticipants.length > 0 && (
                  <div className="border-b border-zinc-800 bg-zinc-900/50 p-3">
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                      Waiting Room ({waitingParticipants.length})
                    </div>
                    <ul className="space-y-2 text-sm">
                      {waitingParticipants.map((p) => (
                        <li
                          key={p.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-zinc-950/70 px-3 py-2"
                        >
                          <span className="truncate">{p.display_name}</span>
                          <div className="flex shrink-0 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdmitParticipant(p.id)}
                              className="rounded bg-[#0B5CFF] px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-[#0047D1]"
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
                <button
            type="button"
            onClick={toggleRecording}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              recording
                ? "text-red-400 hover:bg-zinc-800"
                : "text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="7" />
            </svg>
            <span>{recording ? "Stop Rec" : "Record"}</span>
          </button>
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
            ) : sidePanel === "notes" ? (
              <div className="flex flex-1 flex-col p-4">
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
                    type="text"
                    disabled={!hostSettings.chat}
                    placeholder={
                      hostSettings.chat
                        ? "Type a message..."
                        : "Chat disabled by host"
                    }
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-[#0B5CFF] focus:outline-none disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!hostSettings.chat}
                    className="rounded-lg bg-[#0B5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0047D1] disabled:opacity-50"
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
      <footer className="relative flex flex-wrap items-center justify-between gap-y-1 border-t border-zinc-800 bg-[#1A1D21] px-2 py-2 sm:px-4">
        {preferences.reactionsByToolbar && <div role="status" className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 flex justify-center">{reaction}</div>}
        <div className="flex items-center gap-1">
          <MeetingMediaControl
            label={micOn ? "Audio" : "Unmute"}
            optionsLabel="Audio options"
            enabled={micOn}
            open={activePopover === "audio"}
            onToggle={microphone.toggle}
            onMenu={() => setActivePopover((current) => current === "audio" ? null : "audio")}
            icon={
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3m-3 0h6" />
              </svg>
            }
          >
            {microphone.unavailable && <p role="status" className="text-xs text-rose-200">Microphone unavailable. Check permissions or choose another device.</p>}
            <MeetingDeviceSelect label="Microphone" kind="audioinput" devices={devices} {...microphoneSelection} />
            <MeetingDeviceSelect label="Test speaker output" kind="audiooutput" devices={devices} {...speakerSelection} />
            <button type="button" onClick={() => openSettings("Audio")} className="rounded-lg px-2 py-1.5 text-left hover:bg-white/10">Audio settings</button>
          </MeetingMediaControl>
          <MeetingMediaControl
            label={camOn ? "Video" : "Start Video"}
            optionsLabel="Video options"
            enabled={camOn}
            open={activePopover === "video"}
            onToggle={camera.toggle}
            onMenu={() => setActivePopover((current) => current === "video" ? null : "video")}
            icon={
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" />
              </svg>
            }
          >
            {camera.unavailable && <p role="status" className="text-xs text-rose-200">Camera unavailable. Check permissions or choose another device.</p>}
            <MeetingDeviceSelect label="Camera" kind="videoinput" devices={devices} {...cameraSelection} />
            <button type="button" onClick={() => openSettings("Background")} className="rounded-lg px-2 py-1.5 text-left hover:bg-white/10">Preview appearance</button>
            <button type="button" onClick={() => openSettings("Video")} className="rounded-lg px-2 py-1.5 text-left hover:bg-white/10">Video settings</button>
          </MeetingMediaControl>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setSidePanel((p) => (p === "participants" ? null : "participants"))
            }
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              sidePanel === "participants"
                ? "bg-zinc-800 text-white"
                : "text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
            <span>Participants ({participants.length || 1})</span>
          </button>
          <button
            type="button"
            onClick={() => setSidePanel((p) => (p === "chat" ? null : "chat"))}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              sidePanel === "chat"
                ? "bg-zinc-800 text-white"
                : "text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Chat</span>
          </button>
          <div className="sm:relative">
            <button
              type="button"
              aria-expanded={activePopover === "react"}
              onClick={() =>
                setActivePopover((p) => (p === "react" ? null : "react"))
              }
              className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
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
                      setActiveReaction((previous) => ({
                        id: (previous?.id ?? 0) + 1,
                        emoji: reactionEmoji(emoji),
                        label,
                      }));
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
          <button
            type="button"
            onClick={toggleShareScreen}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              sharingScreen
                ? "text-emerald-400 hover:bg-zinc-800"
                : "text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <polyline points="8 21 12 17 16 21" />
            </svg>
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={toggleRecording}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
              recording
                ? "text-red-400 hover:bg-zinc-800"
                : "text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="7" />
            </svg>
            <span>{recording ? "Stop Rec" : "Record"}</span>
          </button>
          {isHost && (
            <button
              type="button"
              onClick={() =>
                setSidePanel((p) => (p === "host-tools" ? null : "host-tools"))
              }
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
                sidePanel === "host-tools"
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Host tools</span>
            </button>
          )}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setActivePopover((p) => (p === "more" ? null : "more"))
              }
              className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
              <span>More</span>
            </button>
            {activePopover === "more" && (
              <div className="absolute right-0 bottom-14 z-50 grid w-64 grid-cols-3 gap-2 rounded-xl border border-zinc-700 bg-[#1E2228] p-3 text-center text-[11px] shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setCaptionsOn((c) => !c);
                    setActivePopover(null);
                  }}
                  className="rounded-lg p-2 hover:bg-zinc-800"
                >
                  {captionsOn ? "Hide Captions" : "Show Captions"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWhiteboardOpen(true);
                    setActivePopover(null);
                  }}
                  className="rounded-lg p-2 hover:bg-zinc-800"
                >
                  Whiteboards
                </button>
                <button
                  type="button"
                  onClick={() => openSettings("General")}
                  className="rounded-lg p-2 hover:bg-zinc-800"
                >
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="col-span-2 rounded-lg p-2 hover:bg-zinc-800"
                >
                  Stop Incoming Video
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLeave}
          className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-500"
        >
          End
        </button>
      </footer>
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
