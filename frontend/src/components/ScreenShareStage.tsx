"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type AnnotateTool = "pointer" | "pen" | "stamp" | "spotlight" | "eraser";

export type AnnotationOp =
  | {
      kind: "segment";
      from: { x: number; y: number };
      to: { x: number; y: number };
      color: string;
      width: number;
      eraser: boolean;
    }
  | {
      kind: "stamp";
      point: { x: number; y: number };
      color: string;
    }
  | { kind: "clear" };

const COLORS = [
  { name: "Cyan", value: "#38bdf8" },
  { name: "Red", value: "#f87171" },
  { name: "Green", value: "#4ade80" },
  { name: "Yellow", value: "#facc15" },
  { name: "Blue", value: "#3b82f6" },
  { name: "White", value: "#ffffff" },
];

const WIDTHS = [
  { label: "Thin", size: 2.5 },
  { label: "Medium", size: 4.5 },
  { label: "Thick", size: 8 },
];

export function ScreenShareStage({
  screenStream,
  mode = "screen",
  defaultAnnotateOpen = false,
  viewerName,
  canAnnotate = true,
  allowParticipantAnnotate = false,
  onToggleParticipantAnnotate,
  onAnnotationOp,
  registerRemoteAnnotateHandler,
  onStopShare,
}: {
  screenStream: MediaStream | null;
  mode?: "screen" | "board";
  defaultAnnotateOpen?: boolean;
  viewerName?: string;
  canAnnotate?: boolean;
  allowParticipantAnnotate?: boolean;
  onToggleParticipantAnnotate?: () => void;
  onAnnotationOp?: (op: AnnotationOp) => void;
  registerRemoteAnnotateHandler?: (handler: ((op: AnnotationOp) => void) | null) => void;
  onStopShare?: () => void;
}) {
  const isViewer = Boolean(viewerName);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);

  const [annotateOpen, setAnnotateOpen] = useState(defaultAnnotateOpen);
  const effectiveAnnotateOpen = canAnnotate && annotateOpen;
  const [tool, setTool] = useState<AnnotateTool>("pen");
  const [colorIdx, setColorIdx] = useState(0);
  const [widthIdx, setWidthIdx] = useState(1);
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [spotlightPos, setSpotlightPos] = useState<{ x: number; y: number } | null>(
    null
  );

  // Use synchronous refs for active pointer drawing so fast strokes never lag behind React state
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const redoRef = useRef<ImageData[]>([]);

  const activeColor = COLORS[colorIdx].value;
  const activeWidth = WIDTHS[widthIdx].size;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !screenStream) return;
    if (el.srcObject !== screenStream) {
      el.srcObject = screenStream;
      el.play().catch(() => {});
    }
  }, [screenStream]);

  const positionAnnotationSurface = useCallback(() => {
    const container = stageRef.current;
    const surface = surfaceRef.current;
    if (!surface || !container) return;
    const rect = container.getBoundingClientRect();
    const video = videoRef.current;
    const aspect = video?.videoWidth && video.videoHeight
      ? video.videoWidth / video.videoHeight
      : null;
    surface.style.width = `${aspect ? Math.min(rect.width, rect.height * aspect) : rect.width}px`;
    surface.style.height = `${aspect ? Math.min(rect.height, rect.width / aspect) : rect.height}px`;
  }, []);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;
    const video = videoRef.current;
    positionAnnotationSurface();
    const observer = new ResizeObserver(positionAnnotationSurface);
    observer.observe(container);
    video?.addEventListener("resize", positionAnnotationSurface);
    return () => {
      observer.disconnect();
      video?.removeEventListener("resize", positionAnnotationSurface);
    };
  }, [positionAnnotationSurface, screenStream]);

  const pushHistorySnapshot = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) return;
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (historyRef.current.length > 30) historyRef.current.shift();
    redoRef.current = [];
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    const prev = historyRef.current.pop();
    if (!canvas || !ctx || !prev) return;
    redoRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    ctx.putImageData(prev, 0, 0);
  };

  const handleRedo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    const next = redoRef.current.pop();
    if (!canvas || !ctx || !next) return;
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    ctx.putImageData(next, 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return;
    pushHistorySnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onAnnotationOp?.({ kind: "clear" });
  };

  const handleSaveAnnotatedFrame = () => {
    const video = videoRef.current;
    const overlay = canvasRef.current;
    if (!overlay || overlay.width === 0 || overlay.height === 0) return;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = video?.videoWidth || overlay.width;
    exportCanvas.height = video?.videoHeight || overlay.height;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0b0d10";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    if (video && video.readyState >= 2) ctx.drawImage(video, 0, 0, exportCanvas.width, exportCanvas.height);

    ctx.drawImage(overlay, 0, 0, exportCanvas.width, exportCanvas.height);
    const link = document.createElement("a");
    link.download = `zoom-annotation-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL("image/png");
    link.click();
    setMoreMenuOpen(false);
  };

  const getPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const drawSegmentWithStyle = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      from: { x: number; y: number },
      to: { x: number; y: number },
      color: string,
      width: number,
      eraser: boolean
    ) => {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (eraser) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = Math.max(18, width * 4.5);
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
      }
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    },
    []
  );

  const drawStampAt = useCallback(
    (ctx: CanvasRenderingContext2D, pt: { x: number; y: number }, color: string) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pt.x - 9, pt.y + 1);
      ctx.lineTo(pt.x - 2, pt.y + 8);
      ctx.lineTo(pt.x + 11, pt.y - 8);
      ctx.stroke();
      ctx.restore();
    },
    []
  );

  useEffect(() => {
    if (!registerRemoteAnnotateHandler) return;
    const applyRemoteOp = (op: AnnotationOp) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d", { willReadFrequently: true });
      if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) return;

      if (op.kind === "clear") {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      if (op.kind === "stamp") {
        drawStampAt(
          ctx,
          { x: op.point.x * canvas.width, y: op.point.y * canvas.height },
          op.color
        );
        return;
      }
      drawSegmentWithStyle(
        ctx,
        { x: op.from.x * canvas.width, y: op.from.y * canvas.height },
        { x: op.to.x * canvas.width, y: op.to.y * canvas.height },
        op.color,
        op.width,
        op.eraser
      );
    };
    registerRemoteAnnotateHandler(applyRemoteOp);
    return () => registerRemoteAnnotateHandler(null);
  }, [drawSegmentWithStyle, drawStampAt, registerRemoteAnnotateHandler]);

  const toNormalized = (canvas: HTMLCanvasElement, pt: { x: number; y: number }) => ({
    x: pt.x / Math.max(1, canvas.width),
    y: pt.y / Math.max(1, canvas.height),
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!effectiveAnnotateOpen || tool === "pointer" || tool === "spotlight") return;
    setColorMenuOpen(false);
    setMoreMenuOpen(false);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    pushHistorySnapshot();
    const pt = getPoint(e.clientX, e.clientY);

    if (tool === "stamp") {
      drawStampAt(ctx, pt, activeColor);
      onAnnotationOp?.({
        kind: "stamp",
        point: toNormalized(canvas, pt),
        color: activeColor,
      });
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    const nextPt = { x: pt.x + 0.01, y: pt.y };
    const isEraser = tool === "eraser";
    drawSegmentWithStyle(ctx, pt, nextPt, activeColor, activeWidth, isEraser);
    onAnnotationOp?.({
      kind: "segment",
      from: toNormalized(canvas, pt),
      to: toNormalized(canvas, nextPt),
      color: activeColor,
      width: activeWidth,
      eraser: isEraser,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!effectiveAnnotateOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (tool === "spotlight") {
      setSpotlightPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      return;
    }

    if (!isDrawingRef.current || !lastPointRef.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pt = getPoint(e.clientX, e.clientY);
    const isEraser = tool === "eraser";
    drawSegmentWithStyle(ctx, lastPointRef.current, pt, activeColor, activeWidth, isEraser);
    onAnnotationOp?.({
      kind: "segment",
      from: toNormalized(canvas, lastPointRef.current),
      to: toNormalized(canvas, pt),
      color: activeColor,
      width: activeWidth,
      eraser: isEraser,
    });
    lastPointRef.current = pt;
  };

  const stopStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    if (e && canvasRef.current?.hasPointerCapture(e.pointerId)) {
      canvasRef.current.releasePointerCapture(e.pointerId);
    }
  };

  const interactiveCanvas = effectiveAnnotateOpen && tool !== "pointer";

  return (
    <div
      ref={stageRef}
      className="relative flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-[#0b0d10]"
    >
      {screenStream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={positionAnnotationSurface}
          className="h-full w-full object-contain"
        />
      ) : (
        <div
          aria-label="Interactive whiteboard surface"
          className="h-full w-full bg-[#16181c]"
        />
      )}

      {/* Persistent Annotation Canvas (stays mounted when toolbar toggles so edits persist) */}
      <div ref={surfaceRef} className="pointer-events-none absolute top-1/2 left-1/2 z-10 h-full w-full -translate-x-1/2 -translate-y-1/2">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopStroke}
        onPointerCancel={stopStroke}
        onPointerLeave={() => {
          stopStroke();
          setSpotlightPos(null);
        }}
        className={`absolute inset-0 z-10 h-full w-full touch-none ${
          interactiveCanvas
            ? tool === "spotlight"
              ? "cursor-none pointer-events-auto"
              : "cursor-crosshair pointer-events-auto"
            : "pointer-events-none"
        }`}
      />

      {effectiveAnnotateOpen && tool === "spotlight" && spotlightPos && (
        <div
          aria-hidden="true"
          style={{
            left: `${spotlightPos.x}px`,
            top: `${spotlightPos.y}px`,
          }}
          className="pointer-events-none absolute z-20 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-red-400 bg-red-500/25 shadow-[0_0_14px_rgba(248,113,113,0.75)]"
        />
      )}
      </div>

      {/* Top Floating Zoom Screen Share Banner + Stop Share / Annotation Permission */}
      <div className="absolute inset-x-2 top-2.5 z-30 mx-auto flex w-fit max-w-[calc(100%-1rem)] flex-wrap items-center justify-center overflow-hidden rounded-lg border border-zinc-700/80 bg-[#181b20]/95 shadow-xl">
        <div
          className={`flex items-center gap-2 px-3 py-1 text-xs font-medium text-white ${
            isViewer ? "bg-[#181b20]" : "bg-[#1a8744]"
          }`}
        >
          {isViewer ? (
            <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          ) : (
            <svg
              aria-hidden="true"
              className="size-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="4" width="18" height="14" rx="2" />
              <path d="M12 14V8m0 0-3 3m3-3 3 3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <span>
            {isViewer
              ? mode === "board"
                ? `You are viewing ${viewerName}'s whiteboard`
                : `You are viewing ${viewerName}'s screen`
              : mode === "board"
                ? "You are sharing whiteboard"
                : "You are screen sharing"}
          </span>
        </div>
        {!isViewer && onToggleParticipantAnnotate && (
          <button
            type="button"
            onClick={onToggleParticipantAnnotate}
            title={
              allowParticipantAnnotate
                ? "Disable participant annotation"
                : "Allow participants to annotate"
            }
            className={`border-l border-zinc-700 px-2.5 py-1 text-xs font-medium transition-colors ${
              allowParticipantAnnotate
                ? "bg-[#0d6bde] text-white hover:bg-[#0b5ec4]"
                : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            {allowParticipantAnnotate ? "Annotate: Allowed" : "Allow Annotate"}
          </button>
        )}
        {!isViewer && onStopShare && (
          <button
            type="button"
            onClick={onStopShare}
            className="bg-[#dc2626] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#b91c1c]"
          >
            Stop Share
          </button>
        )}
      </div>

      {/* Bottom-left Floating Annotate Toggle Button matching Zoom */}
      {canAnnotate && !effectiveAnnotateOpen && (
        <button
          type="button"
          aria-label="Open annotation tools"
          title="Annotate"
          onClick={() => setAnnotateOpen(true)}
          className="absolute bottom-3 left-3 z-30 inline-flex min-h-10 items-center gap-2 rounded-full border border-zinc-700/80 bg-[#242426] px-3 text-xs font-semibold text-[#15c872] shadow-lg transition-colors hover:bg-[#323236]"
        >
          <svg
            aria-hidden="true"
            className="size-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 20h16" />
            <path d="M15.5 4.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4 9.5-9.5Z" />
          </svg>
          Annotate
        </button>
      )}

      {/* Left Vertical Floating Annotate Toolbar matching Zoom screenshot */}
      {effectiveAnnotateOpen && (
        <div
          aria-label="Annotation toolbar"
          className="absolute inset-x-2 bottom-2 z-30 mx-auto flex w-fit max-w-[calc(100%-1rem)] flex-wrap items-center justify-center gap-1 rounded-xl border border-zinc-600/80 bg-[#242426]/95 p-1.5 text-zinc-200 shadow-2xl"
        >
          <button
            type="button"
            aria-label="Mouse pointer"
            title="Mouse"
            onClick={() => setTool("pointer")}
            className={`grid size-8 place-items-center rounded-lg transition-colors ${
              tool === "pointer" ? "bg-[#0d6bde] text-white" : "hover:bg-zinc-700"
            }`}
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
              <path d="m5 3 14 9-6.5 1.8L9 20 5 3Z" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Draw pen"
            title="Draw"
            onClick={() => setTool("pen")}
            className={`grid size-8 place-items-center rounded-lg transition-colors ${
              tool === "pen" ? "bg-[#0d6bde] text-white" : "hover:bg-zinc-700"
            }`}
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Checkmark stamp"
            title="Stamp"
            onClick={() => setTool("stamp")}
            className={`grid size-8 place-items-center rounded-lg transition-colors ${
              tool === "stamp" ? "bg-[#0d6bde] text-white" : "hover:bg-zinc-700"
            }`}
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Spotlight pointer"
            title="Spotlight"
            onClick={() => setTool("spotlight")}
            className={`grid size-8 place-items-center rounded-lg transition-colors ${
              tool === "spotlight" ? "bg-[#0d6bde] text-white" : "hover:bg-zinc-700"
            }`}
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Eraser"
            title="Eraser"
            onClick={() => setTool("eraser")}
            className={`grid size-8 place-items-center rounded-lg transition-colors ${
              tool === "eraser" ? "bg-[#0d6bde] text-white" : "hover:bg-zinc-700"
            }`}
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
              <path d="M22 21H7" />
            </svg>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label={`Change annotation color (${COLORS[colorIdx].name})`}
              title={`Color: ${COLORS[colorIdx].name}`}
              onClick={() => {
                setColorMenuOpen((prev) => !prev);
                setMoreMenuOpen(false);
              }}
              className="grid size-8 place-items-center rounded-lg hover:bg-zinc-700"
            >
              <span
                className="size-4 rounded-full border border-white/40"
                style={{ backgroundColor: activeColor }}
              />
            </button>
            {colorMenuOpen && (
              <div className="absolute bottom-full left-1/2 z-40 mb-2 flex -translate-x-1/2 items-center gap-1.5 rounded-xl border border-zinc-600/80 bg-[#242426] px-2.5 py-2 shadow-2xl">
                {COLORS.map((swatch, idx) => (
                  <button
                    key={swatch.name}
                    type="button"
                    aria-label={swatch.name}
                    onClick={() => {
                      setColorIdx(idx);
                      if (tool === "pointer" || tool === "eraser") setTool("pen");
                      setColorMenuOpen(false);
                    }}
                    className={`size-5 rounded-full border transition-transform hover:scale-110 ${
                      idx === colorIdx ? "border-white ring-2 ring-[#0d6bde]" : "border-white/30"
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="Undo annotation"
            title="Undo"
            onClick={handleUndo}
            className="grid size-8 place-items-center rounded-lg hover:bg-zinc-700"
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Redo annotation"
            title="Redo"
            onClick={handleRedo}
            className="grid size-8 place-items-center rounded-lg hover:bg-zinc-700"
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 14 5-5-5-5" />
              <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Clear annotations"
            title="Clear"
            onClick={handleClear}
            className="grid size-8 place-items-center rounded-lg hover:bg-zinc-700"
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18M8 6V4h8v2m-1 0v14H9V6m3 4v6" />
            </svg>
          </button>

          <div className="my-0.5 h-px w-5 bg-zinc-600" />

          <div className="relative">
            <button
              type="button"
              aria-label="Annotation options"
              title="More options"
              onClick={() => {
                setMoreMenuOpen((prev) => !prev);
                setColorMenuOpen(false);
              }}
              className="grid size-8 place-items-center rounded-lg hover:bg-zinc-700"
            >
              <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="6" cy="12" r="1.6" />
                <circle cx="12" cy="12" r="1.6" />
                <circle cx="18" cy="12" r="1.6" />
              </svg>
            </button>
            {moreMenuOpen && (
              <div className="absolute right-0 bottom-full z-40 mb-2 w-44 rounded-xl border border-zinc-600/80 bg-[#242426] p-2 text-xs text-zinc-200 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Stroke width
                </div>
                <div className="mt-1 grid grid-cols-3 gap-1 px-1">
                  {WIDTHS.map((w, idx) => (
                    <button
                      key={w.label}
                      type="button"
                      onClick={() => {
                        setWidthIdx(idx);
                        setMoreMenuOpen(false);
                      }}
                      className={`rounded-md py-1 text-[11px] font-medium ${
                        idx === widthIdx
                          ? "bg-[#0d6bde] text-white"
                          : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
                <div className="my-1.5 border-t border-zinc-700" />
                <button
                  type="button"
                  onClick={handleSaveAnnotatedFrame}
                  className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-zinc-700"
                >
                  Save screenshot (.png)
                </button>
                {!isViewer && onToggleParticipantAnnotate && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleParticipantAnnotate();
                      setMoreMenuOpen(false);
                    }}
                    className="mt-1 block w-full rounded-lg px-2 py-1.5 text-left hover:bg-zinc-700"
                  >
                    {allowParticipantAnnotate
                      ? "Disable participant annotation"
                      : "Allow participants to annotate"}
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="Close annotation toolbar"
            title="Close"
            onClick={() => {
              setColorMenuOpen(false);
              setMoreMenuOpen(false);
              setAnnotateOpen(false);
            }}
            className="grid size-7 place-items-center rounded-md bg-[#dc2626] text-white transition-colors hover:bg-[#b91c1c]"
          >
            <svg aria-hidden="true" className="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m6 6 8 8M14 6l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
