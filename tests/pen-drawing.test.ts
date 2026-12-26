import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import NotFound from "../app/not-found";
import { PenDrawing } from "../components/bits/pen-drawing";
import { PEN_PICTURES, type PenPictureName } from "../components/bits/pen-pictures";
import { SmallDrawings } from "../components/lab/small-drawings";

/**
 * The small drawings on the site were Lottie files once. Their ink was baked
 * into them, black, so on a dark page each needed a sheet of cream behind it,
 * and that box is what people saw. A pen line does not need a player: it is
 * drawn by the page, in the page's own ink, on whatever the page is.
 */

const h = React.createElement;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const names = Object.keys(PEN_PICTURES) as PenPictureName[];
const draw = (name: PenPictureName) => renderToStaticMarkup(h(PenDrawing, { name, trigger: "load" }));

test("a drawing is in the page's own ink, with nothing behind it", () => {
  assert.deepEqual(names, ["letter", "bird", "coin", "drawer"]);
  for (const name of names) {
    const out = draw(name);
    assert.match(out, /^<span class="bits-pen-holder"><svg [^>]*aria-hidden="true"[^>]*class="bits-pen"/);
    assert.doesNotMatch(out, /#[0-9a-f]{3,8}\b|rgb\(|<rect|<image|<img/i, `${name}: no colour of its own, no box`);
    for (const [, colour] of out.matchAll(/ (?:stroke|fill)="([^"]+)"/g)) assert.match(colour, /^var\(--bits-pen-(yellow|red|paper)\)$/, `${name}: ${colour}`);
  }
});

test("it is finished in the HTML, and small enough to be sent with it", () => {
  for (const name of names) {
    const out = draw(name);
    assert.doesNotMatch(out, /opacity|visibility|dashoffset/, name);
    assert.ok(out.length < 9000, `${name}: ${out.length}`);
  }
});

test("the pen draws where motion is welcome, line after line, and only once", () => {
  const css = read("components/bits/bits.css");
  const section = css.slice(css.indexOf("/* ── PenDrawing"));
  assert.ok(section.length > 500);
  assert.match(section, /@keyframes bits-pen-stroke/);
  assert.doesNotMatch(section, /infinite/);
  for (const name of names) {
    const starts = PEN_PICTURES[name].groups.flatMap((group) => group.strokes.map((stroke) => stroke.at));
    assert.equal(Math.min(...starts), 0, `${name} starts at once`);
    assert.ok(Math.max(...PEN_PICTURES[name].groups.flatMap((group) => group.strokes.map((stroke) => stroke.at + stroke.dur))) <= 3000, `${name} is done within three seconds`);
  }
});

test("no player is left to download", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.deepEqual(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((name) => /lottie/i.test(name)), []);
  assert.ok(!existsSync(new URL("../public/lottie", import.meta.url)));
});

test("the three in the Lab are his own, can be pressed, and lead to what they are from", () => {
  const out = renderToStaticMarkup(h(SmallDrawings, { works: ["kidnesia", "volunteer-profile-video", "patungapp"] }));
  assert.deepEqual([...out.matchAll(/<button type="button"[^>]*aria-label="([^"]+)"/g)].map((match) => match[1]), ["Draw the letter again", "Draw the bird again", "Draw the coin again"]);
  assert.deepEqual([...out.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["/works/kidnesia", "/works/volunteer-profile-video", "/works/patungapp"]);
  const without = renderToStaticMarkup(h(SmallDrawings, { works: ["kidnesia"] }));
  assert.deepEqual([...without.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["/works/kidnesia"], "and to nothing that is not on the site");
});

test("the 404 draws only where it is the page, never in the copy every page carries", () => {
  // Next sends a finished not-found inside every page, for a page that calls
  // notFound(). Whatever is in that copy, every visitor downloads.
  const copy = renderToStaticMarkup(h(NotFound, {}));
  assert.doesNotMatch(copy, /<svg[^>]*bits-pen/);
  const page = renderToStaticMarkup(h(NotFound, { params: Promise.resolve({}) }));
  assert.match(page, /<svg[^>]*class="bits-pen/);
  for (const out of [copy, page]) {
    assert.equal(out.match(/<h1\b/g)?.length, 1);
    assert.match(out, /href="\/"/);
    for (const path of ["/works", "/journal", "/lab", "/about", "/connect"]) assert.ok(out.includes(`href="${path}"`), path);
    assert.doesNotMatch(out, /archive|filed/i, "nothing here is an archive any more");
  }
});
