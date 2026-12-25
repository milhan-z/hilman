import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { BlockRenderer } from "../components/blocks/renderer";
import { IMAGE_LAYOUTS } from "../lib/media-layouts";
import type { Block } from "../lib/types";

/**
 * A picture has two sets of words: a caption everybody reads, and a
 * description for somebody who cannot see it. The little browser window used
 * to print the second one in its address strip, cut off in the middle of a
 * word: "Dark catalog page with category filters, a …".
 */
const alt = "Dark catalog page with category filters, a search box and product cards";
const caption = "every card shows what is left";

test("a picture's description is for screen readers, in every frame", () => {
  for (const layout of IMAGE_LAYOUTS) {
    const block: Block = { id: "b1", type: "image", position: 0, data: { src: "https://images.example/catalog.png", alt, caption, layout } };
    const html = renderToStaticMarkup(React.createElement(BlockRenderer, { blocks: [block] }));
    const words = html.replace(/<[^>]+>/g, " ");
    assert.ok(html.includes(`alt="${alt}"`), `${layout}: still described`);
    assert.ok(words.includes(caption), `${layout}: the caption is what is read`);
    assert.ok(!words.includes("Dark catalog page"), `${layout}: and nothing else is printed`);
  }
});
