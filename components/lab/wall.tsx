"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useReducedMotion } from "@/components/use-reduced-motion";
import { cn } from "@/lib/utils";
import { startWall } from "./wall-engine";
import { WallCorners } from "./wall-corners";
import { WALL_SHAPE, WallStill } from "./wall-still";

const TIMES = ["", "once", "twice", "three times", "four times", "five times"];
/** A finger that lifts within this many milliseconds was a knock. */
const TAP = 260;

/**
 * Somebody behind the wall. Hilman wanted people to push through a white
 * wall at an event, with nothing but a projector; this is that wall in a
 * browser, and it pays attention. A hand meets yours, a face comes to look
 * when you hold still, and it knocks back as often as you do. Filling the
 * screen makes it a projection: four corners to drag onto a real wall, and
 * somebody who keeps busy by themselves.
 *
 * Without WebGL it is a still picture that says so. With reduced motion
 * nobody comes to look on their own; what you start yourself still answers.
 */
export function Wall() {
  const frame = useRef<HTMLDivElement>(null);
  const filler = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof startWall>>(null);
  const down = useRef<{ id: number; at: number; x: number; y: number; rests: ReturnType<typeof setTimeout> | undefined } | null>(null);
  const reduced = useReducedMotion();
  const [state, setState] = useState<"asleep" | "awake" | "cannot">("asleep");
  const [answer, setAnswer] = useState("");
  const [fills, setFills] = useState(false);
  const [projected, setProjected] = useState(false);

  useEffect(() => {
    const wall = startWall(canvas.current!, { onAnswer: (knocks) => setAnswer(`Somebody knocks back ${TIMES[knocks]}.`) });
    engine.current = wall;
    setState(wall ? "awake" : "cannot");
    setFills(Boolean(wall) && document.fullscreenEnabled);
    const change = () => {
      const on = document.fullscreenElement === frame.current;
      setProjected((before) => {
        // Whoever came in with the keyboard goes on from the button they pressed.
        if (before && !on) requestAnimationFrame(() => filler.current?.focus({ preventScroll: true }));
        return on;
      });
      wall?.project(on);
    };
    document.addEventListener("fullscreenchange", change);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      wall?.stop();
      engine.current = null;
    };
  }, []);

  // The first time it is really in view, somebody has a look at who is there.
  useEffect(() => {
    if (state !== "awake" || reduced) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      engine.current?.hello();
    }, { threshold: 0.6 });
    seen.observe(canvas.current!);
    return () => seen.disconnect();
  }, [state, reduced]);

  /** Where on the wall, also while the wall is pulled out of shape. */
  const place = ({ nativeEvent: { offsetX, offsetY }, currentTarget }: PointerEvent) => ({ x: offsetX / currentTarget.clientWidth, y: offsetY / currentTarget.clientHeight });

  const onPointerDown = (event: PointerEvent) => {
    const at = place(event);
    // A finger that stays is a hand on the wall; one that is gone at once knocked.
    const rests = event.pointerType === "mouse" ? undefined : setTimeout(() => engine.current?.touch(at), TAP);
    down.current = { id: event.pointerId, at: event.timeStamp, ...at, rests };
  };
  const onPointerMove = (event: PointerEvent) => {
    const at = place(event);
    if (event.pointerType === "mouse") return engine.current?.touch(at);
    if (down.current?.id !== event.pointerId || Math.hypot(at.x - down.current.x, at.y - down.current.y) < 0.03) return;
    clearTimeout(down.current.rests);
    engine.current?.touch(at);
  };
  const onPointerUp = (event: PointerEvent) => {
    const start = down.current;
    down.current = null;
    clearTimeout(start?.rests);
    if (event.pointerType !== "mouse") engine.current?.touch(null);
    if (start?.id === event.pointerId && event.timeStamp - start.at < TAP) engine.current?.knock(place(event));
  };
  const onPointerGone = () => {
    clearTimeout(down.current?.rests);
    down.current = null;
    engine.current?.touch(null);
  };

  // What it answered stands there for a moment, and then the invitation again.
  useEffect(() => {
    if (!answer) return;
    const timer = setTimeout(() => setAnswer(""), 6000);
    return () => clearTimeout(timer);
  }, [answer]);

  const button = "notebook-choice min-h-11 rounded-md border border-line-strong px-4 text-sm font-medium text-ink transition-colors hover:border-pen hover:text-pen";

  return (
    <div>
      <div ref={frame} className={projected ? "relative h-full w-full overflow-hidden bg-black" : WALL_SHAPE}>
        {!projected && <WallStill />}
        <canvas
          ref={canvas}
          role="img"
          aria-label="A plain wall with a hand pushing through it from behind, as if the wall were cloth. It follows a pointer or a finger, and knocks back."
          className={cn("absolute inset-0 h-full w-full cursor-pointer select-none [-webkit-touch-callout:none]", projected ? "touch-none" : "touch-pan-y", "transition-opacity duration-500 motion-reduce:transition-none", state === "awake" ? "opacity-100" : "opacity-0", state === "cannot" && "hidden")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerGone}
          onPointerCancel={onPointerGone}
          onContextMenu={(event) => event.preventDefault()}
        />
        {projected && <WallCorners canvas={canvas} />}
      </div>
      <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-1 sm:mt-3">
        {state === "cannot"
          ? <p className="text-sm text-soft">This wall needs WebGL, and this browser has it switched off.</p>
          : <p className="font-hand text-xl leading-tight text-soft">{answer ? answer.toLowerCase().replace(".", "") : "touch the wall, or knock on it"}</p>}
        <p aria-live="polite" className="sr-only">{answer}</p>
        {state === "awake" && (
          <div className="flex gap-2">
            <button type="button" className={button} onClick={() => engine.current?.knock({ x: 0.42 + Math.random() * 0.1, y: 0.5 })}>Knock</button>
            {fills && <button ref={filler} type="button" className={button} onClick={() => frame.current?.requestFullscreen().catch(() => {
              setFills(false);
              setAnswer("This browser won’t let me fill the screen.");
            })}>Fill the screen</button>}
          </div>
        )}
      </div>
    </div>
  );
}
