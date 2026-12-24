import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { before } from "node:test";
import React from "react";
import { Reorder } from "framer-motion";
import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";

import { EditableBlock, prefetchBlockPreview } from "../components/admin/editable-block";
import { GrowingText } from "../components/admin/growing-text";
import { MetaPair } from "../components/admin/meta-pair";
import type { Block } from "../lib/types";

/**
 * The page you write on. It is drawn by the public renderer, so it looks like
 * the site; what is pinned here is that it does not behave like the site. A
 * tap means "I want to change this", on a link and on a picture as well.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("app/globals.css");

const nothing = () => {};

// The canvas fetches the public renderer and keeps it, in a browser only.
before(async () => {
  await import("../components/admin/block-preview");
  Object.assign(globalThis, { window: {} });
  await prefetchBlockPreview();
  Reflect.deleteProperty(globalThis, "window");
});

/** One block as the canvas shows it, once the public renderer is there. */
async function draw(type: Block["type"], data: Record<string, unknown>, active = false): Promise<string> {
  const block = { id: "b1", type, position: 0, data } as Block;
  const item = React.createElement(EditableBlock, {
    block,
    active,
    onActivate: nothing,
    onChange: nothing,
    onOpenDrawer: nothing,
    onRemove: nothing,
    onMove: nothing,
  });
  const { prelude } = await prerender(
    React.createElement(Reorder.Group, { as: "div", axis: "y", values: [block], onReorder: nothing, children: item } as never)
  );
  return new Response(prelude).text();
}

test("a link or a picture on the canvas is something to edit, not something to follow", async () => {
  for (const active of [false, true]) {
    const picture = await draw("image", { src: "/works/a/letters.webp", alt: "Two letters", width: 1600, height: 720 }, active);
    assert.match(picture, /<div inert="">[\s\S]*Open Two letters full size/, "the button that opens it full screen is in the part that does not react");
    assert.doesNotMatch(picture.slice(0, picture.indexOf('<div inert=""')), /full size/);
  }
  const text = await draw("paragraph", { text: "After [Roll Call](/works/roll-call) comes the film." });
  assert.match(text, /<div inert="">[\s\S]*href="\/works\/roll-call"/);
});

test("every block can be picked up from the keyboard, and says what it is", async () => {
  const out = await draw("paragraph", { text: "At the end of 2024 I joined a competition." });
  assert.match(out, /<button type="button" aria-label="Edit [^"]*At the end of 2024/);
  assert.doesNotMatch(await draw("paragraph", { text: "Hello" }, true), /aria-label="Edit [^"]*Hello/, "once it is open the button is gone");
});

test("words that are large on the page stay large while they are edited on a phone", async () => {
  // `max(16px, 1em)` looks as if it only raised small text. In a font-size, 1em
  // is the size of the parent: every title and heading was cut down to 16px.
  const floor = css.slice(css.indexOf("@media (pointer: coarse)"));
  assert.match(floor, /textarea:not\(\[data-large\]\)/);
  assert.match(floor, /input:not\(\[data-large\]\)/);
  for (const type of ["heading", "quote"] as const) {
    assert.match(await draw(type, { text: "Two letters with a face", level: 2 }, true), /<textarea[^>]*data-large/, type);
  }
  const editor = read("components/admin/live-editor.tsx");
  assert.equal(editor.match(/<GrowingText\s+large/g)?.length, 2, "the title of a project, and of a note");
});

test("your role, the tools and who it was for are read whole", () => {
  const role = "Research and direction, the lettering of the logo, the colours";
  const out = renderToStaticMarkup(React.createElement(MetaPair, { label: "my role", value: role, placeholder: "Art direction", onChange: nothing }));
  assert.match(out, /<textarea[^>]*>Research and direction, the lettering of the logo, the colours<\/textarea>/, "a line that wraps, not a window onto one");
});

test("a field that grows is one component, and a line in it stays one line", () => {
  const out = renderToStaticMarkup(React.createElement(GrowingText, { value: "Bundle of Joy", onChange: nothing, "aria-label": "Title", oneLine: true }));
  assert.match(out, /<textarea[^>]*rows="1"[^>]*>Bundle of Joy<\/textarea>/);
  for (const file of ["live-editor", "editable-block", "meta-pair"]) {
    assert.doesNotMatch(read(`components/admin/${file}.tsx`), /scrollHeight/, `${file} measures nothing itself`);
  }
});

test("the caption of the picture being edited is written once", async () => {
  const data = { src: "/works/a/letters.webp", alt: "Two letters", caption: "the i and the e, up close", width: 1600, height: 720 };
  assert.equal((await draw("image", data, true)).match(/the i and the e, up close/g)?.length, 1, "in the field, not above it as well");
  assert.equal((await draw("image", data)).match(/<figcaption[^>]*>the i and the e, up close/g)?.length, 1);
});
