import { REACH, SHAPE_SIZE, shapes, type ShapeName } from "./shapes";

/**
 * The wall as a stretched sheet. `z` is how far each cell stands out, `push`
 * how far what is behind it reaches, both in cells. The sheet touches what
 * pushes and hangs between the places where it does, like latex.
 */
export interface Sheet {
  w: number;
  h: number;
  z: Float32Array;
  push: Float32Array;
}

/** One thing pushing: where, how large and how far, in widths of the wall. */
export interface Press {
  shape: ShapeName;
  x: number;
  y: number;
  size: number;
  /** 0 is behind the wall, 1 is all the way through. */
  out: number;
  turn: number;
  mirror: boolean;
}

/** Below anything the sheet can sink to: nobody is pushing here. */
const NOTHING = -1000;
/** How soon the sheet is flat again beside something: less is a wider tent. */
const SLACK = 0.004;
/** Over-relaxation, so that ten sweeps a step do the work of a hundred. */
const EAGER = 1.75;

export function createSheet(w: number, h: number): Sheet {
  return { w, h, z: new Float32Array(w * h), push: new Float32Array(w * h).fill(NOTHING) };
}

/** Takes away everything that was pushing. */
export function lift(sheet: Sheet) {
  sheet.push.fill(NOTHING);
}

export function press(sheet: Sheet, { shape, x, y, size, out, turn, mirror }: Press) {
  if (out <= 0) return;
  const { w, h, push } = sheet;
  const heights = shapes()[shape];
  const n = SHAPE_SIZE;
  const wide = size * w;
  const sunk = (1 - out) * REACH[shape];
  const cx = x * w - 0.5;
  const cy = y * w - 0.5;
  const reach = wide * 0.72;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const side = mirror ? -1 : 1;
  const bottom = Math.min(h - 2, Math.ceil(cy + reach));
  const right = Math.min(w - 2, Math.ceil(cx + reach));
  for (let j = Math.max(1, Math.floor(cy - reach)); j <= bottom; j++) {
    for (let i = Math.max(1, Math.floor(cx - reach)); i <= right; i++) {
      const dx = (i - cx) / wide;
      const dy = (j - cy) / wide;
      const u = ((dx * cos + dy * sin) * side + 0.5) * n - 0.5;
      const v = (dy * cos - dx * sin + 0.5) * n - 0.5;
      if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) continue;
      const a = Math.floor(u);
      const b = Math.floor(v);
      const fx = u - a;
      const fy = v - b;
      const q = b * n + a;
      const height = (heights[q] * (1 - fx) + heights[q + 1] * fx) * (1 - fy) + (heights[q + n] * (1 - fx) + heights[q + n + 1] * fx) * fy;
      const stands = (height - sunk) * wide;
      if (stands > 0 && stands > push[j * w + i]) push[j * w + i] = stands;
    }
  }
}

/** Lets the sheet move towards rest, a few sweeps at a time. */
export function settle(sheet: Sheet, sweeps: number) {
  const { w, h, z, push } = sheet;
  const quarter = 0.25 / (1 + SLACK);
  for (let sweep = 0; sweep < sweeps; sweep++) {
    // Every other sweep runs backwards, so the sheet leans to neither side.
    const back = sweep % 2 === 1;
    const step = back ? -1 : 1;
    for (let row = 1; row < h - 1; row++) {
      let i = (back ? h - 1 - row : row) * w + (back ? w - 2 : 1);
      for (let left = w - 2; left > 0; left--, i += step) {
        const now = z[i];
        const next = now + ((z[i - 1] + z[i + 1] + z[i - w] + z[i + w]) * quarter - now) * EAGER;
        z[i] = next > push[i] ? next : push[i];
      }
    }
  }
}

/** A knock from this side: the sheet gives way for a moment. */
export function dent(sheet: Sheet, { x, y }: { x: number; y: number }) {
  const { w, h, z } = sheet;
  const cx = x * w - 0.5;
  const cy = y * w - 0.5;
  const wide = w * 0.022;
  for (let j = Math.max(1, Math.floor(cy - wide * 3)); j <= Math.min(h - 2, cy + wide * 3); j++) {
    for (let i = Math.max(1, Math.floor(cx - wide * 3)); i <= Math.min(w - 2, cx + wide * 3); i++) {
      z[j * w + i] -= w * 0.022 * Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (2 * wide * wide));
    }
  }
}

/** Where the lamp is, seen from the wall: left of it, above it, and close to it. */
export const LAMP = (() => {
  const [x, y, z] = [-0.62, -0.56, 0.5];
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length] as const;
})();

/**
 * What the light needs to know, four numbers a cell: how dark it is in the
 * folds, the slope to the right, the slope down, and how much of the lamp
 * gets there. Worked out here, cell by cell, so that a phone's graphics chip
 * has almost nothing left to do.
 */
export function relief(sheet: Sheet, into?: Float32Array): Float32Array {
  const { w, h, z } = sheet;
  const out = into ?? new Float32Array(w * h * 4);
  // The shadow is a horizon that starts at the lamp's side and sinks with
  // every row it travels down; whatever is under it is in the dark.
  const lean = LAMP[0] / -LAMP[1];
  const sink = LAMP[2] / -LAMP[1];
  const horizon = new Float32Array(w * 2);
  for (let y = 0; y < h; y++) {
    const above = (y % 2) * w;
    const here = w - above;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const from = x + lean;
      const a = Math.floor(from);
      const part = from - a;
      const before = y > 0 && a >= 0 ? horizon[above + a] * (1 - part) + horizon[above + a + 1] * part - sink : NOTHING;
      const height = z[i];
      horizon[here + x] = before > height ? before : height;
      const under = Math.max(0, before - height - 0.15);
      out[i * 4 + 3] = 1 / (1 + under * 0.16 + under * under * 0.1);
      out[i * 4 + 1] = (z[x < w - 1 ? i + 1 : i] - z[x > 0 ? i - 1 : i]) / 2;
      out[i * 4 + 2] = (z[y < h - 1 ? i + w : i] - z[y > 0 ? i - w : i]) / 2;
    }
  }
  folds(sheet, out);
  return out;
}

/** Lower than what is around it is darker: the difference to a wide blur. */
function folds({ w, h, z }: Sheet, out: Float32Array) {
  const reach = Math.round(w / 42);
  const span = reach * 2 + 1;
  const rows = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let sum = z[o] * reach;
    for (let x = 0; x <= reach; x++) sum += z[o + x];
    for (let x = 0; x < w; x++) {
      rows[o + x] = sum / span;
      sum += z[o + Math.min(w - 1, x + reach + 1)] - z[o + Math.max(0, x - reach)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = rows[x] * reach;
    for (let y = 0; y <= reach; y++) sum += rows[y * w + x];
    for (let y = 0; y < h; y++) {
      const i = y * w + x;
      out[i * 4] = 1 / (1 + Math.max(0, sum / span - z[i]) * 0.22);
      sum += rows[Math.min(h - 1, y + reach + 1) * w + x] - rows[Math.max(0, y - reach) * w + x];
    }
  }
}
