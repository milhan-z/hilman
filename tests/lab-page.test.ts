import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CORE_PAGES, PAGE_SCHEMAS } from "../components/admin/page-schemas";
import { LabIdeas } from "../components/lab/ideas";
import { WallLoading } from "../components/lab/wall-still";
import { SHIPPED_WORKS } from "../lib/shipped-works";
import { LAB_PLAY, labIdeas } from "../lib/lab";
import { PROFILE_DEFAULTS } from "../lib/profile";

/**
 * The Lab is where Hilman's wild ideas live: things he wants to make, and
 * for some of them a first version that anybody can try on the page. He
 * writes them in Studio; what can be played with is code, and an idea picks
 * it by name. What is pinned here is that a half written idea never breaks
 * the page, that one you can try comes before one you can only read, and
 * that the ones it starts with are whole.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const h = React.createElement;
const rows = [
  { title: "An app", when: "October 2026", text: "It listens.\n\nThen it writes.", play: "", pictures: "", link: "/works/walk", link_label: "What it became" },
  { title: "A wall", when: "November 2026", play: "wall", text: "Somebody is behind it." },
  { title: "  ", text: "No title, so there is nothing to show yet." },
  null,
  { title: "A sketch", play: "gone", pictures: "/lab/sketch.webp | A drawing of a door", text: "" },
];

test("an idea needs a title; everything else is extra", () => {
  const ideas = labIdeas(rows, ["walk"]);
  assert.deepEqual(ideas.map((idea) => idea.title), ["A wall", "An app", "A sketch"], "the one you can try comes first, the rest as he put them");
  assert.deepEqual(ideas[1], {
    title: "An app",
    when: "October 2026",
    text: ["It listens.", "Then it writes."],
    play: null,
    media: null,
    link: "/works/walk",
    linkLabel: "What it became",
  });
  assert.equal(ideas[2].play, null, "something to play with that is not there is only an idea");
  assert.deepEqual(ideas[2].media, { src: "/lab/sketch.webp", alt: "A drawing of a door" });
  assert.deepEqual(labIdeas(undefined, []), []);
});

test("an idea does not lead to a work that is not on the site", () => {
  assert.equal(labIdeas(rows, ["studio"])[1].link, "");
  assert.equal(labIdeas(rows)[1].link, "/works/walk", "while the works cannot be read, the link stays");
});

test("on the page: the one you can try has its stage, and the others say they are still ideas", () => {
  const out = renderToStaticMarkup(h(LabIdeas, { ideas: labIdeas(rows, ["walk"]) }));
  assert.equal(out.split("<h2").length - 1, 3, "a heading each");
  assert.match(out, /November 2026[^<]*<\/p>/);
  assert.match(out, new RegExp(LAB_PLAY.wall.how.slice(0, 20)), "how to do it yourself, beside it");
  assert.match(out, /still an idea/);
  assert.match(out, /<img[^>]*alt="A drawing of a door"/);
  assert.match(out, /<a [^>]*href="\/works\/walk"[^>]*>/);
  assert.equal(renderToStaticMarkup(h(LabIdeas, { ideas: [] })), "", "no ideas, no section");
});

test("the wall has its place before its code is there, in both themes and every shape", () => {
  const out = renderToStaticMarkup(h(WallLoading));
  assert.match(out, /aspect-\[4\/5\][^"]*sm:aspect-video/, "nothing jumps when it wakes up");
  const files = [...out.matchAll(/(?:src|srcSet)="(\/lab\/[^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(files).size, 6);
  for (const file of files) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
});

test("the wall is honest about what it can do, and stoppable", () => {
  const wall = read("components/lab/wall.tsx");
  assert.match(wall, /needs WebGL/, "says so instead of staying blank");
  assert.match(wall, /if \(state !== "awake" \|\| reduced\) return;/, "nobody comes on their own with reduced motion");
  assert.match(wall, /aria-live="polite"/, "an answer can be heard as well as seen");
  assert.match(wall, /min-h-11/);
  assert.match(read("components/lab/wall-corners.tsx"), /ArrowLeft/, "the corners work without a mouse");
  assert.match(read("components/lab/registry.tsx"), /"?wall"?: dynamic\(/, "its code only comes to the page that shows it");
});

test("the ideas it starts with are whole, and one of them can be tried", () => {
  const ideas = labIdeas(PROFILE_DEFAULTS.lab.ideas, SHIPPED_WORKS.map((work) => work.slug));
  assert.ok(ideas.length >= 2);
  assert.equal(ideas[0].play, "wall");
  for (const idea of ideas) {
    assert.ok(idea.when && idea.text.length > 0, idea.title);
    assert.ok(idea.text.join(" ").length <= 460, `${idea.title}: ${idea.text.join(" ").length}`);
    assert.doesNotMatch(JSON.stringify(idea), /[—–]/, idea.title);
  }
});

test("he adds one in Studio, and picks what can be tried from what there is", () => {
  const field = PAGE_SCHEMAS.lab.fields.find((item) => item.key === "ideas");
  assert.ok(field?.kind === "objectList");
  assert.deepEqual(field.columns.map((column) => column.key), ["title", "when", "text", "play", "pictures", "link", "link_label"]);
  assert.deepEqual(field.columns.find((column) => column.key === "play")?.options?.map((option) => option.value), ["", ...Object.keys(LAB_PLAY)]);
  assert.ok(field.columns.find((column) => column.key === "pictures")?.clips, "a clip is allowed");
  assert.deepEqual(field.foldUnder, ["title"]);
  assert.match(read("components/admin/structured-page-editor.tsx"), /clips=\{column\.clips \|\| row\.look === "film"\}/);
});

test("the Lab opens in Studio before it was ever saved; the three first pages are still made by the database", () => {
  const made = read("supabase/migrations/0004_atomic_saves.sql").match(/insert into pages[\s\S]*?on conflict/)?.[0] ?? "";
  for (const slug of CORE_PAGES) assert.match(made, new RegExp(`'${slug}'`), slug);
  assert.ok(!CORE_PAGES.includes("lab") && PAGE_SCHEMAS.lab);
  assert.match(read("app/admin/pages/[slug]/page.tsx"), /CORE_PAGES\.includes\(params\.slug\)/);
  assert.match(read("app/admin/pages/page.tsx"), /CORE_PAGES\.filter/);
  assert.match(read("app/(site)/lab/page.tsx"), /getPage\("lab"\)/);
});

test("what the wall is made of is credited", () => {
  const notices = read("THIRD_PARTY_NOTICES.md");
  assert.match(notices, /WebXR Input Profiles[\s\S]*Copyright \(c\) 2019 Amazon[\s\S]*MIT/);
  assert.match(notices, /MediaPipe[\s\S]*Apache License, Version 2\.0/);
});
