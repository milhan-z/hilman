import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { LabContents } from "../components/lab/contents";
import { PageTop } from "../components/page-top";
import { ProjectCard } from "../components/project-card";
import { WorksExplorer } from "../components/works-explorer";
import type { Project } from "../lib/types";
import config from "../tailwind.config";

/**
 * How much of the site one phone screen shows. Hilman asked for it in so many
 * words: see many things on one screen, know what is here, and no large type.
 * A size is easy to raise again one page at a time, so the steps every page
 * takes its sizes from are pinned here.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("app/globals.css");
const steps = config.theme?.extend?.fontSize as unknown as Record<string, [string, { lineHeight: string }]>;

/** The values one rule gives the steps, in rem. */
const given = (rule: string): Record<string, number> =>
  Object.fromEntries([...rule.matchAll(/--step-(\w+):\s*([\d.]+)rem/g)].map((match) => [match[1], Number(match[2])]));
const wide = given(css.match(/:root \{[^}]*--step-base[^}]*\}/)?.[0] ?? "");
const phone = given(css.match(/@media \(max-width: 639px\) \{\s*\[data-site\] \{[^}]*\}/)?.[0] ?? "");

test("every size from the text up is a step that a phone can shorten", () => {
  for (const name of ["base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"]) {
    assert.equal(steps[name][0], `var(--step-${name})`, name);
    assert.ok(phone[name] < wide[name], `${name} is smaller on a phone`);
  }
});

test("on a phone the steps lie close together, and the text stays readable", () => {
  assert.equal(phone.base, 0.9375, "15px");
  assert.ok(phone["4xl"] <= 2, "a page's title is two lines of text high, not four");
  const names = ["base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"];
  names.slice(1).forEach((name, at) => assert.ok(phone[name] > phone[names[at]], `${name} is still larger than ${names[at]}`));
});

test("only the public site gets them: Studio keeps the sizes it was laid out with", () => {
  assert.match(read("app/(site)/layout.tsx"), /<div data-site="" className="[^"]*\btext-base\b/);
  assert.doesNotMatch(read("app/admin/layout.tsx"), /data-site/);
});

test("the header takes less of a phone, and whatever stops under it knows its height", () => {
  assert.match(css, /:root \{[^}]*--site-header: 4rem;/);
  assert.match(css, /@media \(max-width: 639px\) \{\s*:root \{[^}]*--site-header: 3\.25rem;/);
  assert.match(read("components/site-nav.tsx"), /h-\[var\(--site-header\)\]/);
  assert.match(css, /scroll-padding-top: calc\(var\(--site-header\) \+ 1px \+ 0\.5rem\)/);
  assert.match(read("components/story/story.css"), /--story-nav: calc\(var\(--site-header\) \+ 1px\)/);
});

/* ── Works ────────────────────────────────────────────────── */

const work = (at: number, extra: Partial<Project> = {}): Project => ({
  id: `w${at}`, slug: `w${at}`, title: `Work ${at}`, subtitle: `What work ${at} is`, excerpt: null, stream: "digital-lab", status: "published", featured: false,
  sort_order: at, year: 2026, cover_public_id: null, thumbnail_public_id: `/works/w${at}/card.webp`, meta: {}, published_at: null, tags: [], ...extra,
}) as Project;
const shelf = (count: number) => renderToStaticMarkup(React.createElement(WorksExplorer, { projects: Array.from({ length: count }, (_, at) => work(at)), tags: [] }));
const cards = (html: string) => [...html.matchAll(/<a [^>]*class="([^"]*)"[^>]*data-place="\w+"|<a [^>]*data-place="\w+"[^>]*class="([^"]*)"/g)].map((match) => match[1] ?? match[2]);

test("on a phone a work is one line of a list, whichever place it has on a laptop", () => {
  for (const place of ["one", "pair", "wide", "alone", "lead"] as const) {
    const out = renderToStaticMarkup(React.createElement(ProjectCard, { project: work(1, { meta: { award: "1st place" } }), place }));
    assert.match(out, /max-sm:grid-cols-\[5\.5rem_minmax\(0,1fr\)\]/, `${place}: a small print, and the words beside it`);
    assert.match(out, /What work 1 is/, "that still say what it is");
    assert.match(out, /1st place/, "and what it won");
  }
  assert.equal(read("components/project-card.tsx").match(/sizes: "\(max-width: 639px\) 88px, /g)?.length, 5, "and no larger a picture is fetched than is shown");
  assert.match(read("components/works-explorer.tsx"), /max-sm:divide-y[^"]*sm:grid-cols-2[^"]*lg:grid-cols-4/, "lines under each other there, prints next to each other from a tablet up");
});

test("all three fields are near the top of a phone: five of each, and the rest one press away", () => {
  const out = shelf(9);
  assert.equal(cards(out).length, 9, "all of them on a laptop");
  assert.deepEqual(cards(out).map((names) => /\bmax-sm:hidden\b/.test(names)), [false, false, false, false, false, true, true, true, true]);
  assert.match(out, /<button type="button" class="[^"]*\bsm:hidden\b[^"]*">See all 9/, "a button only a phone needs");
  assert.doesNotMatch(shelf(6), /See all/, "one more line is shorter than a button");
  assert.match(shelf(22), /<button type="button" class="(?![^"]*\bsm:hidden\b)[^"]*">See all 22/, "and one for everybody when there are many");
});

test("searching takes a line on a phone only once somebody asks for it", () => {
  const out = shelf(20);
  assert.match(out, /<button type="button"[^>]*aria-expanded="false"[^>]*aria-controls="works-search"[^>]*>/);
  assert.match(out, /<label id="works-search" class="[^"]*max-lg:hidden/, "nor on a tablet, where it does not fit beside the tabs");
});

/* ── the other pages ──────────────────────────────────────── */

test("on a phone his photo stands beside his name, so his story starts on the first screen", () => {
  const sheet = read("components/about-sheet.tsx");
  assert.match(sheet, /photo && "grid-cols-\[6\.75rem_minmax\(0,1fr\)\] sm:grid-cols-/, "the picture and the greeting, side by side at every width");
  assert.match(sheet, /className=\{cn\("min-w-0", photo && "col-span-2 sm:col-span-1 sm:col-start-2"\)\}/, "and what he likes and the way on under both");
});

test("the footer is a few lines on a phone, and a page that runs into it knows its distance", () => {
  assert.match(css, /:root \{[^}]*--site-gap: 5rem;/);
  assert.match(css, /@media \(max-width: 639px\) \{\s*:root \{[^}]*--site-gap: 2\.75rem;/);
  assert.match(read("components/site-footer.tsx"), /mt-\[var\(--site-gap\)\]/);
  assert.match(read("components/connect/connect.css"), /margin-bottom: calc\(-1 \* var\(--site-gap\)\)/);
});

test("the Lab says what is in it before anybody scrolls, and its wall is as wide as a phone, not taller", () => {
  assert.match(read("components/lab/wall-still.tsx"), /aspect-square[^"]*sm:aspect-video/);
  const rows = [{ label: "To try", things: [{ name: "A wall", href: "#idea-0" }, { name: "Ink", href: "#toy-ink" }] }, { label: "Still an idea", things: [] }];
  const out = renderToStaticMarkup(React.createElement(LabContents, { rows }));
  assert.deepEqual([...out.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["#idea-0", "#toy-ink"]);
  assert.doesNotMatch(out, /Still an idea/, "nothing is said about what there is none of");
  const page = read("app/(site)/lab/page.tsx");
  assert.ok(page.indexOf("<LabContents rows={contents} />") < page.indexOf("<LabIdeas"), "above everything it leads to");
});

/* ── and a laptop ─────────────────────────────────────────── */

test("the top of Works and Lab is one row on a laptop, so five works stand on the first screen", () => {
  const top = renderToStaticMarkup(React.createElement(PageTop, { title: "Works", aside: "ideas, made into something" }, React.createElement("p", null, "Two lines.")));
  assert.match(top, /<div class="flex flex-wrap items-baseline [^"]*"><div class="relative inline-block"><h1/, "the name and the handwriting on one line, at every width");
  assert.ok(top.indexOf("Works</h1>") < top.indexOf("ideas, made into something"), "read in the order they are seen");
  assert.match(top, /lg:grid-cols-\[auto_minmax\(0,44rem\)\]/, "wide enough for a sentence a line");
  const page = read("app/(site)/works/page.tsx");
  assert.doesNotMatch(page, /Looking for something specific/, "the tabs under it say that already");
  assert.match(page, /usually something that went wrong/);
});

/* ── The two pages nobody means to open ───────────────────── */

test("the 404 fits one phone screen: a small drawing, a title in the page's own size, and the way back", () => {
  const page = read("app/not-found.tsx");
  assert.match(page, /<main id="main" data-site="" className="lost text-base">/);
  assert.match(page, /<h1 className="[^"]*\btext-4xl\b[^"]*\bsm:text-\[clamp/);
  assert.match(css, /\.lost-drawing\.bits-pen-holder \{[^}]*width: min\(100%, 11rem\);/);
  assert.match(css, /@media \(min-width: 40rem\) \{\s*\.lost-drawing\.bits-pen-holder \{ width: min\(100%, 20rem\); \}/);
});

test("when something can't be read the page says whose fault it is and what to do, in the site's own words", () => {
  for (const path of ["app/(site)/error.tsx", "components/content-unavailable.tsx"]) {
    const said = read(path).replace(/\/\*\*[\s\S]*?\*\//g, "").replace(/^import .*$/gm, "");
    assert.doesNotMatch(said, /archive|shelf|the cover|>\s*Content unavailable/i, path);
    assert.match(said, /It’s on my side, and nothing is lost\. Try again, or come back in a minute\./, path);
    assert.match(said, /Back to the first page/, "and the way back has the same name as on the 404");
  }
  assert.doesNotMatch(read("app/(site)/works/page.tsx"), /what="the archive"/);
});
