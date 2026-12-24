import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { ContentDirectory, type DirectoryItem } from "../components/admin/content-directory";
import { BLOCK_TEMPLATES } from "../lib/block-templates";
import { ALL_DESTINATIONS } from "../lib/studio-nav";
import { orderChanges } from "../lib/works-order";

/**
 * The lists of works and notes: found by their picture, and arranged by hand.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/* ── the order ─────────────────────────────────────────── */

const rows = (...numbers: number[]) => numbers.map((sort_order, index) => ({ id: "abcdefghij"[index], sort_order }));
/** The order the site would show after these changes. */
const applied = (before: { id: string; sort_order: number }[], ids: string[]) => {
  const next = new Map(before.map((row) => [row.id, row.sort_order]));
  for (const change of orderChanges(before, ids)) next.set(change.id, change.sort_order);
  assert.equal(new Set(ids.map((id) => next.get(id))).size, ids.length, "no two share a number");
  return [...ids].sort((a, b) => next.get(a)! - next.get(b)!);
};

test("arranging works puts them in exactly the order they were dropped in", () => {
  const before = rows(0, 1, 2, 3, 4, 5);
  for (const ids of [["f", "a", "b", "c", "d", "e"], ["b", "a", "d", "c", "f", "e"], ["f", "e", "d", "c", "b", "a"], ["a", "c", "d", "e", "b", "f"]]) {
    assert.deepEqual(applied(before, ids), ids);
  }
  assert.deepEqual(applied(rows(0, 0, 0, 7, 7), ["c", "a", "e", "b", "d"]), ["c", "a", "e", "b", "d"], "from numbers that were never sorted out, too");
});

test("only what has to move is written, so the rest keeps its version", () => {
  // A number changed is a row changed, and a row changed is a conflict for a
  // phone that still has edits of that work waiting to be sent.
  assert.deepEqual(orderChanges(rows(1, 2, 3, 4), ["a", "b", "c", "d"]), [], "nothing moved, nothing written");
  assert.deepEqual(orderChanges(rows(10, 20, 30, 40), ["a", "d", "b", "c"]).map((change) => change.id), ["d"]);
  assert.deepEqual(orderChanges(rows(10, 20, 30, 40), ["d", "a", "b", "c"]).map((change) => change.id), ["d"], "to the front");
  assert.deepEqual(orderChanges(rows(1, 2, 3, 4), ["b", "c", "d", "a"]).map((change) => change.id), ["a"], "to the end");
  assert.ok(orderChanges(rows(1, 2, 3, 4), ["a", "c", "b", "d"]).every((change) => Number.isInteger(change.sort_order)), "the column takes whole numbers");
});

test("a work made after that still comes first: it starts at 0, and nothing arranged goes below 1", () => {
  let current = rows(1, 2, 3, 4);
  let ids = ["a", "b", "c", "d"];
  for (let turn = 0; turn < 12; turn++) {
    ids = [ids[3], ids[0], ids[1], ids[2]];
    const changes = new Map(orderChanges(current, ids).map((change) => [change.id, change.sort_order]));
    current = current.map((row) => ({ ...row, sort_order: changes.get(row.id) ?? row.sort_order }));
    assert.deepEqual([...current].sort((x, y) => x.sort_order - y.sort_order).map((row) => row.id), ids);
    assert.ok(current.every((row) => row.sort_order >= 1), JSON.stringify(current));
  }
});

test("the order is saved by the owner, and the site shows it at once", () => {
  const actions = read("app/admin/actions.ts");
  const arrange = actions.slice(actions.indexOf("export async function arrangeProjects"));
  assert.match(arrange, /^export async function arrangeProjects\([^)]*\): Promise<ActionState> \{\s*const denied = await guard\(\);\s*if \(denied\) return denied;/);
  assert.match(arrange.slice(0, 1600), /orderChanges\(/);
  assert.match(arrange.slice(0, 1600), /revalidateSite\(\)/);
});

test("what is deleted in Studio is gone from the site", () => {
  // Five works shipped with the code until they had a row. A copy left behind
  // would have put a work back the moment its row was deleted or taken down.
  assert.ok(!existsSync(new URL("../content/works", import.meta.url)));
  assert.match(read("lib/data.ts"), /return projects\.filter\(isPublicProject\)\.sort\(curatedOrder\);/);
});

/* ── the list ──────────────────────────────────────────── */

const item = (over: Partial<DirectoryItem>): DirectoryItem => ({ id: "1", title: "KidNesia", slug: "kidnesia", status: "published", featured: false, meta: "Design · 2024", group: "visual-design", image: "/works/kidnesia/cover.webp", ...over });
const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
const list = (items: DirectoryItem[], over = {}) =>
  renderToStaticMarkup(
    React.createElement(
      AppRouterContext.Provider,
      { value: router as never },
      React.createElement(ContentDirectory, {
        kind: "project",
        title: "Projects",
        items,
        newHref: "/admin/projects/new",
        publicBase: "/works",
        searchPlaceholder: "Search projects",
        groups: [{ value: "visual-design", label: "Design" }, { value: "digital-lab", label: "Code" }],
        ...over,
      })
    )
  );
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("a work is found by its picture, and one without a picture still has its place", () => {
  const out = list([item({}), item({ id: "2", title: "An idea", image: null })]);
  const picture = out.match(/<img[^>]*>/)?.[0] ?? "";
  assert.match(picture, /src="\/works\/kidnesia\/cover\.webp"/);
  assert.match(picture, /alt=""/, "the title beside it says what it is");
  assert.equal(out.match(/data-thumb/g)?.length, 2);
});

test("being on the site is the normal thing and is not said nine times", () => {
  const out = words(list([item({}), item({ id: "2", title: "BatchNexus", group: "digital-lab" }), item({ id: "3", title: "FS2 passport", status: "draft" })]));
  assert.doesNotMatch(out, /\bLive\b/);
  assert.match(out, /On the site[\s\S]*KidNesia[\s\S]*BatchNexus[\s\S]*Drafts[\s\S]*FS2 passport/, "what is not there yet stands apart");
});

test("one row of ways to look at the list: everything, a kind of work, the drafts", () => {
  const out = list([item({}), item({ id: "3", title: "FS2 passport", status: "draft" })]);
  assert.doesNotMatch(out, /<select/);
  const ways = [...out.matchAll(/<button type="button" aria-pressed="(true|false)"[^>]*>([^<]*)/g)].map((match) => match[2]);
  assert.deepEqual(ways, ["All", "Design", "Drafts"], "a kind without any work in it is not offered");
});

test("Studio calls them what the site calls them", () => {
  // The site's menu says Works. Studio said Projects, for the same thing.
  assert.equal(ALL_DESTINATIONS.find((place) => place.id === "projects")?.label, "Works");
  const files = ["app/admin", "components/admin"].flatMap((folder) =>
    (readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true }) as string[]).filter((name) => name.endsWith(".tsx")).map((name) => `${folder}/${name}`)
  );
  for (const file of files) {
    const shown = read(file).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    const between = [...shown.matchAll(/>\s*([^<>{}=;:()]*\b[Pp]rojects?\b[^<>{}=;:()]*)\s*</g)].map((match) => match[1].trim());
    // Every string in turn: a sentence or a label, not an id ("project"), a table or an address.
    const quoted = [...shown.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((match) => match[1]).filter((text) => /\bProjects?\b|\bprojects? | projects?\b/.test(text) && !text.includes("/"));
    const words = [...between, ...quoted];
    assert.deepEqual(words, [], file);
    // And not by way of the word the database uses: `New ${kind}` said "New project".
    assert.doesNotMatch(shown, /(?:New|Untitled|this|This) (?:\$?\{(?:kind|[a-z]+\.entity)\})/, file);
  }
  assert.ok(BLOCK_TEMPLATES.every((template) => !/project/i.test(template.name)));
});

test("a work can be dragged further than the screen reaches", () => {
  assert.match(read("components/admin/arrange-works.tsx"), /useDragEdgeScroll\(\{ active: lifted !== null, /);
  // `scroll-behavior: smooth` on the page would start a new glide every frame.
  assert.match(read("components/admin/mobile/use-drag-edge-scroll.ts"), /window\.scrollBy\(\{ top: velocity, behavior: "instant" \}\)/);
});

test("deleting several at once asks first", () => {
  const source = read("components/admin/content-directory.tsx");
  const presses = [...source.matchAll(/onClick=\{\(\) => ([^}]*remove\(selected\)[^}]*)\}/g)];
  assert.equal(presses.length, 1);
  assert.match(source.slice(0, presses[0].index), /for good\? This can&apos;t be undone\.[\s\S]*$/, "the button that deletes stands under the question");
});

test("Studio lists the works in the order the site has them", () => {
  assert.match(read("app/admin/projects/page.tsx"), /\.sort\(curatedOrder\)/);
  assert.match(words(list([item({}), item({ id: "2" })])), /Arrange/);
  assert.doesNotMatch(words(list([item({})], { kind: "journal", groups: undefined })), /Arrange/, "notes are in order of their date");
});
