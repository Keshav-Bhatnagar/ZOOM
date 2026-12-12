"use client";

import { useEffect, useRef, useState } from "react";

export function MeetingCameraPreview({ stream, enabled, unavailable, initials, mirrored = false, softened = false }: {
  stream: MediaStream | null;
  enabled: boolean;
  unavailable: boolean;
  initials: string;
  mirrored?: boolean;
  softened?: boolean;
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
        className={`absolute inset-0 size-full object-cover ${visible ? "opacity-100" : "opacity-0"} ${mirrored ? "-scale-x-100" : ""} ${softened ? "blur-sm" : ""}`}
      />
      {!visible && (
        <div className="relative flex flex-col items-center gap-2 px-4 text-center">
          <div className="grid size-20 place-items-center rounded-full bg-[#0B5CFF] text-2xl font-bold text-white">
            {initials}
          </div>
          {message && <p role="status" className="text-xs text-zinc-300">{message}</p>}
        </div>
      )}
    </>
  );
}
