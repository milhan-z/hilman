import assert from "node:assert/strict";
import test from "node:test";

import { fits, pin, type Corners } from "../lib/wall/pin";
import { REACH, SHAPE_SIZE, shapes } from "../lib/wall/shapes";
import { createSheet, dent, lift, press, relief, settle } from "../lib/wall/sheet";
import { createSomebody, type Limb, type Point } from "../lib/wall/somebody";

/**
 * The wall in the Lab: a sheet stretched over whatever pushes from behind,
 * and somebody who does the pushing. What is pinned here is how it behaves,
 * because that is the idea: touch it and a hand meets yours, knock and it
 * knocks back as often as you did. How it looks is in the browser.
 */

const at = (x: number, y: number, w: number) => y * w + x;
const peak = (z: Float32Array) => z.reduce((most, value) => Math.max(most, value), 0);

test("a palm, a fist and a face are there, whole, and reach as far as they say", () => {
  const all = shapes();
  assert.deepEqual(Object.keys(all).sort(), ["face", "fist", "palm"]);
  for (const name of ["palm", "fist", "face"] as const) {
    assert.equal(all[name].length, SHAPE_SIZE * SHAPE_SIZE);
    assert.ok(Math.abs(peak(all[name]) - REACH[name]) < 0.03, `${name}: ${peak(all[name])}`);
    for (let i = 0; i < SHAPE_SIZE; i++) assert.equal(all[name][i], 0, `${name} does not touch the edge of its square`);
  }
});

test("the sheet stretches over what pushes, and is flat again when nothing does", () => {
  const sheet = createSheet(96, 54);
  settle(sheet, 20);
  assert.equal(peak(sheet.z), 0, "nobody there, nothing to see");

  press(sheet, { shape: "face", x: 0.5, y: 0.28, size: 0.4, out: 1, turn: 0, mirror: false });
  settle(sheet, 200);
  const top = peak(sheet.z);
  assert.ok(Math.abs(top - REACH.face * 0.4 * 96) < 1.5, `the nose is through the wall: ${top}`);
  assert.ok(sheet.z.every((value, i) => value >= sheet.push[i] - 1e-4), "nothing pokes through the sheet");
  const beside = sheet.z[at(20, 27, 96)];
  assert.ok(beside > 0.2 && beside < top / 3, `the sheet is pulled up around it: ${beside}`);

  lift(sheet);
  settle(sheet, 600);
  assert.ok(peak(sheet.z) < 0.15, "and it lets go");
});

test("half way out is half as far, all the way in is nothing, and a left hand is a right one mirrored", () => {
  const push = (out: number, mirror = false) => {
    const sheet = createSheet(97, 55);
    press(sheet, { shape: "palm", x: 0.5, y: 0.28, size: 0.5, out, turn: 0, mirror });
    return sheet.push;
  };
  assert.ok(peak(push(0.5)) < peak(push(1)) && peak(push(0.5)) > 0);
  assert.equal(peak(push(0)), 0);
  const right = push(1);
  const left = push(1, true);
  let off = 0;
  for (let y = 0; y < 55; y++) for (let x = 0; x < 97; x++) off = Math.max(off, Math.abs(Math.max(0, right[at(x, y, 97)]) - Math.max(0, left[at(96 - x, y, 97)])));
  assert.ok(off < 0.05, `mirror image: ${off}`);
});

test("a knock leaves a dent that is gone in a moment", () => {
  const sheet = createSheet(96, 54);
  dent(sheet, { x: 0.5, y: 0.28 });
  assert.ok(sheet.z[at(48, 27, 96)] < -0.5);
  settle(sheet, 260);
  assert.ok(sheet.z.every((value) => Math.abs(value) < 0.08));
});

test("the light comes from the top left, so the shadow falls the other way", () => {
  const sheet = createSheet(96, 54);
  press(sheet, { shape: "face", x: 0.5, y: 0.28, size: 0.4, out: 1, turn: 0, mirror: false });
  settle(sheet, 200);
  const map = relief(sheet);
  assert.equal(map.length, 96 * 54 * 4);
  let darkest = 0;
  for (let i = 0; i < 96 * 54; i++) if (map[i * 4 + 3] < map[darkest * 4 + 3]) darkest = i;
  assert.ok(map[darkest * 4 + 3] < 0.75 && darkest % 96 > 48 && darkest / 96 > 27, "dark under the chin, away from the lamp");
  for (let y = 0; y < 27; y++) for (let x = 0; x < 40; x++) assert.ok(map[at(x, y, 96) * 4 + 3] > 0.95, "nothing in the way on its side");
  assert.ok(map[at(38, 27, 96) * 4 + 1] > 0 && map[at(58, 27, 96) * 4 + 1] < 0, "it rises to the nose and falls after it");
});

test("a hand fits on the wall, whatever shape the wall has", () => {
  for (const tall of [0.3, 0.45, 9 / 16, 1, 5 / 4, 1.8]) {
    for (const limb of createSomebody(tall).step(0, null)) assert.ok(limb.size < Math.min(1, tall) * 0.8, `${limb.shape} on ${tall}: ${limb.size}`);
    const hand = createSomebody(tall).step(0, null).find((limb) => limb.out === 1)!;
    assert.ok(hand.y - hand.size / 2 > 0 && hand.y + hand.size / 2 < tall && hand.x + hand.size / 2 < 1, `it waits inside the wall: ${tall}`);
  }
});

/** Runs somebody for a while at sixty steps a second and keeps what was seen. */
function watch(somebody: ReturnType<typeof createSomebody>, seconds: number, visitor: (t: number) => Point | null = () => null) {
  const seen: Limb[][] = [];
  for (let i = 0; i < seconds * 60; i++) seen.push(somebody.step(1 / 60, visitor(i / 60)).map((limb) => ({ ...limb })));
  return seen;
}
const most = (seen: Limb[][], shape: string) => Math.max(0, ...seen.flat().filter((limb) => limb.shape === shape).map((limb) => limb.out));

test("a hand waits on the wall; somebody says hello once, in under five seconds, and leaves it there", () => {
  for (const tall of [0.34, 9 / 16, 5 / 4]) {
    const somebody = createSomebody(tall);
    const waiting = () => {
      assert.ok(somebody.quiet(), "nothing moves by itself");
      const [hand, ...more] = somebody.step(0, null).filter((limb) => limb.out > 0);
      assert.equal(more.length, 0);
      assert.ok(hand.shape === "palm" && hand.out === 1);
      return { x: hand.x, y: hand.y, turn: hand.turn };
    };
    const place = waiting();
    assert.equal(most(watch(somebody, 1), "face"), 0, "nobody looks before they are asked to");
    somebody.hello();
    assert.ok(!somebody.quiet());
    const seen = watch(somebody, 5);
    assert.ok(most(seen, "face") > 0.8);
    assert.ok(seen.some((limbs) => limbs.filter((limb) => limb.shape === "palm" && limb.out > 0.9).length === 2), "both hands");
    assert.deepEqual(waiting(), place);
  }
});

test("a hand meets yours, wherever on the wall that is", () => {
  for (const tall of [0.34, 9 / 16, 5 / 4]) for (const you of [{ x: 0.3, y: 0.2 }, { x: 0.01, y: 0.01 }, { x: 0.99, y: tall - 0.01 }]) {
    const seen = watch(createSomebody(tall), 1, () => you);
    const now = seen[seen.length - 1].filter((limb) => limb.out > 0.05);
    assert.equal(now.length, 1, "one hand, and no more than that");
    assert.equal(now[0].shape, "palm");
    assert.ok(now[0].out > 0.9 && Math.hypot(now[0].x - you.x, now[0].y - you.y) < 0.06, JSON.stringify(now[0]));
  }
});

test("hold still and a face comes to look; move, and it is gone", () => {
  const somebody = createSomebody(9 / 16);
  const still = watch(somebody, 3.5, () => ({ x: 0.3, y: 0.25 }));
  const face = still[still.length - 1].find((limb) => limb.shape === "face")!;
  assert.ok(face.out > 0.8 && face.x > 0.45, "beside your hand, where there is room");
  const moving = watch(somebody, 1.2, (t) => ({ x: 0.3 + 0.25 * Math.sin(t * 9), y: 0.25 }));
  assert.ok(moving[moving.length - 1].find((limb) => limb.shape === "face")!.out < 0.1);
});

test("knock twice and it knocks back twice, in the same place", () => {
  for (const [knocks, answers] of [[1, 1], [2, 2], [4, 4], [9, 5]]) {
    const heard: number[] = [];
    const somebody = createSomebody(9 / 16, { onAnswer: (count) => heard.push(count) });
    for (let i = 0; i < knocks; i++) {
      somebody.knock({ x: 0.7, y: 0.3 });
      watch(somebody, 0.2);
    }
    const fists = watch(somebody, 4).map((limbs) => limbs.find((limb) => limb.shape === "fist")!);
    let count = 0;
    let up = false;
    for (const fist of fists) {
      if (!up && fist.out > 0.75) {
        up = true;
        count++;
        assert.ok(Math.hypot(fist.x - 0.7, fist.y - 0.3) < 0.05);
      }
      if (up && fist.out < 0.5) up = false;
    }
    assert.equal(count, answers, `${knocks} knocks`);
    assert.deepEqual(heard, [answers]);
    assert.ok(somebody.quiet(), "and the hand is back where it waits");
  }
});

test("when you go, the hand goes back to where it waits", () => {
  const somebody = createSomebody(9 / 16);
  watch(somebody, 1, () => ({ x: 0.2, y: 0.1 }));
  const after = watch(somebody, 3);
  assert.ok(after.flat().every((limb) => limb.shape !== "palm" || limb.out < 0.5 || limb.x < 0.3 || limb.x > 0.6), "behind the wall, not across it");
  assert.ok(somebody.quiet());
});

test("on a real wall it stays until it is told to go", () => {
  const somebody = createSomebody(9 / 16, { random: () => 0.4 });
  somebody.stay(true);
  assert.ok(most(watch(somebody, 12), "palm") > 0.9);
  assert.ok(watch(somebody, 30).slice(-900).flat().some((limb) => limb.out > 0.8), "still there half a minute later");
  somebody.stay(false);
  watch(somebody, 8);
  assert.ok(somebody.quiet());
});

/** Where a CSS matrix3d puts a point of the element. */
function put(matrix: string, x: number, y: number) {
  const m = matrix.match(/^matrix3d\(([^)]+)\)$/)![1].split(",").map(Number);
  const w = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
}

test("the picture lands on the four corners it was dragged to", () => {
  const corners: Corners = [[40, 30], [900, 80], [860, 520], [10, 470]];
  const matrix = pin(1000, 600, corners);
  const from = [[0, 0], [1000, 0], [1000, 600], [0, 600]];
  from.forEach(([x, y], i) => {
    const [u, v] = put(matrix, x, y);
    assert.ok(Math.abs(u - corners[i][0]) < 0.01 && Math.abs(v - corners[i][1]) < 0.01, `corner ${i}: ${u}, ${v}`);
  });
  const [cx, cy] = put(pin(1000, 600, [[0, 0], [1000, 0], [1000, 600], [0, 600]]), 500, 300);
  assert.ok(Math.abs(cx - 500) < 1e-6 && Math.abs(cy - 300) < 1e-6, "left alone, it stays as it is");
});

test("a corner cannot be dragged past the others", () => {
  assert.ok(fits([[0, 0], [100, 0], [100, 100], [0, 100]]));
  assert.ok(!fits([[0, 0], [100, 0], [100, 100], [120, 40]]), "folded over itself");
  assert.ok(!fits([[0, 0], [100, 0], [40, 40], [0, 100]]), "a corner pushed inside");
  assert.ok(!fits([[100, 0], [0, 0], [0, 100], [100, 100]]), "inside out");
});
