import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { BlockRenderer } from "../components/blocks/renderer";
import { YouTubeFacade, isMissingStill } from "../components/youtube-facade";
import type { Block } from "../lib/types";

/**
 * What a video lies on is black, whichever theme the page is in.
 *
 * It used to be `bg-n-900`, the darkest neutral. The neutral scale turns
 * around at night, so in the site's own default theme that was nearly white: a
 * bright box before every clip arrived, a washed-out YouTube still, and a
 * "Cinema" video on a cream field.
 */

const h = React.createElement;
const block = (type: Block["type"], data: Record<string, unknown>): Block => ({ id: "b1", type, position: 0, data });
const draw = (...blocks: Block[]) => renderToStaticMarkup(h(BlockRenderer, { blocks }));

test("nothing lights up behind a clip or a video before it arrives", () => {
  for (const html of [
    draw(block("loop-clip", { src: "/works/x.mp4", caption: "a clip" })),
    draw(block("loop-clip", { src: "/works/x.mp4", layout: "browser" })),
    draw(block("youtube", { youtube_id: "DVgs0wKcgy8", caption: "a video" })),
    draw(block("youtube", { youtube_id: "DVgs0wKcgy8", layout: "cinema" })),
  ]) {
    assert.match(html, /aspect-video[^"]*bg-black|bg-black[^"]*aspect-video/);
    assert.doesNotMatch(html, /bg-n-900/);
  }
});

test("Cinema is the dark field Studio says it is, with words that can be read on it", () => {
  const html = draw(block("youtube", { youtube_id: "DVgs0wKcgy8", caption: "the whole video", layout: "cinema" }));
  const field = html.match(/<div class="([^"]*rounded-lg[^"]*)"/)?.[1] ?? "";
  assert.match(field, /\bbg-black\b/);
  assert.match(field, /\[&amp;_figcaption\]:text-white\/75/);
});

test("the still is the sharp one, and gives way when YouTube has none", () => {
  const html = renderToStaticMarkup(h(YouTubeFacade, { youtubeId: "DVgs0wKcgy8" }));
  assert.match(html, /i\.ytimg\.com\/vi\/DVgs0wKcgy8\/maxresdefault\.jpg/);
  assert.equal(isMissingStill(120), true, "YouTube answers with a 120-pixel grey picture instead of an error");
  assert.equal(isMissingStill(1280), false);
  assert.equal(isMissingStill(0), false, "not loaded yet is not missing");
});
