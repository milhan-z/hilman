import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { docFromInitial, metaWith } from "../components/admin/editor-doc";
import { InboxList } from "../components/admin/inbox-list";
import { PAGE_SCHEMAS } from "../components/admin/page-schemas";
import { projectLinks, withProjectLinks } from "../components/admin/project-links-field";
import { STORY_LOOKS } from "../lib/home-story";

/**
 * Studio, where a slip costs something: links that used to be a line of
 * JSON, deleting that has to ask, and forms that offer only what the site
 * really shows.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const doc = (rawMeta: string) => ({ ...docFromInitial(null), rawMeta });

test("a project's links are edited as links, and nothing beside them is lost", () => {
  const meta = JSON.stringify({ role: "Frontend", links: [{ label: "Live app", url: "https://a.test" }], note: "kept" });
  assert.deepEqual(projectLinks(doc(meta)), [{ label: "Live app", url: "https://a.test" }]);
  const next = JSON.parse(withProjectLinks(doc(meta), [{ label: "Demo", url: "https://b.test" }]));
  assert.deepEqual(next, { role: "Frontend", note: "kept", links: [{ label: "Demo", url: "https://b.test" }] });
  assert.deepEqual(JSON.parse(withProjectLinks(doc(meta), [])), { role: "Frontend", note: "kept" }, "no links, no empty list");
  assert.deepEqual(projectLinks(doc('{"links": "oops"}')), []);
  assert.deepEqual(projectLinks(doc("{ half")), []);
  assert.match(read("components/admin/project-links-field.tsx"), /if \(!metaIsValid\(doc\)\)/, "and half-typed JSON is never written over");
});

test("what a work won has a field of its own, and an empty one leaves nothing behind", () => {
  const meta = JSON.stringify({ role: "Frontend", award: "3rd place", note: "kept" });
  assert.deepEqual(JSON.parse(metaWith(doc(meta), "award", "1st place")), { role: "Frontend", award: "1st place", note: "kept" });
  assert.deepEqual(JSON.parse(metaWith(doc(meta), "award", "")), { role: "Frontend", note: "kept" });
  const details = read("components/admin/details-fields.tsx");
  assert.match(details, /<Field label="Award"[^>]*>\s*<TextInput value=\{award\}/);
  assert.match(details, /metaIsValid\(doc\) && \(\s*<Field label="Award"/, "and half-typed JSON is never written over");
});

test("the inbox on Studio's Home is for reading: a new note is marked, nothing can be destroyed there", () => {
  const message = { id: "m1", name: "Rani", email: "r@example.test", body: "Hello there", created_at: "2026-12-01T00:00:00Z" };
  const out = renderToStaticMarkup(React.createElement(InboxList, { messages: [{ ...message, status: "new" }, { ...message, id: "m2", status: "read" }] }));
  assert.match(out, /href="\/admin\/messages#message-m1"/);
  assert.equal(out.match(/\(new\)/g)?.length, 1);
  assert.doesNotMatch(out, /<button/);
});

test("a message can only be destroyed once it has been archived", () => {
  const card = read("components/admin/message-card.tsx");
  assert.match(card, /\{status === "archived" && \(\s*<button[\s\S]*?Delete permanently/);
  assert.equal(card.match(/onClick=\{\(\) => setConfirming\(true\)\}/g)?.length, 1);
});

test("deleting a tag or a file says what it does before it does it", () => {
  const tags = read("components/admin/tag-list.tsx");
  assert.match(tags, /onClick=\{\(\) => setAsking\(/);
  assert.match(tags, /It comes off/);
  const media = read("components/admin/media-library.tsx");
  assert.match(media, /disabled=\{usage\.status !== "known"\}/, "no answer to \"is it used?\", no delete");
});

test("the Home form offers every look a sheet can have, and says what goes on each", () => {
  const sheets = PAGE_SCHEMAS.home.fields.find((field) => field.key === "story");
  assert.ok(sheets?.kind === "objectList" && sheets.foldUnder);
  const look = sheets.columns.find((column) => column.key === "look");
  assert.deepEqual(look?.options?.map((option) => option.value), [...STORY_LOOKS]);
  for (const option of look?.options ?? []) assert.ok(option.label && option.hint, option.value);
  // Fields whose words no longer appear anywhere are not asked for.
  for (const gone of ["journal_hook", "field", "portrait_caption"]) {
    assert.ok(!PAGE_SCHEMAS.home.fields.some((field) => field.key === gone), gone);
  }
});

test("a finished PIN signs in by itself, and a wrong one is cleared", () => {
  const login = read("app/admin/login/page.tsx");
  assert.match(login, /if \(pin\.length === PIN_LENGTH\) formRef\.current\?\.requestSubmit\(\)/);
  assert.match(login, /if \(state\.status === "error"\) setPin\(""\)/);
  assert.match(login, /inputMode=\{touch \? "none" : "numeric"\}/, "the phone's keyboard does not cover the keypad");
});
