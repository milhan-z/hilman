import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { PAGE_SCHEMAS } from "../components/admin/page-schemas";
import { AboutSheet, aboutPhoto, afterGreeting } from "../components/about-sheet";
import { rolesWithOpenLinks, toolLine } from "../lib/about-roles";
import { mockPages } from "../lib/mock";
import { inScript, personData } from "../lib/person";
import { PROFILE_DEFAULTS, resolveProfileData } from "../lib/profile";

/**
 * About, in the style of Hilman's old About Me page — one sheet of cream
 * linen paper lying on the page, a card clipped over its corner with his
 * photo on a yellow block — and filled with the notebook's own About, each
 * thing said once.
 *
 * The first version of it copied the old page's words as well as its look:
 * a CV summary and contacts on the card, then the notebook's own greeting
 * and introduction again underneath. What is pinned here is that it does
 * not happen again, with the copy the live site actually holds.
 */

const about = PROFILE_DEFAULTS.about;
const page = readFileSync(new URL("../app/(site)/about/page.tsx", import.meta.url), "utf8");
const h = React.createElement;

/** What the live site's About held when the card arrived: saved from the Studio. */
const live = resolveProfileData("about", {
  lede: "I’m Hilman. An Informatics student at ITS, with a soft spot for the creative side of things.",
  story: about.story,
  interests: about.interests,
  personal_note: "The people are part of the story, too.",
  focus: about.focus,
  community_heading: about.community_heading,
  community_story: about.community_story,
});

const sheet = (d: Record<string, any> = live, props: Partial<Parameters<typeof AboutSheet>[0]> = {}) =>
  renderToStaticMarkup(
    h(AboutSheet, {
      photo: { src: "https://images.example/hilman-card.png", alt: d.portrait_alt, cutout: true },
      lede: d.lede,
      interests: d.interests,
      story: d.story,
      note: d.personal_note,
      focus: d.focus,
      roles: d.timeline,
      ...props,
    })
  );

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

test("nothing is said twice, with the copy the live site holds", () => {
  const out = sheet();
  assert.equal(count(out, "Hi, I&#x27;m"), 1, "one greeting");
  assert.ok(!page.includes("Hi, I&apos;m"), "and no second one on the page under the sheet");
  assert.equal(count(out, "Hilman."), 1, "the saved introduction's own \"I’m Hilman.\" is not said again under the greeting");
  assert.equal(count(out, "Informatics student"), 1, "one introduction");
  for (const paragraph of live.story) assert.equal(count(out, paragraph.slice(0, 40)), 1);
  assert.equal(count(out, "part of the story"), 1, "the note once…");
  assert.ok(!/<Kicker>the people are part of the story<\/Kicker>/.test(page), "…because the people section's kicker no longer says it too");
  assert.match(page, /<Kicker>a little more than the work<\/Kicker>/);
});

test("the greeting carries the introduction on, whatever the introduction opens with", () => {
  assert.equal(afterGreeting("I’m Hilman. An Informatics student at ITS."), "An Informatics student at ITS.");
  assert.equal(afterGreeting("I'm Hilman, an Informatics student at ITS."), "An Informatics student at ITS.");
  assert.equal(afterGreeting("I'm Hilman — a student who makes things."), "A student who makes things.");
  assert.equal(afterGreeting("I'm Hilman."), "", "an introduction that was only the name is not shown");
  assert.equal(afterGreeting("I'm Hilman Azhar, and I make things."), "I'm Hilman Azhar, and I make things.", "anything else is shown as written");
  assert.equal(afterGreeting(about.lede), about.lede);
});

test("the card: the photo on its yellow block, the greeting signed in red, and the way on", () => {
  assert.equal(about.portrait_cutout, "hilman/about-portrait-card");
  assert.ok(about.portrait_alt.length > 20, "described for a screen reader");
  const out = sheet();
  assert.match(out, /<svg viewBox="0 0 24 80" fill="none" aria-hidden="true"/, "the paperclip, decoration only");
  assert.match(out, /<div class="relative aspect-\[4\/5\] overflow-hidden bg-hl"><img alt="Hilman from the waist up/);
  assert.match(out, /fetchPriority="high" loading="eager"/, "the page's LCP at every width: asked for first, never lazily");
  assert.match(out, /object-contain object-bottom/, "a cut-out stands on the block rather than being cropped to it");
  assert.match(sheet(live, { photo: { src: "https://images.example/p.jpg", alt: "Hilman", cutout: false } }), /object-cover/, "a plain portrait fills it");
  assert.ok(!sheet(live, { photo: null }).includes("<img"), "and with no photo the card is words alone");
  assert.equal(aboutPhoto({ portrait_cutout: "https://images.example/c.png", portrait: "https://images.example/p.jpg" })?.cutout, true);
  assert.equal(aboutPhoto({}), null);
  const shipped = aboutPhoto(about)?.src ?? "";
  assert.ok(shipped.startsWith("/") && existsSync(new URL(`../public${shipped}`, import.meta.url)), "the starting portrait needs no second connection");

  assert.match(out, /<h2 id="about-hello"[^>]*>Hi, I&#x27;m <span class="[^"]*font-hand[^"]*text-cream-red[^"]*">Hilman\.<span aria-hidden="true"[^>]*><svg[^>]*class="bits-draw text-hl"/, "Hilman. signed in red, the pen drawing under it");
  assert.match(out, /<p class="[^"]*text-cream-soft[^"]*">An Informatics student at ITS, with a soft spot for the creative side of things\.<\/p>/);
  assert.match(out, /<ul aria-label="A few things I gravitate towards" class="[^"]*font-hand[^"]*">(<li[^>]*>[^<]+<\/li>){5}<\/ul>/, "the interests, jotted down in one line");
  assert.doesNotMatch(out, /[✦★✨]/, "and no stars around them");
  assert.match(out, /<a class="[^"]*bg-hl text-hl-ink[^"]*" data-tone="pen" href="\/connect">Let&#x27;s make something<\/a>/);
  assert.match(out, /<a class="[^"]*border-cream-ink text-cream-ink[^"]*" data-tone="paper" href="\/works">See my work<\/a>/, "a ghost button drawn for the paper");
});

test("on the paper: the story in a book's letters, the note in red, experience and curiosity beside them", () => {
  const out = sheet();
  assert.match(out, /<section aria-labelledby="about-hello" class="[^"]*grid/, "named by the card");
  // Three of the four people who tried the site skipped a story in handwriting.
  const told = out.match(/<div class="([^"]*)">(<p>[\s\S]*?<\/p>)<\/div>/) ?? [];
  assert.match(told[1] ?? "", /font-display/);
  assert.doesNotMatch(told[1] ?? "", /font-hand/);
  assert.deepEqual([...(told[2] ?? "").matchAll(/<p>([^<]*)<\/p>/g)].map((p) => p[1]), about.story, "his story, a paragraph for each one he wrote");
  assert.match(out, /<p class="[^"]*font-hand[^"]*text-cream-red[^"]*">The people are part of the story, too\.<\/p>/);
  assert.match(out, /<h3 id="about-experience"[^>]*><span aria-hidden="true" class="absolute[^"]*-z-10"><span class="bits-draw-holder"><span aria-hidden="true" data-trigger="view" class="bits-brush bits-marker text-hl"/, "the marker, waiting for the screen");
  assert.match(out, /<p class="text-sm italic text-cream-soft">July 2023 – July 2024<\/p>/);
  assert.match(out, /Coordinator of Daarul Rahman III Media<\/p><p class="mt-0\.5 text-\[0\.95rem\] text-cream-soft">[^<]*Islamic boarding school[^<]*<\/p>/, "said so that somebody from elsewhere knows what it is");
  assert.match(out, /<h3 id="focus-heading"[^>]*><span aria-hidden="true" class="absolute[^"]*-z-10"><span class="bits-draw-holder"><span aria-hidden="true" data-trigger="view" class="bits-brush bits-marker text-hl"/);
  const ways = out.match(/<ul aria-labelledby="focus-heading"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? "";
  assert.deepEqual([...ways.matchAll(/href="([^"]+)"/g)].map((link) => link[1]), ["design", "film", "film", "code"].map((field) => `/works?stream=${field}`), "where his curiosity goes, and each leads to what came of it");
  assert.doesNotMatch(sheet({ ...live, focus: ["Cooking"] }).match(/<ul aria-labelledby="focus-heading"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? "", /<a |→|↗/, "no arrow where there is nothing to go to");
  assert.ok(out.indexOf('id="about-experience"') < out.indexOf('id="focus-heading"'), "what he has done before what he likes");
});

test("a role says what he did and where to see it, once he has written that", () => {
  const roles = [
    { year: "2026", text: "Vice Coordinator", place: "CommTECH", did: "Planned the days.\n\n  Cut the after movie.  ", link: "/works/camp", link_label: "How it went" },
    { year: "2023", text: "Teacher", place: "A school" },
  ];
  const out = sheet(live, { roles });
  assert.match(out, /CommTECH<\/p><ul[^>]*><li>Planned the days\.<\/li><li>Cut the after movie\.<\/li><\/ul>/, "one thing per line, blank lines left out");
  assert.match(out, /<a class="[^"]*min-h-11[^"]*" href="\/works\/camp">How it went<\/a>/, "a link as tall as a finger");
  assert.match(out, /A school<\/p><\/li>/, "and nothing after the place of a role that says no more");
  assert.match(sheet(live, { roles: [{ ...roles[0], link: "https://its.ac.id", link_label: "" }] }), /<a [^>]*href="https:\/\/its\.ac\.id"[^>]*rel="noopener noreferrer"[^>]*>See more<\/a>|<a [^>]*rel="noopener noreferrer"[^>]*href="https:\/\/its\.ac\.id"[^>]*>See more<\/a>/);
});

test("a role does not lead to a work that is not on the site", () => {
  const roles = [{ text: "A", link: "/works/camp" }, { text: "B", link: "/works?stream=film" }, { text: "C", link: "https://its.ac.id" }, { text: "D" }];
  assert.deepEqual(rolesWithOpenLinks(roles, ["studio"]).map((role) => role.link), [undefined, "/works?stream=film", "https://its.ac.id", undefined]);
  assert.deepEqual(rolesWithOpenLinks(roles, ["camp"]).map((role) => role.link)[0], "/works/camp");
  assert.deepEqual(rolesWithOpenLinks([null, { text: " " }, { year: "2026" }, { text: "E" }], []).map((role) => role.text), ["E"], "a row without a role is not one");
  assert.match(page, /rolesWithOpenLinks\(d\.timeline, works\)/);
});

test("his two roles at ITS Global Engagement say what he did there", () => {
  const roles = about.timeline.filter((role: { place: string }) => role.place === "ITS Global Engagement");
  assert.equal(roles.length, 2);
  for (const role of roles) {
    const lines = role.did.split("\n");
    assert.ok(lines.length >= 2 && lines.length <= 4, role.text);
    for (const line of lines) assert.ok(line.length <= 110, line);
    const work = role.link.match(/^\/works\/([a-z0-9-]+)$/)?.[1];
    if (work) assert.ok(existsSync(new URL(`../public/works/${work}`, import.meta.url)), `${work} has its pictures here`);
  }
});

test("what he won stands right under his story, the place first, and leads to the work", () => {
  const out = sheet(live, { prizes: about.prizes });
  assert.ok(out.indexOf('id="about-awards"') > out.indexOf(live.personal_note.slice(0, 20)), "after his own words…");
  assert.ok(out.indexOf('id="about-awards"') < out.indexOf('id="about-experience"'), "…and before the long list of roles, on a phone too");
  assert.deepEqual([...out.matchAll(/<span class="[^"]*font-hand[^"]*text-cream-red[^"]*">(\d(?:st|nd|rd))<\/span>/g)].map((match) => match[1]), about.prizes.map((prize: { rank: string }) => prize.rank));
  for (const prize of about.prizes) assert.ok(out.includes(`href="${prize.link}"`), prize.text);
  assert.ok(!sheet().includes("about-awards"), "nothing won, nothing said");
  // Only what the works say themselves: both were won with a team.
  assert.deepEqual(about.prizes.map((prize: { link: string }) => prize.link), ["/works/kidnesia", "/works/batchnexus"]);
  assert.match(page, /prizes=\{rolesWithOpenLinks\(d\.prizes, works\)\}/, "and none leads to a work that is not on the site");
});

test("no software", () => {
  assert.ok(!("toolbox" in about), "no default");
  assert.ok(!PAGE_SCHEMAS.about.fields.some((f) => f.key === "toolbox"), "no field");
  assert.ok(!/Software|Photoshop|Figma/.test(sheet(about)), "nothing on the page");
});

test("one sheet of paper on the page's own background, holding all of About", () => {
  // The page is not paper: its background shows around the sheet, and the
  // title sits on it, above the sheet, as on the old page.
  assert.ok(!/-mb-16|data-theme="light" className="paper-linen/.test(page), "not a paper page from edge to edge");
  const sheetAt = page.indexOf('<div className="paper-linen relative mt-14 rounded-[3px] shadow-lift');
  assert.ok(sheetAt > page.indexOf("<header"), "one sheet, under the title");
  // Everything else is written on it: the card and what is beside it, then
  // in the light theme the people, the moments and the invitation.
  const island = page.indexOf('<div data-theme="light" className="px-6');
  assert.ok(sheetAt < page.indexOf("<AboutSheet") && page.indexOf("<AboutSheet") < island);
  for (const mark of ['id="people"', "<PersonalMoments", 'id="about-connect-heading"']) assert.ok(page.indexOf(mark) > island, mark);
  // The card is clipped over the sheet's top-left corner.
  assert.match(sheet(), /<div class="relative z-10 -mt-8 sm:-mx-4 sm:-mt-10 lg:-ml-5 lg:mr-0 xl:-ml-8"><div class="relative rotate-\[-0\.6deg\] bg-cream/);

  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.paper-linen \{\s*background-color: var\(--cream\);\s*background-image:\s*repeating-linear-gradient\(0deg, var\(--cream-weave\)/, "linen: the cream, woven");
  assert.match(css, /\[data-theme="light"\] \{/, "a theme any element can carry, not only the root");
  assert.match(css, /\.paper-linen \[data-theme="light"\] \{\s*--pen: var\(--pen-deep\);/, "links on the sheet one shade deeper, over 4.5:1");
  assert.ok(!/dark:/.test(readFileSync(new URL("../components/about-sheet.tsx", import.meta.url), "utf8") + page), "no dark: variant, which would still match the site's dark root");
});

test("the old page lent its look, not its CV", () => {
  // No summary, contacts, full name or education copied onto the card: the
  // notebook introduces itself, and people reach Hilman through Connect.
  for (const key of ["name", "summary", "contact_email", "instagram", "phone", "details"]) {
    assert.ok(!(key in about), `no ${key} default`);
    assert.ok(!PAGE_SCHEMAS.about.fields.some((f) => f.key === key), `no ${key} field`);
  }
  const out = sheet(about);
  assert.ok(!/mailto:|instagram\.com|wa\.me/.test(out), "no contacts");
  assert.ok(!/over 3 years|Muhammad Hilman Azhar|I am an Informatics student/.test(out), "none of its words");
  // Abroad nobody knows the letters ITS, so this page writes them out, once.
  assert.equal(count(out, "Institut Teknologi Sepuluh Nopember"), 1);
});

test("the page: the old title, the sheet, then the rest of the notebook's About", () => {
  assert.match(page, /<h1[^>]*about-title[^>]*>About me<\/h1>/);
  assert.match(readFileSync(new URL("../app/globals.css", import.meta.url), "utf8"), /\.about-title \{ color: var\(--pen\); \}\nhtml\[data-theme="light"\] \.about-title \{ color: var\(--ink\); \}/, "yellow at night, ink on paper: the yellow that can be read there is brown");
  assert.match(page, /<span aria-hidden className="h-\[3px\] min-w-8 flex-1 bg-hl" \/>/, "the yellow rule running into it");
  const order = ["<header", "<AboutSheet", 'id="people"', "<PersonalMoments", 'id="about-connect-heading"'].map((mark) => page.indexOf(mark));
  assert.ok(order.every((at) => at > 0), String(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order, "in that order");
});

test("the Studio edits every part of it", () => {
  const fields = new Map(PAGE_SCHEMAS.about.fields.map((f) => [f.key, f]));
  for (const key of ["portrait_cutout", "lede", "interests", "story", "personal_note", "prizes", "focus", "timeline", "community_story", "moments"]) {
    assert.ok(fields.has(key), key);
  }
  assert.match(fields.get("lede")?.hint ?? "", /no need to say your name again/i);
  const timeline = fields.get("timeline");
  assert.deepEqual(timeline?.kind === "objectList" && timeline.columns.map((c) => c.key), ["year", "text", "place", "did", "link", "link_label"]);
  assert.ok(!fields.has("currently"));
});

test("the seeded demo copy still gives way to these defaults, and the Studio still wins", () => {
  const seed = mockPages.find((p) => p.slug === "about")!.data;
  const shown = resolveProfileData("about", seed);
  assert.equal(shown.lede, about.lede);
  assert.deepEqual(shown.timeline, about.timeline);
  assert.equal(shown.toolbox, undefined, "the seed's invented toolbox is screened out, and nothing replaces it");
  assert.equal(shown.portrait_cutout, about.portrait_cutout);
  assert.notEqual(shown.portrait, seed.portrait, "the seed's stock portrait is screened out");
  const custom = resolveProfileData("about", { focus: ["Type design"], portrait_cutout: "" });
  assert.deepEqual(custom.focus, ["Type design"], "focus written in the Studio replaces the default");
  assert.equal(custom.portrait_cutout, "", "and a cut-out removed there stays removed");
});

test("whoever has his application in front of them can match it to the page", () => {
  // "I saw no full name", somebody on a selection committee said, and a
  // recruiter missed what he studies for and since when.
  assert.equal(about.full_name, "Muhammad Hilman Azhar");
  const out = sheet(resolveProfileData("about", {}), { fullName: about.full_name });
  assert.match(out, /Hilman\.[\s\S]*<p[^>]*>Muhammad Hilman Azhar<\/p>[\s\S]*A bachelor’s student in Informatics since 2024/, "under the greeting, before the introduction");
  assert.doesNotMatch(sheet(), /Muhammad/, "and nothing there when he leaves it empty");
  assert.match(page, /fullName=\{text\(d\.full_name\)\}/);
  assert.ok(PAGE_SCHEMAS.about.fields.some((field) => "key" in field && field.key === "full_name"), "he can change it, or leave it out, in Studio");
  assert.doesNotMatch(about.lede, /\b(first|second|third|fourth)[- ]year\b/, "a year of study would be wrong by August");
});

test("a search engine is told who the page is about", () => {
  const told = personData({ name: "Muhammad Hilman Azhar", socials: [{ url: "https://github.com/milhan-z" }, { url: "not an address" }, { url: null }] });
  assert.equal(told["@type"], "ProfilePage");
  assert.equal(told.mainEntity.name, "Muhammad Hilman Azhar");
  assert.equal(told.mainEntity.alternateName, "Hilman");
  assert.deepEqual(told.mainEntity.sameAs, ["https://github.com/milhan-z"]);
  assert.equal(inScript({ a: "</script><b>" }), '{"a":"\\u003c/script>\\u003cb>"}', "nothing typed in Studio can close the script it stands in");
  assert.match(page, /type="application\/ld\+json"/);
});

test("what he works with is on the page, by field, in plain words", () => {
  // A recruiter and a lead developer both looked for it and found a timeline
  // of media work. No logos and no bars: how good he is, the works say.
  const tools = (about.tools as string[]).map(toolLine);
  assert.deepEqual(tools.map((row) => row.field), ["Code", "Design", "Film"]);
  assert.deepEqual(toolLine("Figma, Illustrator"), { field: "", names: "Figma, Illustrator" }, "a line without a field is fine, too");
  const out = sheet(resolveProfileData("about", {}), { tools });
  assert.match(out, /What I work with[\s\S]*<dt[^>]*>Code<\/dt><dd[^>]*>Next\.js, React/);
  assert.ok(out.indexOf("Work experience") < out.indexOf("What I work with"), "under the roles, in the same column");
  assert.doesNotMatch(sheet(), /What I work with/, "and no empty heading when he leaves it out");
  assert.ok(PAGE_SCHEMAS.about.fields.some((field) => "key" in field && field.key === "tools"));
});
