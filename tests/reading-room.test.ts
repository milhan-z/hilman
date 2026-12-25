import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { BlockRenderer } from "../components/blocks/renderer";
import type { Block } from "../lib/types";

/**
 * How a work's page sits in a laptop's window: what it is, what it looks like
 * and what his part was before anything has to be scrolled, and further down
 * a picture together with the words about it.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const page = read("app/(site)/works/[slug]/page.tsx");
const css = read("app/globals.css");

const block = (type: Block["type"], data: Record<string, unknown>, position = 0) => ({ id: `b${position}`, type, position, data }) as Block;
const render = (blocks: Block[]) => renderToStaticMarkup(React.createElement(BlockRenderer, { blocks }));

test("the title and the cover share the first screen", () => {
  const opening = page.slice(page.indexOf("<article"), page.indexOf("<BlockRenderer"));
  assert.match(opening, /lg:grid-cols-\[minmax\(0,1fr\)_minmax\(0,1\.3fr\)\]/, "side by side from a laptop up");
  assert.ok(opening.indexOf("</header>") < opening.indexOf("project.cover_public_id && ("), "in that order for whoever hears the page");
  assert.ok(opening.indexOf("<dl") < opening.indexOf('aria-label="In this project"'), "then the facts, then the chapters");
});

test("the paper under the cover is as wide as the page in Safari, too", () => {
  // Safari counts padding on top of a picture that is `h-full` in the flow,
  // and the shape turns that height into width: every work was 12px wider
  // than a phone. The paper is the picture's own border now, inside its size.
  const place = page.slice(page.indexOf("keeps its shape, so nothing below moves"), page.indexOf("(facts.length > 0"));
  assert.match(place, /<div className="flex aspect-\[16\/10\] items-center justify-center lg:justify-end">/);
  assert.match(place, /h-auto max-h-full w-auto max-w-full rounded-md border-\[10px\] border-cream/, "as large as fits, as wide an edge on every side");
  assert.doesNotMatch(place, /[" ]h-full\b|\bp-\d/, "no height and no padding for the shape to grow from");
});

test("the chapters stay beside the text while it is read", () => {
  assert.match(page, /aria-label="In this project"[^>]*className="[^"]*xl:sticky xl:top-24/);
  assert.match(css, /\.work-body\[data-chapters\] > div > div \{\s*margin-inline: 0 auto;/, "and text and pictures start on one line");
  assert.match(css, /\.work-body > div > div \{\s*padding-inline: 0;/, "with the page's margins, not the page's and the block's");
  assert.match(css, /@supports \(scroll-target-group: auto\)/, "the one being read is marked, where a browser can do that by itself");
});

test("an upright picture is no taller than the window", () => {
  const out = render([block("image", { src: "/works/a/poster.webp", alt: "A poster", width: 900, height: 1200 })]);
  assert.match(out, /<figure class="[^"]*\bfit-window\b[^"]*" style="--ratio:0\.75"/);
  assert.match(css, /\.fit-window \{\s*max-width: min\(100%, calc\(76svh \* var\(--ratio\)\)\) !important;/);
  const wide = render([block("image", { src: "/works/a/screen.webp", alt: "A screen", width: 1600, height: 900 })]);
  assert.match(wide, /--ratio:1\.7778/, "a wide one keeps its width: 76% of the window's height is wider than its column");
});

test("a caption can be read, not only noticed", () => {
  const clip = render([block("loop-clip", { src: "/works/a/clip.mp4", caption: "the first bubble" })]);
  assert.match(clip, /<figcaption class="[^"]*text-xl[^"]*text-soft[^"]*">the first bubble/);
  const image = render([block("image", { src: "/works/a/x.webp", alt: "x", caption: "from outside", width: 1600, height: 900 })]);
  assert.match(image, /<figcaption class="[^"]*text-xl[^"]*text-soft[^"]*">from outside/);
});
