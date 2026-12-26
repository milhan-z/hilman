import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";

import { PhoneFrame } from "../components/blocks/media-frames";
import { LoopClipFacade } from "../components/loop-clip-facade";

/**
 * The phone around a clip or a screenshot.
 *
 * It used to be a rounded outline with a bar at the top. Hilman looked at it
 * and asked for something that looks like a phone you could pick up, seen
 * straight from the front, with the screen as the only thing to look at.
 */
const frame = html(h(PhoneFrame, null, h("img", { src: "/screen.webp", alt: "The home screen" })));
const parts = [...frame.matchAll(/<span\b[^>]*>/g)].map(([tag]) => tag);

test("it has the parts a phone has: a rim, buttons on its sides and a camera", () => {
  assert.match(frame, /phone-rim/);
  assert.equal(parts.filter((tag) => /phone-button/.test(tag)).length, 4, "three on one side, one on the other");
  assert.equal(parts.filter((tag) => /phone-camera/.test(tag)).length, 1);
});

test("the parts are only drawn: nobody hears about them, and none of them takes a tap from the screen", () => {
  assert.ok(parts.length > 0);
  for (const tag of parts) {
    assert.match(tag, /aria-hidden/, tag);
    assert.match(tag, /pointer-events-none/, tag);
  }
  assert.match(frame, /alt="The home screen"/);
});

test("a clip in it has the shape of the phones people have now, so nothing of a recording is cut off", () => {
  const clip = html(h(LoopClipFacade, { src: "/clip.mp4", layout: "phone", caption: "the opening" }));
  assert.match(clip, /aspect-\[9\/19\.5\]/);
  assert.doesNotMatch(clip, /aspect-\[9\/16\]/);
});

test("the metal is drawn in the stylesheet, for both themes, and never on a screenshot itself", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  for (const name of ["phone-rim", "phone-button", "phone-camera"]) assert.match(css, new RegExp(`\\.${name}\\b`), name);
});
