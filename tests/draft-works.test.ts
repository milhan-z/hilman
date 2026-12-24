import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import { isPublicProject } from "../lib/content-quality";
import { DRAFT_WORKS, showsDraftWorks, withDraftWorks } from "../lib/draft-works";
import { parseStudioJson } from "../lib/studio-import";
import type { Project } from "../lib/types";

/**
 * Works that are written but not agreed on yet live in content/works, and are
 * shown on preview deployments so Hilman can read them as pages before he
 * decides. What is pinned here: nobody else ever sees them, the real work in
 * Studio always wins, and each one can be brought into Studio as it is.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = readdirSync(new URL("../content/works", import.meta.url)).filter((name) => name.endsWith(".json"));

test("a draft is shown on a preview, never on the site itself", () => {
  assert.equal(showsDraftWorks({ VERCEL_ENV: "preview" }), true);
  assert.equal(showsDraftWorks({ VERCEL_ENV: "production" }), false);
  assert.equal(showsDraftWorks({ VERCEL_ENV: "development" }), false);
  assert.equal(showsDraftWorks({}), false, "and not when nobody says where this is");
});

test("the public list asks that question before it adds one", () => {
  assert.match(read("lib/data.ts"), /showsDraftWorks\(\) \? withDraftWorks\(projects\) : projects/);
});

test("every file in content/works is a draft, named by its address", () => {
  assert.ok(files.length > 0);
  assert.deepEqual(DRAFT_WORKS.map((draft) => `${draft.slug}.json`).sort(), files.sort());
});

test("a draft gives way to the work with the same address in Studio", () => {
  const [draft] = DRAFT_WORKS;
  const real = { id: "real", slug: draft.slug, title: "The real one", sort_order: 9 } as Project;
  const list = withDraftWorks([real]);
  assert.equal(list.filter((project) => project.slug === draft.slug).length, 1);
  assert.equal(list.find((project) => project.slug === draft.slug), real);
});

test("a draft is a whole page: it passes the screen, and its chapters keep their address", () => {
  const drafts = withDraftWorks([]);
  assert.equal(drafts.length, DRAFT_WORKS.length);
  for (const project of drafts) {
    assert.ok(isPublicProject(project), project.slug);
    assert.ok(project.subtitle && project.excerpt && project.cover_public_id && project.thumbnail_public_id, project.slug);
    assert.ok(project.meta.role && project.meta.tools?.length && project.meta.client, `${project.slug} says who did what`);
  }
  const ids = (list: Project[]) => list.flatMap((project) => (project.blocks ?? []).map((block) => block.id));
  assert.deepEqual(ids(withDraftWorks([])), ids(drafts), "the same anchor every time the page is made");
  assert.equal(new Set(ids(drafts)).size, ids(drafts).length);
});

test("a draft sends a reader on to another draft only while that one is there", () => {
  const here = new Set(DRAFT_WORKS.map((draft) => draft.slug));
  for (const draft of DRAFT_WORKS) {
    const ways = [...JSON.stringify(draft.document).matchAll(/(?:\(|"url":")\/works\/([a-z0-9-]+)/g)].map((match) => match[1]);
    for (const slug of ways) {
      assert.ok(here.has(slug), `${draft.slug} links to /works/${slug}`);
      assert.notEqual(slug, draft.slug, `${draft.slug} links to itself`);
    }
  }
});

for (const draft of DRAFT_WORKS) {
  test(`${draft.slug} can be brought into Studio as it is`, () => {
    const outcome = parseStudioJson(JSON.stringify(draft.document), "project");
    assert.ok(outcome.ok, outcome.ok ? "" : outcome.error);
    assert.deepEqual(outcome.summary.warnings, []);
    assert.deepEqual(outcome.summary.refused, []);
    assert.equal(outcome.summary.title, draft.document.title);
    assert.equal(outcome.summary.blocks.length, draft.document.blocks.length);
  });

  test(`${draft.slug} names only files that ship with the site, and describes its pictures`, () => {
    const pictures = draft.document.blocks.flatMap((block) =>
      block.type === "image" ? [block.data] : block.type === "gallery" ? (block.data.items as Record<string, unknown>[]) : []
    );
    for (const picture of pictures) assert.ok(String(picture.alt ?? "").trim(), `${String(picture.src)} has a description`);
    const clips = draft.document.blocks.filter((block) => block.type === "loop-clip").map((block) => block.data);
    const named = [draft.cover, draft.thumbnail, ...[...pictures, ...clips].map((media) => String(media.src))];
    for (const path of named) assert.ok(path.startsWith("/") && existsSync(new URL(`../public${path}`, import.meta.url)), path);
  });
}
