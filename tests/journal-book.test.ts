import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { JournalIndex } from "../components/journal/journal-index";
import { JournalSheets } from "../components/journal/journal-sheets";
import { NextPage } from "../components/journal/next-page";
import { diaryDate, diaryTime } from "../lib/dates";
import { markPlace, markRead, marksFrom, placeWords, type JournalMarks } from "../lib/journal-marks";
import { journalSheets } from "../lib/journal-pages";
import type { Block, JournalPost } from "../lib/types";

/**
 * The Journal is a page with a list on it, and behind every line an entry in
 * pages. What is pinned here is what gets somebody in and keeps them reading:
 * the list at once and as much of it as fits, an entry in pages that each say
 * what comes next, nothing lost on the way, and one way on at the end.
 */

const h = React.createElement;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const render = (element: React.ReactElement) => renderToStaticMarkup(element);
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const css = read("components/journal/journal.css").replace(/\/\*[\s\S]*?\*\//g, "");

let at = 0;
const block = (type: Block["type"], data: Record<string, unknown> = {}): Block => ({ id: `b${at}`, type, position: at++, data }) as Block;
const long = (count: number) => Array.from({ length: count }, (_, index) => `word${index}`).join(" ") + ".";
const story: Block[] = [
  block("paragraph", { text: long(300) }),
  block("image", { public_id: "hilman/photo", alt: "A photo", caption: "from that evening" }),
  block("heading", { level: 2, text: "The portfolio that stopped in time" }),
  block("paragraph", { text: long(150) }),
  block("paragraph", { text: "I was taking photos." }),
  block("paragraph", { text: "Making videos." }),
  block("paragraph", { text: "Editing." }),
  block("quote", { text: "Not yet.", source: "" }),
  block("heading", { level: 3, text: "A smaller thought" }),
  block("gallery", { items: [], layout: "grid" }),
  block("heading", { level: 2, text: "I don’t have to choose" }),
  block("paragraph", { text: long(180) }),
];
const post = (extra: Partial<JournalPost> = {}): JournalPost => ({
  id: "11111111-1111-4111-8111-111111111111", slug: "first", title: "From a PDF to something that feels like me", excerpt: "It started with a PDF.",
  cover_public_id: null, status: "published", featured: false, reading_minutes: 4, published_at: "2026-09-17T18:01:21.263Z", ...extra,
}) as JournalPost;

/* ── pages ────────────────────────────────────────────────── */

test("an entry is read page by page: every chapter starts a new one", () => {
  const sheets = journalSheets(story);
  assert.deepEqual(sheets.map((sheet) => [sheet.id, sheet.title]), [["start", undefined], ["block-b2", "The portfolio that stopped in time"], ["block-b10", "I don’t have to choose"]]);
  // A smaller heading stays on its page, and the address of a chapter is the
  // one links to it already use.
  assert.ok(sheets[1].blocks.some((item) => item.data.text === "A smaller thought"));
});

test("nothing he wrote is lost between two pages, and an empty gallery takes no room", () => {
  const sheets = journalSheets(story);
  const kept = sheets.flatMap((sheet) => sheet.blocks.map((item) => item.id));
  assert.deepEqual(kept, ["b0", "b1", "b3", "b4", "b5", "b6", "b7", "b8", "b11"]);
  assert.deepEqual(journalSheets([]), []);
  assert.deepEqual(journalSheets([block("heading", { level: 2, text: "Only a title" })]).map((sheet) => sheet.title), ["Only a title"], "no empty page in front of it");
});

test("every page says how much is left, and it only ever gets less", () => {
  const left = journalSheets(story).map((sheet) => sheet.minutesLeft);
  assert.deepEqual(left, [4, 2, 1]);
});

test("lines he broke on purpose stay close together, like in a notebook", () => {
  const [, second] = journalSheets(story);
  assert.deepEqual(second.blocks.filter((item) => second.close.has(item.id)).map((item) => item.data.text), ["Making videos.", "Editing."]);
  const talk = journalSheets([block("paragraph", { text: "Short." }), block("paragraph", { text: long(40) }), block("paragraph", { text: "Short again." })]);
  assert.equal(talk[0].close.size, 0, "a short line next to a long one is a paragraph like any other");
});

const entry = render(h(JournalSheets, { post: post({ blocks: story }) }));

test("the whole entry is in the HTML, finished, with one title and its chapters", () => {
  assert.equal(entry.match(/<h1\b/g)?.length, 1);
  assert.deepEqual([...entry.matchAll(/<h2 id="([^"]+)"[^>]*>([^<]+)<\/h2>/g)].map((match) => [match[1], match[2]]), [["block-b2-title", "The portfolio that stopped in time"], ["block-b10-title", "I don’t have to choose"]]);
  assert.equal(entry.match(/<section [^>]*class="journal-sheet[^"]*"/g)?.length, 3);
  assert.doesNotMatch(entry, /opacity:\s*0|visibility:\s*hidden|display:\s*none/);
  assert.match(words(entry), /Friday, 18 September 2026/);
});

test("each page ends on what the next one is about, and leads there", () => {
  const turns = [...entry.matchAll(/<a [^>]*class="journal-turn"[^>]*href="#([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((match) => [match[1], words(match[2])]);
  assert.deepEqual(turns, [["block-b2", "The portfolio that stopped in time"], ["block-b10", "I don’t have to choose"]]);
  assert.match(words(entry), /page 1 of 3/);
  assert.match(words(entry), /page 3 of 3/);
});

test("what he says to himself is in his own hand, not between quotation marks", () => {
  assert.match(entry, /<blockquote class="journal-voice"><p><span>Not yet\.<\/span><\/p><\/blockquote>/);
});

test("an entry with no chapters is one page, and says nothing about pages", () => {
  const out = render(h(JournalSheets, { post: post({ blocks: [block("paragraph", { text: "Only this." })] }) }));
  assert.equal(out.match(/class="journal-sheet/g)?.length, 1);
  assert.doesNotMatch(words(out), /page 1/);
  assert.doesNotMatch(out, /journal-turn"/);
});

test("a diary has a day and an hour, in Surabaya, and no hour when only the day was chosen", () => {
  assert.equal(diaryDate("2026-09-17T18:01:21Z"), "Friday, 18 September 2026");
  assert.equal(diaryTime("2026-09-17T18:01:21Z"), "01:01");
  assert.equal(diaryTime("2026-09-18T05:00:00.000Z"), null, "midday exactly is how a day picked in Studio is kept");
  assert.equal(diaryDate(null), "");
  assert.equal(diaryTime("nonsense"), null);
});

/* ── the end ──────────────────────────────────────────────── */

test("at the end there is one way on: the next page, already begun", () => {
  const newer = post({ slug: "second", title: "When AI stops being just a tool", published_at: "2026-09-22T06:09:58Z", excerpt: "I came to a guest lecture." });
  const out = render(h(NextPage, { next: newer, before: null }));
  assert.equal(out.match(/<a /g)?.length, 1);
  assert.match(out, /href="\/journal\/second"/);
  assert.match(words(out), /Turn the page/);
  assert.match(words(out), /I came to a guest lecture\./, "its first words, not only its name");
});

test("after the newest entry the next page is honestly empty, with the one before it to go back to", () => {
  const out = render(h(NextPage, { next: null, before: post() }));
  assert.match(words(out), /The next page is still empty\./);
  assert.match(out, /href="\/journal\/first"/);
  const alone = render(h(NextPage, { next: null, before: null }));
  assert.match(words(alone), /The next page is still empty\./);
  assert.doesNotMatch(alone, /<a /);
});

/* ── the contents ─────────────────────────────────────────── */

const posts = [post({ slug: "second", id: "22222222-2222-4222-8222-222222222222", title: "When AI stops being just a tool", published_at: "2026-09-22T06:09:58Z" }), post()];
const book = render(h(JournalIndex, { posts }));

test("the Journal opens on what is in it, with nothing in front of the list", () => {
  assert.equal(book.match(/<h1\b/g)?.length, 1);
  assert.match(words(book), /^This journal belongs to Hilman\./);
  for (const item of posts) {
    assert.equal(book.split(`href="/journal/${item.slug}"`).length - 1, 1, item.slug);
    assert.ok(words(book).includes(item.title), item.title);
  }
  assert.match(words(book), /the next line is still empty/i);
  assert.doesNotMatch(book, /type="search"/, "two entries are read faster than searched");
  assert.doesNotMatch(css, /journal-cover|perspective|rotateY|rotate: y/, "no cover, and nothing that opens");
});

test("a line of it is a day in the margin, a title, one line of how it begins, and how long it takes", () => {
  const line = book.slice(book.indexOf('<li class="journal-line"'), book.indexOf("</li>"));
  assert.match(words(line), /^22 Sep When AI stops being just a tool 4 min It started with a PDF\.$/);
  const first = css.match(/\.journal-line-first \{([^}]*)\}/)?.[1] ?? "";
  assert.match(first, /white-space: nowrap/, "one line, so every row stays a row");
  assert.match(first, /text-overflow: ellipsis/);
  assert.match(css, /\.journal-list \{[^}]*linear-gradient\(to right, transparent var\(--margin\)/, "the red rule of the margin, past every line");
});

test("eight entries fit on a phone's screen", () => {
  // What a row takes there: its own height, or its two lines and the air around them.
  const rem = (rule: string, name: string) => Number(css.match(new RegExp(`${rule} \\{[^}]*\\b${name}: ([\\d.]+)`))?.[1]);
  const title = rem("\\.journal-line-title", "font-size") * rem("\\.journal-line-title", "line-height");
  const first = rem("\\.journal-line-first", "font-size") * rem("\\.journal-line-first", "line-height");
  const row = Math.max(rem("\\.journal-line > a:first-child", "min-height"), title + first + 0.95);
  assert.ok(row * 16 * 8 < 700 - 52 - 130, `${Math.round(row * 16)}px each, under the header and what the page says about itself`);
});

/** Three years of writing: newest first, as the list always is. */
const years = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const day = new Date(Date.UTC(2028, 10, 20) - index * 14 * 86_400_000);
    return post({ id: `id-${index}`, slug: `entry-${index}`, title: `Entry ${index}`, excerpt: `The first words of ${index}.`, published_at: day.toISOString() });
  });

test("the contents say how an entry begins, and the entry itself does not say it all again", () => {
  const long = post({ excerpt: "My first portfolio was a PDF I sent everywhere. This is how it turned into a place that finally feels like me." });
  const list = words(render(h(JournalIndex, { posts: [long] })));
  assert.match(list, /My first portfolio was a PDF I sent everywhere\./);
  assert.doesNotMatch(list, /This is how it turned/, "the rest of it is waiting inside");
  assert.match(words(render(h(JournalSheets, { post: long }))), /This is how it turned into a place/);
});

test("where an entry asks for a card, it leads to the card", () => {
  assert.match(readFileSync(new URL("../components/journal/reading-mark.tsx", import.meta.url), "utf8"), /href="\/connect#card">write me a card/);
  assert.match(readFileSync(new URL("../components/connect/connect-form.tsx", import.meta.url), "utf8"), /id="card"/);
});

test("and once there is a lot in it, it can be searched", () => {
  assert.match(render(h(JournalIndex, { posts: years(14) })), /<input[^>]*type="search"/);
});

test("three years of entries are still one page: the newest, and every year behind its number", () => {
  const out = render(h(JournalIndex, { posts: years(60) }));
  const [fresh, ...older] = out.split("<details");
  assert.equal(fresh.match(/class="journal-line"/g)?.length, 20, "the newest twenty lie open");
  assert.deepEqual(older.map((part) => words(part.slice(part.indexOf("<summary"), part.indexOf("</summary>"))).replace(" ,", ",")), ["2028, 4 more", "2027, 26 entries", "2026, 10 entries"]);
  for (let index = 0; index < 60; index++) assert.equal(out.split(`href="/journal/entry-${index}"`).length - 1, 1, `entry ${index} is in the HTML, whether it lies open or not`);
  assert.doesNotMatch(out, /<details[^>]*\bopen\b/);
});

/* ── the bookmark ─────────────────────────────────────────── */

test("the book remembers where you stopped, and that you read to the end", () => {
  const none: JournalMarks = {};
  const half = markPlace(none, "first", { id: "block-b2", title: "Not yet." }, 1_800_000_000_000);
  assert.equal(placeWords(half.first), "You stopped at “Not yet.”");
  const done = markRead(half, "first", 1_800_000_100_000);
  assert.equal(done.first.read, 1_800_000_100_000);
  assert.equal(done.first.place, undefined, "finished: there is no place to go back to");
  assert.equal(markPlace(done, "first", { id: "block-b2", title: "Not yet." }, 1).first.place, undefined, "reading it again does not take the stamp away");
  assert.equal(placeWords(undefined), null);
});

test("and whatever else is in the browser's storage, the page still opens", () => {
  for (const junk of [null, "", "not json", "[]", "7", '{"first":7}', '{"first":{"place":{"id":5}}}', '{"first":{"read":"yes"}}']) assert.deepEqual(marksFrom(junk), {}, String(junk));
  assert.deepEqual(marksFrom('{"first":{"read":5},"x":null}'), { first: { read: 5 } });
});

/* ── how it looks and moves ───────────────────────────────── */

test("handwriting is for a few words; what is read is set in a book's letters", () => {
  const text = css.match(/\.journal-text \{([^}]*)\}/)?.[1] ?? "";
  assert.match(text, /font-family: var\(--font-display\)/);
  assert.match(text, /max-width: 3[3-7](\.\d+)?rem/, "50 to 75 characters on a line");
  assert.doesNotMatch(text, /--font-hand/);
});

test("nothing in the book moves for whoever asked for less motion", () => {
  const still = css.slice(0, css.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.ok(still.length > 1500);
  assert.doesNotMatch(still, /\b(animation|transition)(-[\w]+)?:/);
});

test("the bookmark is the only thing that follows the reading, and no script moves it", () => {
  assert.match(css, /@supports \(animation-timeline: scroll\(\)\)/);
  for (const file of ["reading-mark", "journal-index", "journal-contents", "journal-sheets", "next-page"]) {
    assert.doesNotMatch(read(`components/journal/${file}.tsx`), /"(scroll|wheel|touchmove)"|requestAnimationFrame|preventDefault|framer-motion/, file);
  }
});

test("the title on the page underneath is never the part that fades", () => {
  // Its paper was a fixed height, so a title of three lines faded away in
  // its last one and the sentence under it was gone.
  const css = readFileSync(new URL("../components/journal/journal.css", import.meta.url), "utf8");
  assert.doesNotMatch(css.match(/\.journal-next \{[^}]*\}/)?.[0] ?? "", /max-height|overflow/);
  assert.match(css, /\.journal-next-text \{[^}]*mask-image: linear-gradient\(#000 \d+%, rgb\(0 0 0 \/ 0\.[6-9]\d*\)\)/, "only its sentence pales, and can still be read");
});
