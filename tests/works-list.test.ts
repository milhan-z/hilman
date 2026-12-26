import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { WorksExplorer } from "../components/works-explorer";
import { WorksStart } from "../components/works-start";
import type { Project } from "../lib/types";
import { fieldAddress, fieldFrom, inShelfOrder, shelves, toolsIn } from "../lib/works-fields";

/**
 * Somebody opens Works looking for one thing: the code, the films, or the
 * design. What is pinned here is that they can get to it in one press, by an
 * address that can be sent to somebody else, and that the whole list is in the
 * HTML before any script has run.
 */

const work = (slug: string, stream: Project["stream"], extra: Partial<Project> = {}): Project => ({
  id: slug, slug, title: `The ${slug}`, subtitle: `About ${slug}`, excerpt: null, stream, status: "published", featured: false,
  sort_order: 0, year: 2026, cover_public_id: null, thumbnail_public_id: null, meta: {}, published_at: null, tags: [], ...extra,
}) as Project;

const list = [
  work("studio", "digital-lab", { featured: true, sort_order: 4, meta: { tools: ["Next.js 16", "Supabase"], role: "Everything" } }),
  work("walk", "visual-stories", { sort_order: 1, meta: { tools: ["Blender"] } }),
  work("app", "digital-lab", { sort_order: 2, meta: { tools: ["supabase", "Next.js", "PHP 8.3"] } }),
];
const out = renderToStaticMarkup(React.createElement(WorksExplorer, { projects: list, tags: [] }));

test("works lie on one shelf per field, and the fields come in the order he chose", () => {
  assert.deepEqual(shelves(list).map((shelf) => [shelf.stream, shelf.works.map((item) => item.slug)]), [
    ["digital-lab", ["studio", "app"]],
    ["visual-stories", ["walk"]],
  ]);
  assert.deepEqual(shelves([]), []);
});

test("every work is in the HTML, under the name of its field", () => {
  const at = (text: string) => out.indexOf(text);
  assert.ok(at(">Code</h2>") > 0 && at(">Film &amp; Photo</h2>") > at(">Code</h2>"));
  assert.ok(at("The studio") > at(">Code</h2>") && at("The app") < at(">Film &amp; Photo</h2>"));
  assert.ok(at("The walk") > at(">Film &amp; Photo</h2>"));
  assert.equal(out.match(/href="\/works\/[a-z]+"/g)?.length, 3, "each of them once");
  assert.doesNotMatch(out, /opacity:\s*0/, "none of them waiting for a script to fade in");
});

test("the fields can always be picked, with how many works each has", () => {
  const picks = [...out.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([\s\S]*?)<\/button>/g)].map((match) => [match[1], match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()]);
  assert.deepEqual(picks, [["true", "All 3"], ["false", "Code 2"], ["false", "Film &amp; Photo 1"]], "and none for a field with nothing in it");
  assert.doesNotMatch(out, /type="search"/, "searching three works is more work than reading them");
});

test("a picked field has an address a person can read, and the old ones still work", () => {
  assert.equal(fieldAddress("digital-lab"), "/works?stream=code");
  assert.equal(fieldAddress("visual-stories"), "/works?stream=film");
  assert.equal(fieldAddress("visual-design"), "/works?stream=design");
  assert.equal(fieldAddress(undefined), "/works");
  for (const stream of ["digital-lab", "visual-stories", "visual-design"] as const) {
    assert.equal(fieldFrom(new URL(fieldAddress(stream), "https://x.test").searchParams.get("stream")), stream, "there and back");
    assert.equal(fieldFrom(stream), stream);
  }
  assert.equal(fieldFrom("cooking"), undefined);
  assert.equal(fieldFrom(null), undefined);
});

test("after a film comes a film", () => {
  const order = inShelfOrder([
    work("app", "digital-lab", { sort_order: 1 }), work("film", "visual-stories", { sort_order: 2 }),
    work("site", "digital-lab", { sort_order: 3 }), work("other-film", "visual-stories", { sort_order: 4 }),
  ]);
  assert.deepEqual(order.map((project) => project.slug), ["app", "site", "film", "other-film"], "shelf by shelf, as Works lays them out");
  assert.match(readFileSync(new URL("../app/(site)/works/[slug]/page.tsx", import.meta.url), "utf8"), /inShelfOrder\(allRes\.value\)/);
});

test("the tools of a field are read off its works, most used first, each named once", () => {
  assert.deepEqual(toolsIn(list.filter((item) => item.stream === "digital-lab")), ["Next.js", "Supabase", "PHP"]);
  assert.deepEqual(toolsIn([work("x", "visual-design")]), []);
  const many = (first: string) => ({ meta: { tools: [first, ...Array.from({ length: 20 }, (_, i) => `${first} part ${String.fromCharCode(65 + i)}`)] } });
  const line = toolsIn([work("a", "digital-lab", many("Laravel")), work("b", "digital-lab", many("React"))]);
  assert.equal(line.length, 10, "a line, not a list");
  assert.deepEqual(line.slice(0, 2), ["Laravel", "React"], "and what a work names first is not lost behind what another names last");
  const films = [["Scaniverse", "Blender", "Photoshop"], ["Blender", "Google Sheets", "Photoshop"], ["Premiere Pro", "After Effects", "Blender", "Photoshop"], ["Premiere Pro", "After Effects"]];
  assert.deepEqual(
    toolsIn(films.map((tools, i) => work(`film-${i}`, "visual-stories", { meta: { tools } }))),
    ["Premiere Pro", "Blender", "Scaniverse", "After Effects", "Photoshop", "Google Sheets"],
    "named last in many of them is still a helper"
  );
});

test("whoever has a minute is told where to start: the first work of every field", () => {
  const many = [
    ...Array.from({ length: 6 }, (_, at) => work(`code-${at}`, "digital-lab", { sort_order: 10 + at })),
    work("film", "visual-stories", { sort_order: 1 }), work("second-film", "visual-stories", { sort_order: 2 }), work("logo", "visual-design", { sort_order: 90 }),
  ];
  const start = (projects: Project[]) => renderToStaticMarkup(React.createElement(WorksStart, { projects }));
  assert.equal(start(many).replace(/<[^>]+>/g, ""), "If you only have a minute, start with The film, The code-0 or The logo.");
  assert.deepEqual([...start(many).matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["/works/film", "/works/code-0", "/works/logo"]);
  assert.equal(start(many.slice(0, 7)), "", "seven works are looked through in a minute anyway");
  assert.equal(start([...many.slice(0, 6), ...many.slice(0, 6)]), "", "and one field has its own first work in front already");
  assert.match(readFileSync(new URL("../app/(site)/works/page.tsx", import.meta.url), "utf8"), /<WorksStart projects=\{projects\} \/>/);
});

test("a work's picture is small enough to see its neighbours", () => {
  const list = readFileSync(new URL("../components/works-explorer.tsx", import.meta.url), "utf8");
  assert.match(list, /grid grid-cols-2 [^"]*xl:grid-cols-4/, "two next to each other on a phone, four on a laptop");
  const card = readFileSync(new URL("../components/project-card.tsx", import.meta.url), "utf8");
  assert.match(card, /sizes: "\(max-width: 639px\) 46vw, \(max-width: 1279px\) 46vw, 300px"/, "and no more is fetched than is shown");
});
