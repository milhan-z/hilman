"use client";

import { useEffect, useRef, useState } from "react";

type Pen = "pen" | "highlighter" | "redpen";

const PENS: Record<Pen, { label: string; varName: string; width: number; alpha: number }> = {
  pen: { label: "Ink pen", varName: "--ink", width: 2.5, alpha: 1 },
  highlighter: { label: "Highlighter", varName: "--hl", width: 16, alpha: 0.5 },
  redpen: { label: "Red pen", varName: "--red", width: 2.5, alpha: 1 },
};

/**
 * Doodle Pad: a ruled notebook page you can actually draw on, with the
 * site's three pens. It is paper in both themes, so ink is always dark on it.
 * Works with mouse, touch, and stylus.
 */
export function DoodlePad() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pen, setPen] = useState<Pen>("pen");
  const penRef = useRef<Pen>("pen");
  penRef.current = pen;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let drawing = false;
    let lx = 0;
    let ly = 0;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      // keep existing drawing on resize
      const prev = ctx!.getImageData(0, 0, canvas!.width, canvas!.height);
      canvas!.width = rect.width * dpr;
      canvas!.height = rect.height * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.putImageData(prev, 0, 0);
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
    }
    resize();

    function pos(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function down(e: PointerEvent) {
      drawing = true;
      canvas!.setPointerCapture(e.pointerId);
      const p = pos(e);
      lx = p.x;
      ly = p.y;
    }
    function move(e: PointerEvent) {
      if (!drawing) return;
      const p = pos(e);
      const tool = PENS[penRef.current];
      const color = getComputedStyle(canvas!).getPropertyValue(tool.varName).trim();
      ctx!.strokeStyle = color;
      ctx!.lineWidth = tool.width;
      ctx!.globalAlpha = tool.alpha;
      ctx!.beginPath();
      ctx!.moveTo(lx, ly);
      ctx!.lineTo(p.x, p.y);
      ctx!.stroke();
      ctx!.globalAlpha = 1;
      lx = p.x;
      ly = p.y;
    }
    function up() {
      drawing = false;
    }

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    window.addEventListener("resize", resize);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", resize);
    };
  }, []);

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return (
    <div data-theme="light" className="overflow-hidden rounded-md bg-cream text-ink">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
        {(Object.keys(PENS) as Pen[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setPen(key)}
            aria-pressed={pen === key}
            /* 44px on a phone. These are the tools of an experiment whose
               whole point is drawing with a finger, and 36px is smaller than
               the finger doing it. They stay compact once there is a pointer. */
            className={`min-h-11 rounded-full border px-4 py-1 text-xs font-medium transition-colors duration-fast sm:min-h-[36px] sm:px-3.5 ${
              pen === key
                ? "border-transparent bg-hl text-hl-ink"
                : "border-line-strong text-soft hover:border-ink hover:text-ink"
            }`}
          >
            {PENS[key].label}
          </button>
        ))}
        <button
          type="button"
          onClick={clear}
          className="ml-auto min-h-11 rounded-full px-4 py-1 text-xs font-medium text-red transition-colors hover:bg-red-soft sm:min-h-[36px] sm:px-3.5"
        >
          Tear page out
        </button>
      </div>
      <canvas
        ref={canvasRef}
        className="ruled h-[250px] w-full cursor-crosshair touch-none sm:h-[380px]"
        aria-label="Doodle pad. Draw with the ink pen, highlighter, or red pen."
        role="img"
      />
    </div>
  );
}
