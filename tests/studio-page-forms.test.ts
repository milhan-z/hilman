import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { cleanPageData, PAGE_SCHEMAS, readField } from "../components/admin/page-schemas";
import { linesToList, listToLines, partSummary, partsOf } from "../components/admin/page-parts";
import { SettingsForm } from "../components/admin/settings-form";
import { StructuredPageEditor } from "../components/admin/structured-page-editor";
import { PROFILE_DEFAULTS, resolveProfileData } from "../lib/profile";

/**
 * The pages that describe you, as forms. About was every field it has, one
 * under the other: ten screens on a phone before the CV at the end of it.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
const draw = (element: React.ReactElement) => renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router as never }, element));
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const values = (slug: string) => {
  const shown = resolveProfileData(slug, {});
  return Object.fromEntries(PAGE_SCHEMAS[slug].fields.map((field) => [field.key, readField(shown, field)]));
};
const form = (slug: string) =>
  draw(React.createElement(StructuredPageEditor, { schema: PAGE_SCHEMAS[slug], title: PAGE_SCHEMAS[slug].title, data: {}, initialData: resolveProfileData(slug, {}), previewHref: `/${slug}` }));

test("a page opens as its parts, each saying what it holds", () => {
  for (const slug of ["home", "about"]) {
    const out = form(slug);
    for (const part of partsOf(PAGE_SCHEMAS[slug])) {
      assert.match(out, new RegExp(`<button[^>]*aria-expanded="false"[^>]*>(?:(?!</button>)[\\s\\S])*${part.name}`), `${slug}: ${part.name}`);
    }
    assert.doesNotMatch(out, /<textarea|<input/, `${slug}: nothing to fill in until a part is opened`);
  }
  assert.match(words(form("about")), /An Informatics student at Institut Teknologi Sepuluh Nopember/, "his own words, so he sees which part it is");
});

test("the summary of a part is what is in it now", () => {
  const home = Object.fromEntries(partsOf(PAGE_SCHEMAS.home).map((part) => [part.name, partSummary(part.fields, values("home"))]));
  assert.doesNotMatch(Object.values(home).join(" "), /\*/, "without the marks for the red pen");
  assert.match(home["First screen"], /design/i);
  assert.match(home["The sheets"], /^\d+ sheets: \w+/);
  const about = partsOf(PAGE_SCHEMAS.about).map((part) => partSummary(part.fields, values("about")));
  assert.ok(about.every((line) => line.length > 0));
  assert.equal(partSummary(PAGE_SCHEMAS.about.fields, {}), "Empty, so the page leaves it out");
});

test("every field of a page in parts belongs to one, and a short page has none", () => {
  for (const [slug, schema] of Object.entries(PAGE_SCHEMAS)) {
    const parts = partsOf(schema);
    assert.deepEqual(parts.flatMap((part) => part.fields.map((field) => field.key)).sort(), schema.fields.map((field) => field.key).sort(), slug);
    if (schema.fields.length > 4) assert.ok(parts.every((part) => part.name), `${slug} is long enough to need names`);
    else assert.deepEqual(parts.map((part) => part.name), [undefined], `${slug} is short enough to be open`);
  }
  assert.match(form("connect"), /<textarea/);
});

test("short phrases are one field with a line each, and a story is written in one piece", () => {
  // They were a box per phrase and a box per paragraph, each with three buttons beside it.
  for (const text of ["", "maps", "maps\n", "maps\n\ncameras", "maps\ncameras\n  "]) assert.equal(listToLines(linesToList(text, false), false), text);
  for (const text of ["", "One.", "One.\n", "One.\n\n", "One.\n\nTwo\nlines.", "One.\n\n\n\nTwo."]) assert.equal(listToLines(linesToList(text, true), true), text);
  assert.deepEqual(linesToList("One.\n\nTwo\nlines.", true), ["One.", "Two\nlines."]);
  const saved = cleanPageData(PAGE_SCHEMAS.about, { ...values("about"), interests: linesToList("maps\n\n cameras \n", false), story: linesToList("One.\n\n\nTwo.\n", true) }, {});
  assert.deepEqual(saved.interests, ["maps", "cameras"], "empty lines are not phrases");
  assert.deepEqual(saved.story, ["One.", "Two."]);
});

test("a list of things is a list: each one folds under its own name", () => {
  for (const [slug, schema] of Object.entries(PAGE_SCHEMAS)) {
    for (const field of schema.fields) {
      if (field.kind !== "objectList") continue;
      const columns = field.columns.map((column) => column.key);
      assert.ok(field.foldUnder.length > 0 && [...field.foldUnder, ...(field.foldDetail ?? [])].every((key) => columns.includes(key)), `${slug}.${field.key}`);
    }
  }
  const lab = form("lab");
  assert.match(words(lab), /Somebody behind the wall/);
  assert.doesNotMatch(lab, /value="Somebody behind the wall"/);
});

test("nothing changed, nothing to press", () => {
  // The same rule the editor of a work has: the yellow button is there when it does something.
  assert.doesNotMatch(form("about"), /Save/);
  assert.match(form("about"), /View live/);
  assert.match(read("components/admin/structured-page-editor.tsx"), /<SaveBar/);
  assert.match(read("components/admin/settings-form.tsx"), /<SaveBar/);
});

test("Settings lists where to find you by name, and still says when a link goes nowhere", () => {
  const settings = { socials: [{ label: "LinkedIn", url: "https://www.linkedin.com/in/hilman" }, { label: "GitHub", url: "https://github.com/" }], nav: [{ label: "Works", href: "/works" }] };
  const out = draw(React.createElement(SettingsForm, { settings: settings as never }));
  assert.doesNotMatch(out, /<input/);
  assert.match(words(out), /LinkedIn[\s\S]*linkedin\.com\/in\/hilman/);
  assert.match(words(out), /GitHub[\s\S]*front page, not your profile/);
});
