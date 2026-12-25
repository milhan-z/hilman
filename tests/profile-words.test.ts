import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { cleanPageData, PAGE_SCHEMAS, readField } from "../components/admin/page-schemas";
import { PROFILE_DEFAULTS, resolveProfileData } from "../lib/profile";

/**
 * The page texts were rewritten in Hilman's own voice in December 2026.
 *
 * Studio's page form stores every field it shows, so a page that was only
 * opened and saved holds the words of that day. The fixture is what the
 * second set of defaults said; none of it was ever a decision, and it must
 * not keep the newer words off the site.
 */
const before: Record<string, Record<string, unknown>> = JSON.parse(
  readFileSync(new URL("./fixtures/profile-defaults-2.json", import.meta.url), "utf8")
);

for (const [slug, words] of Object.entries(before)) {
  test(`${slug}: words that were only ever the default give way to the new ones`, () => {
    for (const [key, old] of Object.entries(words)) {
      assert.notDeepEqual(PROFILE_DEFAULTS[slug][key], old, `${key} was rewritten`);
      for (const saved of [{ [key]: old }, { [key]: old, profile_version: 2 }]) {
        assert.deepEqual(resolveProfileData(slug, saved)[key], PROFILE_DEFAULTS[slug][key], `${key}, saved ${"profile_version" in saved ? "in the new Studio" : "before it"}`);
      }
    }
  });
}

test("and so do they after Studio's form has saved them, with its blank fields", () => {
  for (const [slug, words] of Object.entries(before)) {
    const schema = PAGE_SCHEMAS[slug];
    const shown = { ...PROFILE_DEFAULTS[slug], ...words };
    const fields = Object.fromEntries(schema.fields.map((field) => [field.key, readField(shown, field)]));
    const saved = { ...cleanPageData(schema, fields, {}, Object.keys(PROFILE_DEFAULTS[slug])), profile_version: 2 };
    const now = resolveProfileData(slug, saved);
    for (const key of Object.keys(words)) assert.deepEqual(now[key], PROFILE_DEFAULTS[slug][key], `${slug}.${key}`);
  }
});

test("what the live About page holds since September gives way as well", () => {
  const held = {
    story: [
      "My days move between graphic design, video editing, motion, photography, and code. I like exploring how they can work together — an idea might become an image, a moving story, or something you can actually interact with.",
      "This notebook brings those parts of me together. The things I make, the thinking behind them, and the little discoveries I want to keep.",
    ],
    community_heading: "Good things happen together.",
  };
  const shown = resolveProfileData("about", held);
  assert.deepEqual(shown.story, PROFILE_DEFAULTS.about.story);
  assert.equal(shown.community_heading, PROFILE_DEFAULTS.about.community_heading);
});

test("no page speaks in dashes", () => {
  for (const [slug, page] of Object.entries(PROFILE_DEFAULTS)) {
    // Years are the one place for them: "February 2026 – now".
    const { timeline: _timeline, ...words } = page;
    assert.doesNotMatch(JSON.stringify(words), /[—–]/, slug);
  }
});
