import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ProjectCard } from "../components/project-card";
import { WorksExplorer } from "../components/works-explorer";
import type { Project } from "../lib/types";
import { places } from "../lib/works-places";

/**
 * The shelf as a collection of prints: one picture per work, all of one size,
 * and no row that ends in an empty place. What is pinned here is what keeps it
 * tidy whatever is put on it later.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const work = (slug: string, extra: Partial<Project> = {}): Project => ({
  id: slug, slug, title: `The ${slug}`, subtitle: `About ${slug}`, excerpt: null, stream: "digital-lab", status: "published", featured: false,
  sort_order: 0, year: 2026, cover_public_id: null, thumbnail_public_id: `/works/${slug}/card.webp`, meta: {}, published_at: null, tags: [], ...extra,
}) as Project;
const card = (project: Project, props = {}) => renderToStaticMarkup(React.createElement(ProjectCard, { project, ...props }));

/* How many places each one takes: four across on a laptop, two on a tablet. */
const LAPTOP = { alone: 4, lead: 4, wide: 2, pair: 2, one: 1 } as const;
const TABLET = { alone: 2, lead: 2, wide: 2, pair: 1, one: 1 } as const;

test("a shelf never ends in an empty place, however many works lie on it", () => {
  for (let count = 1; count <= 40; count++) {
    const laid = places(count);
    assert.equal(laid.length, count);
    const room = (size: Record<string, number>) => laid.reduce((sum, place) => sum + size[place], 0);
    assert.equal(room(LAPTOP) % 4, 0, `${count} works, four across`);
    assert.equal(room(TABLET) % 2, 0, `${count} works, two across`);
  }
  assert.deepEqual(places(0), []);
});

test("only the first works are ever larger: he puts the order, the shelf follows it", () => {
  assert.deepEqual(places(1), ["alone"]);
  assert.deepEqual(places(4), ["one", "one", "one", "one"]);
  assert.deepEqual(places(5), ["lead", "one", "one", "one", "one"]);
  assert.deepEqual(places(6), ["pair", "pair", "one", "one", "one", "one"]);
  assert.deepEqual(places(7), ["wide", "one", "one", "one", "one", "one", "one"]);
});

test("the shelf lays them out that way, in the HTML the server sends", () => {
  const five = ["a", "b", "c", "d", "e"].map((slug, sort_order) => work(slug, { sort_order }));
  const film = ["f", "g"].map((slug, sort_order) => work(slug, { sort_order: 10 + sort_order, stream: "visual-stories" }));
  const out = renderToStaticMarkup(React.createElement(WorksExplorer, { projects: [...five, ...film], tags: [] }));
  assert.deepEqual([...out.matchAll(/data-place="(\w+)"/g)].map((match) => match[1]), ["lead", "one", "one", "one", "one", "pair", "pair"]);
  assert.match(read("components/works-explorer.tsx"), /sm:grid-cols-2[^"]*lg:grid-cols-4/, "two across on a tablet; a phone has a list (phone-density.test.ts)");
});

test("one card, one link, one picture, and few words", () => {
  const out = card(work("app", { year: 2025, featured: true, meta: { role: "Frontend developer", tools: ["PHP"] } }));
  assert.equal(out.match(/<a /g)?.length, 1);
  assert.equal(out.match(/<img /g)?.length, 1);
  const words = out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.equal(words, "The app About app 2025", "its name, what it is, and when");
  assert.doesNotMatch(out, /pinned/, "being first says that already");
});

test("where there is room beside the picture, it says what his part was", () => {
  const project = work("app", { meta: { role: "Frontend developer" } });
  for (const place of ["alone", "lead", "wide", "pair"] as const) assert.match(card(project, { place }), /My part:<\/span> Frontend developer/, place);
  assert.doesNotMatch(card(project, { place: "one" }), /Frontend developer/);
});

test("a prize is on the card, marked, and only where there is one", () => {
  assert.match(card(work("a", { meta: { award: "3rd place, CyberHack 2026" } })), /class="work-award[^"]*">3rd place, CyberHack 2026<\/span>/);
  for (const award of [undefined, "", "   "]) assert.doesNotMatch(card(work("a", { meta: { award } })), /work-award/);
});

test("and it is said on the work's own page, next to the year", () => {
  assert.match(read("app/(site)/works/[slug]/page.tsx"), /\{award && <span><span className="work-award">\{award\}<\/span><\/span>\}/);
});

test("the picture keeps one shape, and is described by the words beside it", () => {
  const source = read("components/project-card.tsx");
  assert.match(source, /aspect-\[4\/3\]/);
  // The title and the line are in the same link; saying them again as the
  // picture's name made a screen reader read every card twice.
  assert.match(card(work("app")), /<img alt=""/);
  assert.match(source, /<PaperCard\b[^>]*seed=\{project\.id\}/);
  const css = read("components/bits/bits.css");
  assert.match(css, /\.bits-print:focus-visible \.bits-paper/, "the print lifts when its link is reached with the keyboard");
  assert.match(css, /\.bits-print:hover \.bits-paper/);
});

test("the pictures this site ships for the shelf are small enough to come all at once", () => {
  for (const slug of ["studio", "see-you-soon", "patungapp", "myits-merch", "batchnexus", "bundle-of-joy", "roll-call", "2112", "volunteer-profile-video", "kidnesia"]) {
    const file = new URL(`../public/works/${slug}/card.webp`, import.meta.url);
    assert.ok(existsSync(file), slug);
    assert.ok(statSync(file).size < 130_000, `${slug}: ${Math.round(statSync(file).size / 1000)} KB`);
  }
});

/* ── when there are many ──────────────────────────────────── */

test("a full shelf shows its front and says how many there are, until somebody asks for that field", () => {
  const many = Array.from({ length: 22 }, (_, index) => work(`w${index}`, { sort_order: index }));
  const out = renderToStaticMarkup(React.createElement(WorksExplorer, { projects: many, tags: [] }));
  assert.equal(out.match(/href="\/works\/w\d+"/g)?.length, 9, "the large one, four beside it, and a row under them");
  assert.match(out, /<button type="button"[^>]*>See all 22<span class="sr-only"> in Code<\/span>/);
  const few = renderToStaticMarkup(React.createElement(WorksExplorer, { projects: many.slice(0, 11), tags: [] }));
  assert.equal(few.match(/href="\/works\/w\d+"/g)?.length, 11, "two more are not worth a button");
  assert.equal(few.match(/<button type="button" class="[^"]*\bsm:hidden\b[^"]*">See all/g)?.length, few.match(/See all/g)?.length, "except on a phone");
  const explorer = read("components/works-explorer.tsx");
  assert.match(explorer, /const pick = [\s\S]*?pushState\(/, "choosing a field is a step: Back leads to where it was chosen");
  assert.doesNotMatch(explorer, /replaceState/);
  assert.match(explorer, /const seeAll = [\s\S]*?\.focus\(/, "the button is gone after it, so the keyboard goes to the field's tab");
});

test("a work he has no picture for yet lies on the shelf as its letter, always in the same colour", () => {
  const bare = card(work("kampung", { title: "Kampung", thumbnail_public_id: null, cover_public_id: "hilman/screenshot" }));
  assert.match(bare, /<span aria-hidden="true" class="letter-print" data-colour="[0-4]"><span>K<\/span><\/span>/);
  assert.doesNotMatch(bare, /<img/);
  assert.equal(bare, card(work("kampung", { title: "Kampung", thumbnail_public_id: null, cover_public_id: "hilman/screenshot" })));
  assert.match(card(work("x", { title: "“2112”", thumbnail_public_id: "pending:abc" })), /<span>2<\/span>/, "its first letter or number, and a photo still on a phone is no picture");
  const colours = new Set(Array.from({ length: 30 }, (_, index) => card(work(`w${index}`, { thumbnail_public_id: null })).match(/data-colour="(\d)"/)?.[1]));
  assert.equal(colours.size, 5, "and a row of them is not one colour");
  assert.match(read("components/admin/details-fields.tsx"), /first letter/, "Studio says so where the picture is chosen");
});
