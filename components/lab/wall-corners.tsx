"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { fits, pin, type Corner, type Corners } from "@/lib/wall/pin";

const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
/** In parts of the screen, a little inside it so that they can be grabbed. */
const START: Corners = [[0.05, 0.07], [0.95, 0.07], [0.95, 0.93], [0.05, 0.93]];
const KEPT = "hilman-wall-corners";
/** The handles must not end up on somebody's wall. */
const HIDES = 4000;

function kept(): Corners {
  try {
    const corners = JSON.parse(localStorage.getItem(KEPT) ?? "null");
    if (Array.isArray(corners) && corners.length === 4 && corners.every((corner) => Array.isArray(corner) && corner.length === 2 && corner.every((part) => part >= 0 && part <= 1)) && fits(corners as Corners)) return corners as Corners;
  } catch {
    // Private windows have nothing to remember.
  }
  return START;
}

/**
 * Four corners to drag until the projected picture sits on a real wall, a
 * door or a box. They work with the arrow keys too, and are remembered for
 * the next time the same projector stands in the same place.
 */
export function WallCorners({ canvas }: { canvas: RefObject<HTMLCanvasElement | null> }) {
  const [corners, setCorners] = useState<Corners>(kept);
  const [shown, setShown] = useState(true);
  const held = useRef<number | null>(null);

  useEffect(() => {
    const wall = canvas.current;
    if (!wall) return;
    const lay = () => {
      const { clientWidth: width, clientHeight: height } = wall;
      wall.style.transform = pin(width, height, corners.map(([x, y]) => [x * width, y * height]) as Corners);
    };
    wall.style.transformOrigin = "0 0";
    lay();
    try {
      localStorage.setItem(KEPT, JSON.stringify(corners));
    } catch {
      // Then they are only remembered until the page is closed.
    }
    window.addEventListener("resize", lay);
    return () => {
      window.removeEventListener("resize", lay);
      wall.style.transform = "";
    };
  }, [canvas, corners]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = () => {
      setShown(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShown(false), HIDES);
    };
    show();
    window.addEventListener("pointermove", show);
    window.addEventListener("pointerdown", show);
    window.addEventListener("keydown", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", show);
      window.removeEventListener("pointerdown", show);
      window.removeEventListener("keydown", show);
    };
  }, []);

  const move = (which: number, [x, y]: Corner) =>
    setCorners((now) => {
      const next = now.map((corner, i) => (i === which ? [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))] : corner)) as Corners;
      return fits(next) ? next : now;
    });
  const drag = (which: number) => (event: PointerEvent) => {
    if (held.current === which) move(which, [event.clientX / window.innerWidth, event.clientY / window.innerHeight]);
  };
  const nudge = (which: number) => (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.002 : 0.01;
    const by = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, Corner>)[event.key];
    if (!by) return;
    event.preventDefault();
    move(which, [corners[which][0] + by[0], corners[which][1] + by[1]]);
  };
  const button = "min-h-11 rounded-md border border-white/40 px-4 text-sm font-medium text-white hover:border-white";

  return (
    <div className={cn("absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none", shown ? "pointer-events-none opacity-100" : "cursor-none opacity-0")}>
      {corners.map(([x, y], which) => (
        <button
          key={NAMES[which]}
          type="button"
          aria-label={`${NAMES[which]} corner. Drag it, or use the arrow keys.`}
          className="pointer-events-auto absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full border-2 border-white bg-black/50 after:absolute after:left-1/2 after:top-1/2 after:h-2 after:w-2 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-hl"
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          onPointerDown={(event) => {
            held.current = which;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={drag(which)}
          onPointerUp={() => (held.current = null)}
          onPointerCancel={() => (held.current = null)}
          onKeyDown={nudge(which)}
        />
      ))}
      <div className="pointer-events-auto absolute bottom-6 left-1/2 flex max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-md bg-black/80 px-4 py-3 text-white">
        <p className="text-sm">Drag the corners onto your wall. This goes away by itself.</p>
        <button type="button" className={button} onClick={() => setCorners(START)}>Start over</button>
        <button type="button" autoFocus className={button} onClick={() => document.exitFullscreen()}>Leave</button>
      </div>
    </div>
  );
}
