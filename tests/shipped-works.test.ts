import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import { isPublicProject } from "../lib/content-quality";
import { SHIPPED_WORKS, shipsWorks, withShippedWorks } from "../lib/shipped-works";
import { parseStudioJson } from "../lib/studio-import";
import { isUuid } from "../lib/studio-sync-contract";
import type { Project } from "../lib/types";

/**
 * Some works ship with the code, as files in content/works, until they are
 * brought into Studio. What is pinned here: a copy of the site on somebody's
 * own computer shows only what is in its database, the real work in Studio
 * always wins, and each one can be brought into Studio as it is.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = readdirSync(new URL("../content/works", import.meta.url)).filter((name) => name.endsWith(".json"));

test("they are on the site and on its previews, and nowhere else", () => {
  assert.equal(shipsWorks({ VERCEL_ENV: "production" }), true);
  assert.equal(shipsWorks({ VERCEL_ENV: "preview" }), true, "a preview shows what the site would");
  assert.equal(shipsWorks({ VERCEL_ENV: "development" }), false);
  assert.equal(shipsWorks({}), false, "and not when nobody says where this is");
});

test("the public list asks that question before it adds one", () => {
  assert.match(read("lib/data.ts"), /shipsWorks\(\) \? withShippedWorks\(projects\) : projects/);
});

test("every file in content/works is one of them, named by its address", () => {
  assert.ok(files.length > 0);
  assert.deepEqual(SHIPPED_WORKS.map((work) => `${work.slug}.json`).sort(), files.sort());
});

test("nobody asks how many readers it has: they are counted by row, and it has none", () => {
  for (const work of withShippedWorks([])) assert.ok(!isUuid(work.id), work.slug);
  assert.match(read("app/(site)/works/[slug]/page.tsx"), /trailing=\{isUuid\(project\.id\) && <ReaderCount /);
});

test("one gives way to the work with the same address in Studio", () => {
  const [shipped] = SHIPPED_WORKS;
  const real = { id: "real", slug: shipped.slug, title: "The real one", sort_order: 9 } as Project;
  const list = withShippedWorks([real]);
  assert.equal(list.filter((project) => project.slug === shipped.slug).length, 1);
  assert.equal(list.find((project) => project.slug === shipped.slug), real);
});

test("each is a whole page: it passes the screen, and its chapters keep their address", () => {
  const works = withShippedWorks([]);
  assert.equal(works.length, SHIPPED_WORKS.length);
  for (const project of works) {
    assert.ok(isPublicProject(project), project.slug);
    assert.ok(project.subtitle && project.excerpt && project.cover_public_id && project.thumbnail_public_id, project.slug);
    assert.ok(project.meta.role && project.meta.tools?.length && project.meta.client, `${project.slug} says who did what`);
  }
  const ids = (list: Project[]) => list.flatMap((project) => (project.blocks ?? []).map((block) => block.id));
  assert.deepEqual(ids(withShippedWorks([])), ids(works), "the same anchor every time the page is made");
  assert.equal(new Set(ids(works)).size, ids(works).length);
});

test("one sends a reader on to another only while that one is there", () => {
  const here = new Set(SHIPPED_WORKS.map((work) => work.slug));
  for (const shipped of SHIPPED_WORKS) {
    const ways = [...JSON.stringify(shipped.document).matchAll(/(?:\(|"url":")\/works\/([a-z0-9-]+)/g)].map((match) => match[1]);
    for (const slug of ways) {
      assert.ok(here.has(slug), `${shipped.slug} links to /works/${slug}`);
      assert.notEqual(slug, shipped.slug, `${shipped.slug} links to itself`);
    }
  }
});

for (const shipped of SHIPPED_WORKS) {
  test(`${shipped.slug} can be brought into Studio as it is`, () => {
    const outcome = parseStudioJson(JSON.stringify(shipped.document), "project");
    assert.ok(outcome.ok, outcome.ok ? "" : outcome.error);
    assert.deepEqual(outcome.summary.warnings, []);
    assert.deepEqual(outcome.summary.refused, []);
    assert.equal(outcome.summary.title, shipped.document.title);
    assert.equal(outcome.summary.blocks.length, shipped.document.blocks.length);
  });

  test(`${shipped.slug} names only files that ship with the site, and describes its pictures`, () => {
    const pictures = shipped.document.blocks.flatMap((block) =>
      block.type === "image" ? [block.data] : block.type === "gallery" ? (block.data.items as Record<string, unknown>[]) : []
    );
    for (const picture of pictures) assert.ok(String(picture.alt ?? "").trim(), `${String(picture.src)} has a description`);
    const clips = shipped.document.blocks.filter((block) => block.type === "loop-clip").map((block) => block.data);
    const named = [shipped.cover, shipped.thumbnail, ...[...pictures, ...clips].map((media) => String(media.src))];
    for (const path of named) assert.ok(path.startsWith("/") && existsSync(new URL(`../public${path}`, import.meta.url)), path);
  });
}
