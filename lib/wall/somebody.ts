import type { Press } from "./sheet";

/** A place on the wall, in widths of it: x from 0 to 1, y from 0 down to `tall`. */
export interface Point {
  x: number;
  y: number;
}

export type Limb = Press;
type Place = Pick<Limb, "x" | "y" | "out" | "turn">;
interface Part extends Limb {
  to: Place;
  /** How quickly it goes in and out. */
  pace: number;
}
type Cue = [at: number, part: Part, to: Partial<Place>, pace?: number];

/** A second of quiet after the last knock would feel like nobody heard it. */
const LISTENS = 0.55;
/** Most of the way there every moment, and then there. */
const towards = (from: number, to: number, pace: number, dt: number) => (Math.abs(to - from) < 0.003 ? to : from + (to - from) * (pace === Infinity ? 1 : 1 - Math.exp(-pace * dt)));
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

/**
 * Whoever is behind the wall in the Lab. They have two hands, knuckles and a
 * face, and they pay attention: a hand comes to meet yours, a face comes to
 * look when you hold still, and a knock is answered with as many knocks.
 * With nobody in front of the wall one hand rests on it and waits, and
 * nothing moves, unless they are told to stay busy, which is what a
 * projector at a party needs.
 */
export function createSomebody(tall: number, { random = Math.random, onAnswer }: { random?: () => number; onAnswer?: (knocks: number) => void } = {}) {
  const wide = tall < 0.9;
  // Life size is a hand of a third of a wide wall, or half of a narrow one.
  const life = wide ? Math.min(1, tall / (9 / 16)) : 1;
  const hand = wide ? 0.36 * life : 0.5;
  const head = wide ? 0.41 * life : 0.62;
  const part = (shape: Limb["shape"], size: number, mirror = false): Part => ({ shape, size, mirror, x: 0.5, y: tall / 2, out: 0, turn: 0, pace: 6, to: { x: 0.5, y: tall / 2, out: 0, turn: 0 } });
  const left = part("palm", hand, true);
  const right = part("palm", hand);
  const knuckles = part("fist", hand * 0.74);
  const face = part("face", head);
  const parts = [face, left, right, knuckles];
  const waits: Place = { x: wide ? 0.73 : 0.69, y: tall * (wide ? 0.51 : 0.62), out: 1, turn: 0.1 };
  Object.assign(right, waits, { to: { ...waits } });

  let cues: Cue[] = [];
  let clock = 0;
  let stays = false;
  let alone = 0;
  let still = 0;
  let last: Point | null = null;
  let meets = left;
  let knocks = 0;
  let since = 0;
  let door: Point = { x: 0.5, y: tall / 2 };
  let answering = false;

  const play = (next: Cue[]) => {
    cues = next;
    clock = 0;
  };
  const go = (which: Part, to: Partial<Place>, pace = 6) => {
    Object.assign(which.to, to);
    which.pace = pace;
  };
  const leave = (pace = 6) => parts.forEach((each) => go(each, { out: 0 }, pace));

  /** One hand on the wall. It gets there behind it, not across it. */
  const wait = () => {
    if (Math.hypot(right.x - waits.x, right.y - waits.y) < 0.004 || right.out < 0.02) go(right, waits, 5);
    else go(right, { out: 0 }, 7);
  };

  /** The other hand and a look, about as long as a breath. */
  const hello = (): Cue[] => {
    const other = wide ? { x: waits.x - 0.53 * life, y: tall * 0.54 } : { x: 0.27, y: tall * 0.7 };
    const looks = wide ? { x: waits.x - 0.265 * life, y: tall * 0.47 } : { x: 0.48, y: tall * 0.3 };
    return [
      [0.2, left, { ...other, out: 1, turn: -0.12 }, 4.5],
      [0.9, face, { ...looks, out: 0.95, turn: -0.04 }, 3.2],
      [2.2, face, { turn: 0.06 }, 3.2],
      [3.1, face, { out: 0 }, 5],
      [3.4, left, { out: 0 }, 6],
    ];
  };

  /** Something to do while nobody is in front of the wall. */
  const wander = (): Cue[] => {
    const x = 0.2 + random() * 0.6;
    const y = tall * (0.38 + random() * 0.24);
    const which = random();
    if (which < 0.3) return [[0.3, right, waits, 5], ...hello(), [4.4, right, { out: 0 }, 5]];
    if (which < 0.65) {
      const one = x < 0.5 ? left : right;
      const slides = x < 0.5 ? 0.16 : -0.16;
      return [
        [0.6, one, { x, y, out: 1, turn: random() * 0.4 - 0.2 }, 4],
        [2.2, one, { x: x + slides, turn: random() * 0.4 - 0.2 }, 4],
        [4.2, one, { out: 0 }, 5],
      ];
    }
    return [
      [0.6, knuckles, { x, y, out: 1, turn: 0 }, 24],
      [0.74, knuckles, { out: 0.3 }, 18],
      [0.92, knuckles, { out: 1 }, 24],
      [1.06, knuckles, { out: 0 }, 12],
      [2.2, face, { x: between(head * 0.45, x, 1 - head * 0.45), y: tall * 0.47, out: 0.95, turn: random() * 0.2 - 0.1 }, 3],
      [5.2, face, { out: 0 }, 4],
    ];
  };

  /** What a visitor's hand on the wall brings about. */
  const meet = (you: Point, dt: number) => {
    const vx = last ? (you.x - last.x) / dt : 0;
    const speed = last ? Math.hypot(vx, (you.y - last.y) / dt) : 0;
    if (!last) {
      cues = [];
      leave(9);
      // The hand that is nearer, or the one on the side of the wall you are on.
      meets = left.out + right.out > 0.3 ? (Math.abs(left.x - you.x) < Math.abs(right.x - you.x) ? left : right) : you.x < 0.5 ? left : right;
    }
    still = speed > 0.12 ? 0 : still + dt;
    go(meets, { x: you.x, y: you.y + hand * 0.06, out: 1, turn: between(-0.5, (meets.mirror ? -0.08 : 0.08) + vx * 0.16, 0.5) }, 8);
    if (still > 1.6) {
      const side = you.x > 0.5 ? -1 : 1;
      go(face, { x: between(head * 0.42, you.x + side * (hand * 0.34 + head * 0.4), 1 - head * 0.42), y: between(head * 0.46, you.y, tall - head * 0.46), out: 0.92, turn: side * -0.07 }, 3);
    } else if (still === 0) {
      go(face, { out: 0 }, 9);
    }
  };

  /** Knocks back: the same number, in the same place. */
  const answer = (count: number) => {
    const turn = door.x > 0.5 ? -0.06 : 0.06;
    const next: Cue[] = [];
    for (let i = 0; i < count; i++) {
      next.push([0.12 + i * 0.3, knuckles, { ...door, out: 1, turn }, 26], [0.26 + i * 0.3, knuckles, { out: 0.25 }, 20]);
    }
    next.push([0.2 + count * 0.3, knuckles, { out: 0 }, 9]);
    play(next);
    onAnswer?.(count);
  };

  return {
    /** Has a look at who is there, once. */
    hello: () => play(hello()),
    knock(at: Point) {
      if (answering) return;
      knocks = Math.min(5, knocks + 1);
      since = 0;
      door = { x: at.x, y: at.y };
      cues = [];
      leave(14);
    },
    /** Keeps somebody busy, for a wall nobody touches. */
    stay(on: boolean) {
      stays = on;
      cues = [];
      leave();
    },
    /** Nothing moves, and nothing is about to. */
    quiet: () =>
      !stays && !last && !knocks && !answering && cues.length === 0 && right.to.out === 1 &&
      parts.every((each) => each.out === each.to.out && (each.out === 0 || (each.x === each.to.x && each.y === each.to.y && each.turn === each.to.turn))),
    /** One step further. A visitor is where a finger or a pointer is on the wall. */
    step(dt: number, visitor: Point | null): Limb[] {
      if (knocks) {
        since += dt;
        if (since > LISTENS) {
          answering = true;
          answer(knocks);
          knocks = 0;
        }
      } else if (answering) {
        if (cues.length === 0 && knuckles.out < 0.05) answering = false;
      } else if (visitor) {
        meet(visitor, dt);
        alone = 0;
        last = visitor;
      } else if (last) {
        last = null;
        still = 0;
        leave();
      } else if (stays) {
        if (cues.length === 0) alone += dt;
        if (alone > 1.4) {
          alone = 0;
          play(wander());
        }
      } else if (cues.length === 0) {
        wait();
      }

      clock += dt;
      while (cues.length && cues[0][0] <= clock) {
        const [, which, to, pace] = cues.shift()!;
        go(which, to, pace);
      }
      for (const each of parts) {
        const { to } = each;
        // Behind the wall nobody sees it walk over.
        const hidden = each.out < 0.02;
        each.x = towards(each.x, to.x, hidden ? Infinity : 11, dt);
        each.y = towards(each.y, to.y, hidden ? Infinity : 11, dt);
        each.turn = towards(each.turn, to.turn, hidden ? Infinity : 5, dt);
        each.out = towards(each.out, to.out, each.pace, dt);
      }
      return parts;
    },
  };
}
