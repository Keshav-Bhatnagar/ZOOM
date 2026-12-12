"use client";

import { useRef, useState } from "react";

const COLORS = ["#0B5CFF", "#FFFFFF", "#10B981", "#EF4444", "#F59E0B"];

export function WhiteboardModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [wbColor, setWbColor] = useState("#0B5CFF");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  if (!open) return null;

  const getCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-white">Whiteboard</span>
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setWbColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-5 w-5 rounded-full border ${
                    wbColor === c
                      ? "border-white ring-2 ring-[#0B5CFF]"
                      : "border-zinc-600"
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const canvas = canvasRef.current;
                const ctx = canvas?.getContext("2d");
                if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
              }}
              className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-zinc-800 px-3 py-1 text-xs text-white hover:bg-zinc-700"
            >
              Close
            </button>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          width={880}
          height={480}
          onMouseDown={(e) => {
            const ctx = canvasRef.current?.getContext("2d");
            if (!ctx) return;
            const { x, y } = getCoords(e);
            ctx.strokeStyle = wbColor;
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(x, y);
            drawingRef.current = true;
          }}
          onMouseMove={(e) => {
            if (!drawingRef.current) return;
            const ctx = canvasRef.current?.getContext("2d");
            if (!ctx) return;
            const { x, y } = getCoords(e);
            ctx.lineTo(x, y);
            ctx.stroke();
          }}
          onMouseUp={() => {
            drawingRef.current = false;
          }}
          onMouseLeave={() => {
            drawingRef.current = false;
          }}
          className="w-full cursor-crosshair bg-[#131619]"
        />
      </div>
    </div>
  );
}
