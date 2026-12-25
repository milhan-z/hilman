import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { PROFILE_DEFAULTS } from "../lib/profile";

/**
 * The words around the works: what each page says under its title, and what a
 * search result or a shared link says before anybody has opened it. They are
 * in Hilman's own voice, like the rest, so they are held to the same rules.
 */
const read = (path: string) => readFileSync(new URL(`../app/${path}`, import.meta.url), "utf8");
const PAGES = ["layout.tsx", "(site)/works/page.tsx", "(site)/journal/page.tsx", "(site)/about/page.tsx", "(site)/connect/page.tsx", "(site)/lab/page.tsx"];
const descriptions = PAGES.map((page) => [page, read(page).match(/description:\s*"([^"]+)"/)?.[1] ?? ""] as const);

test("every page has its own sentence for a search result, short enough to be read whole", () => {
  for (const [page, words] of descriptions) assert.ok(words.length >= 50 && words.length <= 155, `${page}: ${words.length} characters`);
  assert.equal(new Set(descriptions.map(([, words]) => words)).size, PAGES.length);
});

test("and none of them is one that anybody's site could have", () => {
  for (const [page, words] of descriptions) {
    assert.doesNotMatch(words, /\b(exploring|digital garden|space between|process and thinking|passionate|journey)\b/i, page);
  }
});

test("no dashes in what the public pages say, their titles included", () => {
  const visible = (source: string) => source.replace(/\{?\/\*[\s\S]*?\*\/\}?/g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const page of [...PAGES, "opengraph-image.tsx", "not-found.tsx", "(site)/page.tsx", "(site)/works/[slug]/page.tsx", "(site)/journal/[slug]/page.tsx"]) {
    assert.doesNotMatch(visible(read(page)), /[—–]/, page);
  }
});

test("Home and About do not tell the same thing in the same words", () => {
  const { home, about } = PROFILE_DEFAULTS;
  const sentences = (text: string) => text.split(/(?<=[.?!])\s+/).filter((line) => line.split(" ").length > 5);
  const onHome = [home.intro, home.statement_note, ...home.story.map((page: { text: string }) => page.text)].flatMap(sentences);
  const onAbout = [about.lede, ...about.story, about.community_story].flatMap(sentences);
  assert.deepEqual(onHome.filter((line) => onAbout.includes(line)), []);
});
