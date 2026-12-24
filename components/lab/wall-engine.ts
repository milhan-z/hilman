import { createSheet, dent, lift, press, relief, settle } from "@/lib/wall/sheet";
import { createSomebody, type Point } from "@/lib/wall/somebody";
import { createLight, LOOKS } from "./wall-light";

const STEP = 1 / 60;
/** With the pointer left lying on the wall, even somebody curious gives up. */
const BORED = 15_000;

/**
 * Runs the wall: the somebody, the sheet they push and the light on it, at
 * sixty steps a second however fast the screen is. It only runs while
 * something moves; a wall with a hand resting on it costs nothing.
 */
export function startWall(canvas: HTMLCanvasElement, { onAnswer }: { onAnswer: (knocks: number) => void }) {
  const light = createLight(canvas);
  if (!light) return null;

  let sheet = createSheet(2, 2);
  let map = new Float32Array(16);
  let somebody = createSomebody(1);
  let visitor: Point | null = null;
  let touched = 0;
  let projected = false;
  let coarse = 1;
  let dot = 1;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let spent = 0;
  let steps = 0;

  const tall = () => canvas.clientHeight / Math.max(1, canvas.clientWidth);

  /** A sheet that fits the canvas, already lying the way it will rest. */
  function measure() {
    const wide = canvas.clientWidth;
    if (!wide || !canvas.clientHeight) return;
    dot = Math.min(window.devicePixelRatio || 1, 2, 2200 / wide);
    const width = Math.round(wide * dot);
    const height = Math.round(canvas.clientHeight * dot);
    // About as many cells whatever the shape: enough for a finger, few enough for a phone.
    const w = Math.round(Math.sqrt(36_000 / tall()) * coarse);
    const h = Math.round(w * tall());
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    if (sheet.w !== w || sheet.h !== h) {
      sheet = createSheet(w, h);
      map = new Float32Array(w * h * 4);
      somebody = createSomebody(tall(), { onAnswer });
      if (projected) somebody.stay(true);
      for (const limb of somebody.step(0, null)) press(sheet, limb);
      settle(sheet, 240);
    }
    draw();
    wake();
  }

  function draw() {
    const theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    light!.draw(relief(sheet, map), sheet.w, sheet.h, LOOKS[projected ? "projector" : theme], dot);
  }

  function step() {
    lift(sheet);
    for (const limb of somebody.step(STEP, visitor)) press(sheet, limb);
    settle(sheet, 10);
  }

  let calm = 0;
  function tick(now: number) {
    frame = 0;
    const passed = Math.min(0.05, last ? (now - last) / 1000 : STEP);
    last = now;
    owed += passed;
    if (visitor && now - touched > BORED) visitor = null;
    const before = performance.now();
    while (owed >= STEP) {
      owed -= STEP;
      step();
      steps++;
      // The sheet needs a moment to come to rest after everybody has.
      calm = somebody.quiet() ? calm + 1 : 0;
    }
    spent += performance.now() - before;
    draw();
    if (steps > 45 && coarse === 1 && spent / steps > 11) {
      // Too much for this phone: the same wall, woven a little coarser.
      coarse = 0.7;
      measure();
    }
    if (calm < 90) wake();
    else last = 0;
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const move = () => {
    calm = 0;
    touched = performance.now();
    wake();
  };

  measure();
  const resized = new ResizeObserver(measure);
  resized.observe(canvas);
  const themed = new MutationObserver(draw);
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  return {
    hello() {
      somebody.hello();
      move();
    },
    touch(at: Point | null) {
      if (!at && !visitor) return;
      visitor = at && { x: at.x, y: at.y * tall() };
      move();
    },
    /** `at` in parts of the wall's width and height, like a touch. */
    knock(at: Point) {
      const point = { x: at.x, y: at.y * tall() };
      dent(sheet, point);
      somebody.knock(point);
      move();
    },
    project(on: boolean) {
      projected = on;
      somebody.stay(on);
      move();
    },
    stop() {
      cancelAnimationFrame(frame);
      resized.disconnect();
      themed.disconnect();
      light.stop();
    },
  };
}
