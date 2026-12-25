import assert from "node:assert/strict";
import test from "node:test";

import draft from "../content/copy/draft.json";
import { showsDraftCopy, withDraftCopy } from "../lib/draft-copy";
import type { Block } from "../lib/types";

/**
 * New words for works that are already in the database. They are shown on a
 * Vercel preview only, so Hilman can read them where they will stand before
 * anything of his is changed.
 */
const row = (slug: string) => ({
  slug, title: "As it is", subtitle: "Said now", excerpt: "Said now, too", year: 2026, cover_public_id: "hilman/cover",
  blocks: [{ id: "b1", type: "paragraph", position: 0, data: { text: "Said now" } }] as Block[],
});

test("only a preview shows them: the main site and his own computer show what is in the database", () => {
  assert.equal(showsDraftCopy({ VERCEL_ENV: "preview" }), true);
  assert.equal(showsDraftCopy({ VERCEL_ENV: "production" }), false);
  assert.equal(showsDraftCopy({}), false);
  const rows = [row("bundle-of-joy")];
  assert.equal(withDraftCopy("works", rows, false), rows);
});

test("on a preview a work gets its new words and keeps everything else", () => {
  const [shown, other] = withDraftCopy("works", [row("bundle-of-joy"), row("studio")], true);
  assert.equal(shown.subtitle, draft.works["bundle-of-joy"].subtitle);
  assert.equal(shown.excerpt, draft.works["bundle-of-joy"].excerpt);
  assert.equal(shown.title, "As it is");
  assert.equal(shown.cover_public_id, "hilman/cover");
  assert.equal(shown.blocks.length, draft.works["bundle-of-joy"].blocks.length);
  assert.deepEqual(shown.blocks.map((block) => block.position), shown.blocks.map((_, i) => i));
  assert.equal(new Set(shown.blocks.map((block) => block.id)).size, shown.blocks.length, "a new paragraph has a name of its own");
  assert.deepEqual(other, row("studio"), "a work without new words is left alone");
});

test("a journal entry can get an excerpt without its text being touched", () => {
  const [entry] = withDraftCopy("journal", [row("u")], true);
  assert.equal(entry.excerpt, draft.journal.u.excerpt);
  assert.deepEqual(entry.blocks, row("u").blocks);
});

test("the new words have no dashes, and name neither Claude nor Codex", () => {
  assert.doesNotMatch(JSON.stringify(draft), /[—–]/);
  assert.doesNotMatch(JSON.stringify(draft), /claude|codex|chatgpt/i);
});
