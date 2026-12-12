"use client";

import { useEffect, useRef, useState } from "react";

export function MeetingCameraPreview({ stream, enabled, unavailable, initials, mirrored = false, softened = false, compact = false }: {
  stream: MediaStream | null;
  enabled: boolean;
  unavailable: boolean;
  initials: string;
  mirrored?: boolean;
  softened?: boolean;
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playingStream, setPlayingStream] = useState<MediaStream | null>(null);
  const [failedStream, setFailedStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    let active = true;
    video.srcObject = stream;
    video.play().catch(() => {
      if (active) setFailedStream(stream);
    });
    return () => {
      active = false;
      video.srcObject = null;
    };
  }, [stream]);

  const visible = Boolean(enabled && stream && playingStream === stream && failedStream !== stream);
  const failed = unavailable || Boolean(stream && failedStream === stream);
  const message = failed ? "Camera unavailable" : enabled ? "Starting camera…" : "";

  return (
    <>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        onPlaying={() => {
          setPlayingStream(stream);
          setFailedStream(null);
        }}
        onError={() => setFailedStream(stream)}
        className={`absolute inset-0 size-full object-contain ${visible ? "opacity-100" : "opacity-0"} ${mirrored ? "-scale-x-100" : ""} ${softened ? "blur-sm" : ""}`}
      />
      {!visible && (
        <div className="relative flex flex-col items-center gap-1.5 px-3 text-center">
          <div
            className={`grid place-items-center bg-[#9c3ee6] font-normal text-white shadow-xs ${
              compact
                ? "size-10 rounded-[8px] text-xs"
                : "size-[76px] rounded-[10px] text-2xl"
            }`}
          >
            {initials}
          </div>
          {!compact && message && (
            <p role="status" className="text-xs text-zinc-400">
              {message}
            </p>
          )}
        </div>
      )}
    </>
  );
}
