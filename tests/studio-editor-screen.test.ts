import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { DetailsFields } from "../components/admin/details-fields";
import { docFromInitial } from "../components/admin/editor-doc";
import { MediaField } from "../components/admin/media-field";
import { EditorActionBar } from "../components/admin/mobile/editor-action-bar";
import { describeEditor } from "../lib/studio-editor-state";

/**
 * The screen around the writing: what surrounds the canvas on a phone and on
 * a laptop, and what is only there when it is needed.
 */

const url = (path: string) => new URL(`../${path}`, import.meta.url);
const read = (path: string) => readFileSync(url(path), "utf8");
const editor = read("components/admin/live-editor.tsx");
const nothing = () => {};

const doc = { ...docFromInitial(null), title: "KidNesia", slug: "kidnesia", stream: "visual-design", year: "2024" };
const details = (kind: "project" | "journal") =>
  renderToStaticMarkup(
    React.createElement(DetailsFields, { kind, doc: { ...doc, coverPublicId: "/works/kidnesia/cover.webp" }, patch: nothing, allTags: [], published: true, readingMinutes: 3 })
  );

test("the details are one form, in a sheet on a phone and beside the page on a laptop", () => {
  assert.equal(existsSync(url("components/admin/meta-bar.tsx")), false, "the laptop's own copy of the form is gone");
  assert.match(read("components/admin/mobile/metadata-sheet.tsx"), /<DetailsFields /);
  assert.match(editor, /<aside aria-label="Details"[^>]*className="hidden xl:block"/);
  assert.match(editor, /xl:grid-cols-\[minmax\(0,1fr\)_19rem\]/);
});

test("the form speaks about the page, not about its database", () => {
  const out = details("project");
  for (const word of [/slug/i, /excerpt/i, /stream/i, /sort order/i, /thumbnail/i, /\bmeta\b/i]) {
    assert.doesNotMatch(out.replace(/<[^>]+>/g, " "), word);
  }
  assert.match(out, /On its card and in search results/);
  assert.equal(out.match(/type="radio"/g)?.length, 3, "design, film or code: three answers, all in sight");
  assert.doesNotMatch(out, /value="A brand/, "what is written on the page itself is not asked for twice");
  assert.doesNotMatch(details("journal"), /type="radio"/);
});

test("a photo field is the photo, and what can be done with it", () => {
  const filled = renderToStaticMarkup(React.createElement(MediaField, { label: "Cover", value: "/works/kidnesia/cover.webp", onChange: nothing }));
  assert.match(filled, /<img[^>]*src="\/works\/kidnesia\/cover\.webp"/);
  assert.match(filled, /aria-label="Change: Cover"/, "the picture itself is the button");
  assert.match(filled, />Remove</);
  assert.doesNotMatch(filled, /Camera/, "the camera waits in the sheet that opens");
  const empty = renderToStaticMarkup(React.createElement(MediaField, { label: "Cover", value: "", onChange: nothing }));
  assert.match(empty, /Choose a photo/);
  assert.doesNotMatch(empty, />Remove</);
  for (const file of ["block-editors", "structured-page-editor", "details-fields"]) {
    assert.match(read(`components/admin/${file}.tsx`), /import \{ MediaField \} from "\.\/media-field"/, `${file} has none of its own`);
  }
});

test("a photo can come from this computer wherever one can be chosen", () => {
  const context = read("components/admin/media-library-context.tsx");
  assert.equal(existsSync(url("components/admin/media-selector-modal.tsx")), false, "the laptop's picker could only show what was already uploaded");
  assert.match(context, /<MediaPickerSheet/);
  const picker = read("components/admin/mobile/media-picker-sheet.tsx");
  assert.match(picker, /Choose from this computer/);
  assert.match(picker, /onDrop=/);
});

test("with nothing to save there is no bar at the bottom", () => {
  const settled = describeEditor({ isNew: false, published: true, dirty: false, savedLocally: false, inFlight: "none", queued: false, reachable: true, error: null, conflict: false });
  assert.equal(settled.primary ?? null, null);
  assert.equal(renderToStaticMarkup(React.createElement(EditorActionBar, { status: settled, onAction: nothing })), "");
  assert.notEqual(renderToStaticMarkup(React.createElement(EditorActionBar, { status: settled, onAction: nothing, blockedReason: "Add a title before saving." })), "");
  const header = editor.slice(editor.indexOf("header={"), editor.indexOf("actions={"));
  assert.match(header, /View live/, "the way to the page is at the top, where it does not come and go");
});
