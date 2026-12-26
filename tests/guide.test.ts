import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

/**
 * docs/PANDUAN.md is how Hilman changes his site without anybody's help. It
 * names buttons and fields, and a manual that names a button nobody can find
 * is worse than none. So every name it puts in bold has to exist in Studio.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const guide = read("docs/PANDUAN.md");

const sources = (folder: string): string =>
  readdirSync(new URL(`../${folder}`, import.meta.url), { withFileTypes: true })
    .map((entry) => (entry.isDirectory() ? sources(`${folder}/${entry.name}`) : /\.tsx?$/.test(entry.name) ? read(`${folder}/${entry.name}`) : ""))
    .join("\n");
const studio = [sources("components/admin"), sources("app/admin"), read("lib/studio-nav.ts"), read("lib/home-story.ts")].join("\n").replace(/&apos;|&rsquo;/g, "’");

test("every button and field the guide names is in Studio, by that name", () => {
  // Bold in a sentence of its own, or in Indonesian, is an emphasis and not a name.
  const names = [...guide.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => match[1]).filter((name) => !/[.:]$/.test(name) && !/^(hilaz\.|\+$)/.test(name));
  assert.ok(names.length > 25, `${names.length} names`);
  for (const name of new Set(names)) assert.ok(studio.includes(name), `"${name}" is not in Studio`);
  for (const step of ["First screen", "The sheets", "The yellow page", "More", "Pages", "Settings", "Quick note"]) {
    assert.ok(guide.includes(step), step);
    assert.ok(studio.includes(step), `"${step}" is not in Studio`);
  }
});

test("its pictures are there, its table leads somewhere, and Studio leads to it", () => {
  for (const [, path] of guide.matchAll(/src="([^"]+)"/g)) assert.ok(existsSync(new URL(`../docs/${path}`, import.meta.url)), path);
  const headings = [...guide.matchAll(/^## (.+)$/gm)].map((match) => match[1].toLowerCase().replace(/[^\w ]/g, "").replace(/ /g, "-"));
  for (const [, anchor] of guide.matchAll(/\]\(#([^)]+)\)/g)) assert.ok(headings.includes(anchor), `#${anchor}`);
  assert.match(read("lib/studio-nav.ts"), /GUIDE_URL = "https:\/\/github\.com\/milhan-z\/hilman\/blob\/master\/docs\/PANDUAN\.md"/);
  assert.match(read("app/admin/pages/page.tsx"), /href=\{GUIDE_URL\} target="_blank" rel="noopener noreferrer"/);
});

test("the numbers it gives for a site with a lot in it are the ones in the code", () => {
  const number = (path: string, name: string) => Number(read(path).match(new RegExp(`const ${name} = (\\d+);`))?.[1]);
  const journal = "components/journal/journal-contents.tsx";
  const works = "components/works-explorer.tsx";
  assert.ok(guide.includes(`| Works | ${number(works, "ENOUGH_TO_SEARCH")} karya |`), "when a search appears on Works");
  assert.ok(guide.includes(`| Works di HP | ${number(works, "ON_A_PHONE") + 2} karya di satu bidang | Yang tampil ${number(works, "ON_A_PHONE")} pertama`), "how many a phone shows");
  assert.ok(guide.includes(`| Journal | ${number(journal, "WORTH_SEARCHING") + 1} tulisan |`), "when a search appears in the Journal");
  assert.ok(guide.includes(`| Journal | ${number(journal, "FRESH") + 3} tulisan | ${number(journal, "FRESH")} terbaru`), "how many entries lie open");
});
