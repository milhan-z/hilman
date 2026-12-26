import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { cleanPageData, PAGE_SCHEMAS, readField } from "../components/admin/page-schemas";
import { HomeIndex } from "../components/story/home-index";
import { HomeStory } from "../components/story/home-story";
import { localTimeLine } from "../components/story/local-time";
import { formatStoryPhotos, homeFacts, sheetFromWork, parseInk, sentenceLines, hangWalls, parseStoryPhotos, storyPages, storyPrints, workRows, STORY_LOOKS, withOpenLinks } from "../lib/home-story";
import { PROFILE_DEFAULTS, resolveProfileData } from "../lib/profile";
import { PROFILE_VERSION } from "../lib/profile-version";
import { publicReaders, READERS_SHOWN_FROM } from "../lib/readers";
import { sayOnce } from "../lib/say-once";
import type { JournalPost } from "../lib/types";
import { fieldNamed } from "../lib/works-fields";
import { curatedOrder } from "../lib/works-order";

/**
 * Home is one scroll: a hello, a yellow page, a few sheets of paper laid on
 * top of each other. What is pinned here is what must stay true however it
 * is restyled: everything is in the server's HTML, the plain page comes
 * first, nothing takes the scrollbar over, and what Studio stores is what
 * the page shows.
 */

const h = React.createElement;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const home = PROFILE_DEFAULTS.home;
const note = {
  id: "n1", slug: "a-real-note", title: "A real note", excerpt: "What it starts with.",
  cover_public_id: null, status: "published", featured: false, reading_minutes: 2, published_at: "2026-10-01T00:00:00Z",
} satisfies JournalPost;
const pages = storyPages(home.story, note);
const facts = homeFacts(home.facts);
const now = PROFILE_DEFAULTS.connect.availability;
const out = renderToStaticMarkup(
  h(HomeStory, {
    headline: home.headline, intro: home.intro, now, statement: home.statement, statementNote: home.statement_note, facts, pages,
    portrait: { src: "https://images.example/hilman.png", alt: "Hilman", cutout: true },
  })
);

const css = read("components/story/story.css").replace(/\/\*[\s\S]*?\*\//g, "");

/* ── what is on the page ──────────────────────────────────── */

test("the first screen says who he is, what he does, and where the work is", () => {
  assert.equal(out.match(/<h1\b/g)?.length, 1);
  assert.match(out, /<h1[^>]*>Hello, I’m <br class="story-break"\/>.*?Hilman/, "two lines on a laptop; on a phone, where the break is gone, there is still a space");
  assert.ok(home.headline.split(/\s+/).length <= 12, "in about ten words");
  const words = out.replace(/<[^>]+>/g, "");
  assert.ok(words.includes(home.headline.replaceAll("*", "")), "said in one plain sentence");
  assert.ok(words.includes(home.intro), "with where he studies, for somebody who has never heard of ITS");
  assert.match(home.intro, /Indonesia/);
  assert.ok(words.includes(now) && out.indexOf(now) < out.indexOf('href="/works"'), "and what he is free for, which Connect says too, from the same field");
  assert.ok(out.indexOf('class="story-lead') < out.indexOf('href="/works"'), "then the way to the work…");
  assert.ok(out.indexOf('href="/works"') < out.indexOf('data-look='), "…before anything has to be scrolled");
  assert.match(out, /<img alt="Hilman" fetchPriority="high" loading="eager"/, "his photo is asked for first: it is the page's largest picture");
});

test("what he does leads to it: each thing in the sentence is a way into that work", () => {
  const lead = out.match(/<p class="story-lead[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
  assert.deepEqual([...lead.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((link) => [link[2], link[1]]), [
    ["design interfaces", "/works?stream=design"],
    ["build them", "/works?stream=code"],
    ["edit videos", "/works?stream=film"],
  ]);
  assert.equal(fieldNamed("take photos"), "visual-stories");
  assert.equal(fieldNamed("write code"), "digital-lab");
  assert.equal(fieldNamed("cook"), undefined, "a word that is no field of his is only underlined");
  const own = renderToStaticMarkup(h(HomeStory, { headline: "I *cook* and *draw posters*.", pages: [] }));
  assert.doesNotMatch(own, /stream=code/);
});

test("his work lies around him: one print for each of the first sheets", () => {
  const prints = storyPrints(pages);
  assert.deepEqual(prints.map((print) => [print.label, print.href]), [["Design", "#design"], ["Build", "#build"], ["Film", "#film"]]);
  for (const print of prints) {
    assert.ok(!/\.mp4/.test(print.src), "a still, so nothing plays on the first screen");
    assert.ok(out.includes(`<a href="${print.href}" class="story-pinned"`), `${print.label} is on the first screen`);
  }
  assert.ok(out.indexOf("story-pinned") < out.indexOf("data-look="));
  const film = (pictures: string) => storyPrints(storyPages([{ look: "film", title: "A film", pictures }], note))[0].src;
  assert.equal(film("/a.mp4\n/a.webp\n/tall.mp4\n/tall.webp"), "/a.webp", "a film lends its still…");
  assert.equal(film("/a.mp4\n/a.webp\n/tall.mp4\n/tall.webp\n/people.webp"), "/people.webp", "…or the picture it has beyond them, for a small card");
  assert.deepEqual(storyPrints(storyPages([{ look: "note", title: "Words", text: "x" }, { look: "fan", title: "No picture" }], note)), [], "and none where there is nothing to show");
});

test("the yellow page does not say the first screen again", () => {
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter((word) => word.length > 4);
  const first = new Set(plain(home.headline));
  assert.deepEqual(plain(home.statement).filter((word) => first.has(word)), []);
});

test("the yellow page says one thing per line", () => {
  assert.deepEqual(sentenceLines(home.statement), ["I like making things.", "Sometimes it’s a *logo*,", "sometimes an *invitation*,", "sometimes a *film*."]);
  assert.equal(out.match(/<span class="story-line">/g)?.length, 4);
  assert.deepEqual(sentenceLines("One, two, three, four, five, six, seven."), ["One, two, three, four, five, six, seven."], "a sentence with that many commas is not a list of lines");
  assert.deepEqual(sentenceLines("Only this"), ["Only this"]);
});

test("and beside it, what a stranger asks next: what he won, and what he was trusted with", () => {
  assert.ok(facts.length >= 3 && facts.length <= 5, "few enough to be read in passing");
  const list = out.slice(out.indexOf('class="story-facts"'), out.indexOf("data-look="));
  for (const fact of facts) {
    assert.ok(list.includes(fact.text) && list.includes(fact.mark!));
    assert.ok(list.includes(`href="${fact.link}"`), `${fact.text} can be checked`);
  }
  // A prize won with others says so in the same breath.
  for (const prize of facts.filter((fact) => /^\d(st|nd|rd|th)$/.test(fact.mark ?? ""))) assert.match(prize.detail ?? "", /team/);
  assert.deepEqual(homeFacts([{ mark: "1st", text: " " }, null, { text: "Said", link: "/works/gone" }], ["here"]), [{ text: "Said", link: undefined }]);
  const bare = renderToStaticMarkup(h(HomeStory, { statement: "Only this.", facts: [], pages: [] }));
  assert.doesNotMatch(bare, /story-facts/, "no empty list");
  assert.ok(PAGE_SCHEMAS.home.fields.some((field) => field.key === "facts"), "and Studio can change them");
});

test("every sheet is in the HTML, finished, with one link further in", () => {
  assert.equal(pages.length, home.story.length);
  for (const page of pages) {
    assert.match(out, new RegExp(`<h2 id="${page.id}-title"[^>]*>${page.title.replace(/[?.]/g, "\\$&")}</h2>`));
    assert.ok(out.includes(`href="${page.link}"`), `${page.id} leads somewhere`);
    assert.ok(out.includes(`id="${page.id}" class="story-target"`), `/#${page.id} is an address`);
    assert.ok(out.includes(`<a href="#${page.id}" class="story-tab">${page.tab}</a>`), "and its tab goes there");
  }
  assert.doesNotMatch(out, /opacity:\s*0|visibility:\s*hidden|display:\s*none/, "nothing is sent hidden");
});

test("a sheet that leads off the site says so", () => {
  const away = renderToStaticMarkup(h(HomeStory, { pages: storyPages([{ look: "fan", title: "Played here", link: "https://sys-fall-2026.vercel.app", link_label: "Open the invitation" }]) }));
  assert.match(away, /target="_blank" rel="noopener noreferrer">Open the invitation<span aria-hidden="true">↗<\/span><span class="sr-only"> \(opens in a new tab\)<\/span>/);
});

test("the sentence and the sheets are about the same three: one designed, one built, one filmed", () => {
  assert.deepEqual(parseInk(home.statement).filter((part) => part.ink).map((part) => part.text), ["logo", "invitation", "film"]);
  assert.deepEqual(pages.slice(0, 3).map((page) => [page.tab, page.link]), [["Design", "/works?stream=design"], ["Build", "/works/see-you-soon"], ["Film", "/works/bundle-of-joy"]]);
  // See You Soon is a website he wrote, so it never stands for his design work.
  assert.doesNotMatch(JSON.stringify(home.story[0]), /See You Soon|invitation/);
});

test("the design sheet shows designs, not one letter: six of them, from different works, each a way to its own", () => {
  const [design] = pages;
  assert.equal(design.look, "wall");
  assert.equal(design.photos.length, 6);
  assert.ok(new Set(design.photos.map((photo) => photo.href)).size >= 4, "from at least four works");
  const sheet = out.slice(out.indexOf('data-look="wall"'), out.indexOf('data-look="fan"'));
  assert.equal(sheet.match(/class="story-tile"/g)?.length, 6);
  for (const photo of design.photos) assert.ok(sheet.includes(`href="${photo.href}"`), photo.src);
});

test("a picture on the wall knows which work it is from, and leads nowhere while that one is not on the site", () => {
  const [wall] = storyPages([{ look: "wall", title: "Designs", pictures: "/works/here/a.webp | A\n/works/gone/b.webp | B\nhilman/c | C" }]);
  assert.deepEqual(wall.photos.map((photo) => photo.href), ["/works/here", "/works/gone", undefined]);
  const [seen] = withOpenLinks([wall], [{ slug: "here", title: "Here It Is", thumbnail_public_id: null, cover_public_id: null }]);
  assert.deepEqual(seen.photos.map((photo) => photo.href), ["/works/here", undefined, undefined]);
  // And whose it is stands on it: six pictures without a name were forgotten
  // by the next sheet.
  assert.deepEqual(seen.photos.map((photo) => photo.name), ["Here It Is", undefined, undefined]);
  const named = renderToStaticMarkup(h(HomeStory, { pages: [seen] } as Parameters<typeof HomeStory>[0]));
  assert.match(named, /<a class="story-tile" href="\/works\/here"><img [^>]*alt="A"[^>]*\/><span class="story-tile-name font-hand">Here It Is<\/span><\/a>/);
  assert.equal(named.match(/story-tile-name/g)?.length, 1, "a picture that leads nowhere has no name on it");
  const many = renderToStaticMarkup(h(HomeStory, { pages: storyPages([{ look: "wall", title: "Many", pictures: Array.from({ length: 9 }, (_, at) => `https://x.test/${at}.jpg | ${at}`).join("\n") }]) }));
  assert.equal(many.match(/class="story-tile"/g)?.length, 6, "a wall has room for six");
  const [fan] = storyPages([{ look: "fan", title: "Phones", pictures: "/works/here/a.webp" }]);
  assert.equal(fan.photos[0].href, undefined, "only on the wall");
});

test("a picture from his own library finds its work too, when it is that work's card or cover", () => {
  const [wall] = storyPages([{ look: "wall", title: "Designs", pictures: "hilman/a | A\nhilman/b | B\nhilman/c | C" }]);
  const [seen] = withOpenLinks([wall], [{ slug: "poster", title: "Poster", thumbnail_public_id: "hilman/a", cover_public_id: null }, { slug: "zine", title: "Zine", thumbnail_public_id: "hilman/x", cover_public_id: "hilman/b" }]);
  assert.deepEqual(seen.photos.map((photo) => [photo.href, photo.name]), [["/works/poster", "Poster"], ["/works/zine", "Zine"], [undefined, undefined]]);
});

test("a wall nobody picked pictures for hangs itself: the works of the field it leads to, in his order", () => {
  const work = (slug: string, stream: string, sort_order: number, thumbnail_public_id: string | null = `hilman/${slug}`) =>
    ({ id: slug, slug, title: slug, subtitle: `About ${slug}`, stream, sort_order, featured: false, thumbnail_public_id, cover_public_id: null }) as Parameters<typeof hangWalls>[1][number];
  const works = [work("second", "visual-design", 2), work("first", "visual-design", 1), work("code", "digital-lab", 0), work("bare", "visual-design", 3, null), ...Array.from({ length: 6 }, (_, at) => work(`more-${at}`, "visual-design", 10 + at))];
  const sheet = (extra: object) => storyPages([{ look: "wall", title: "Designs", link: "/works?stream=design", ...extra }]);
  const [design] = hangWalls(sheet({}), works);
  assert.deepEqual(design.photos.map((photo) => photo.href), ["/works/first", "/works/second", "/works/more-0", "/works/more-1", "/works/more-2", "/works/more-3"], "six, and none without a picture");
  assert.equal(design.photos[0].alt, "first: About first");
  assert.equal(hangWalls(sheet({ link: "/works" }), works)[0].photos[0].href, "/works/code", "of every field when the link is to all of them");
  assert.deepEqual(hangWalls(sheet({ pictures: "/works/x/a.webp | A" }), works)[0].photos.map((photo) => photo.src), ["/works/x/a.webp"], "what he picked himself stays");
  assert.deepEqual(hangWalls(storyPages([{ look: "fan", title: "Phones" }]), works)[0].photos, [], "only a wall");
});

test("and its print beside his portrait is a pile of them", () => {
  const [print] = storyPrints(pages);
  assert.equal(print.under?.length, 2);
  const pinned = out.slice(out.indexOf('data-spot="0"'), out.indexOf('data-spot="1"'));
  assert.equal(pinned.match(/class="story-under"/g)?.length, 2);
  assert.equal(storyPrints(pages)[1].under, undefined, "the others are one picture each");
});

test("a phone's menu is behind a button, so the first screen says what is in here", () => {
  const contents = [{ href: "/works", label: "Works", count: 20 }, { href: "/lab", label: "Lab" }];
  const html = renderToStaticMarkup(h(HomeStory, { headline: home.headline, pages, contents }));
  const row = html.slice(html.indexOf('class="story-contents"'), html.indexOf("</nav>", html.indexOf('class="story-contents"')));
  assert.match(row, /<a [^>]*href="\/works"[^>]*>Works<span[^>]*> 20<\/span><\/a>/);
  assert.match(row, /<a [^>]*href="\/lab"[^>]*>Lab<\/a>/);
  assert.ok(html.indexOf('class="story-contents"') < html.indexOf('class="story-figure"'));
  assert.match(css, /@media \(min-width: 768px\) \{\s*\.story-contents \{\s*display: none;/, "gone where the menu itself is in sight");
  assert.doesNotMatch(out, /story-contents/, "and not there when it has nothing to say");
});

test("the Journal's sheet has the entries after the newest one on the lines that were left", () => {
  const notes = [{ href: "/journal/older", title: "An older note", day: "18 Sep", iso: "2026-09-17T18:01:21Z" }];
  const html = renderToStaticMarkup(h(HomeStory, { pages, notes }));
  const sheet = html.slice(html.indexOf('data-look="note"'));
  assert.match(sheet, /<h3>Also in here<\/h3><ol><li><a [^>]*href="\/journal\/older"[^>]*><time dateTime="2026-09-17T18:01:21Z">18 Sep<\/time><span>An older note<\/span><\/a><\/li><\/ol>/);
  assert.equal(html.match(/story-notes/g)?.length, 1, "on that sheet and no other");
  assert.doesNotMatch(out, /story-notes/, "and not while there is only one");
  const page = read("app/(site)/page.tsx");
  assert.match(page, /filter\(\(post\) => post\.id !== lead\?\.id\)\.slice\(0, 3\)/);
  assert.doesNotMatch(page, /title: "Journal"/, "so the list at the end does not name them again");
});

test("on a phone the sheets come sooner after each other", () => {
  assert.match(css, /--story-hold: 34;/);
  assert.match(css, /@media \(max-width: 1023px\) \{\s*\.story \{[^}]*--story-hold: 14;/);
  assert.match(css, /\.story-hold \{\s*height: calc\(var\(--story-hold\) \* 1svh\)/);
  assert.match(css, /height: calc\(\(100 \+ var\(--story-hold\)\) \* 1lvh - var\(--story-nav\)\)/, "and the ruler that times what moves on them knows it");
});

test("the contents name six works, and a prize stands where the year would", () => {
  const work = (index: number, extra: Record<string, unknown> = {}) => ({ slug: `w${index}`, title: `Work ${index}`, year: 2026, featured: false, meta: {}, ...extra });
  const rows = workRows([work(0, { meta: { award: "3rd place, CyberHack 2026" } }), work(1), work(2, { year: null, meta: null }), work(3), work(4), work(5), work(6)] as never);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows[0], { href: "/works/w0", label: "Work 0", detail: "3rd place, CyberHack 2026" });
  assert.deepEqual(rows.slice(1, 3).map((row) => row.detail), ["2026", undefined]);
  assert.equal(workRows(Array.from({ length: 8 }, (_, index) => work(index, { featured: true })) as never).length, 8, "every pinned one, always");
});

test("the starting pictures are files this site ships, each described", () => {
  for (const row of home.story) {
    for (const photo of parseStoryPhotos(row.pictures)) {
      assert.ok(existsSync(new URL(`../public${photo.src}`, import.meta.url)), `public${photo.src}`);
    }
  }
  for (const img of out.match(/<img [^>]*>/g) ?? []) {
    // The prints around his portrait stand beside their own word, in one link.
    if (/story-(pinned|under)-photo/.test(img)) assert.match(img, /alt=""/);
    else assert.match(img, /alt="[^"]+"/);
  }
  assert.match(out, /<source media="\(max-width: 1023px\)" srcSet="\/works\/bundle-of-joy\/room-tall-poster\.webp"\/>/, "the upright cut on a phone");
  assert.ok(!out.includes("<video"), "no clip is fetched before it is near");
});

test("a sheet is left out when it has nothing to say", () => {
  assert.deepEqual(storyPages(undefined), []);
  assert.deepEqual(storyPages([{ look: "fan", title: "  " }, null, "x"]), []);
  assert.equal(storyPages(home.story, null).length, home.story.length - 1, "no Journal yet, no Journal sheet");
  const [own] = storyPages([{ look: "note", title: "My own words", text: "", tab: "" }], note);
  assert.equal(own.title, "My own words");
  assert.equal(own.text, note.excerpt, "a blank is filled from the entry");
  assert.equal(own.link, "/journal/a-real-note");
});

test("two sheets never share an address, and none takes the page's own", () => {
  const ids = storyPages([{ tab: "Main", title: "a" }, { tab: "Design", title: "b" }, { tab: "design!", title: "c" }, { tab: "✎", title: "d" }]).map((page) => page.id);
  assert.deepEqual(ids, ["main-page", "design", "design-2", "page"]);
});

const HERE = [{ slug: "here", title: "Here It Is", thumbnail_public_id: null, cover_public_id: null }];

test("a sheet never points at a work nobody can open", () => {
  const sheet = (link: string) => storyPages([{ title: "One", link, link_label: "See how it was made" }]);
  const [open] = withOpenLinks(sheet("/works/here"), HERE);
  assert.equal(open.link, "/works/here");
  assert.equal(open.linkLabel, "See how it was made");
  const [gone] = withOpenLinks(sheet("/works/not-there"), HERE);
  assert.equal(gone.link, "/works", "a work that is not on the site leads to the list instead");
  assert.equal(gone.linkLabel, "See my work");
  for (const link of ["/works", "/about#people", "https://fs2-oct.vercel.app", ""]) {
    assert.equal(withOpenLinks(sheet(link), [])[0].link, link, "every other link is left alone");
  }
  const [chapter] = withOpenLinks(sheet("/works/here#block-2"), HERE);
  assert.equal(chapter.link, "/works/here#block-2");
});

test("Home checks its sheets against the list, unless the list could not be read", () => {
  assert.match(read("app/(site)/page.tsx"), /projectsRes\.ok \? withOpenLinks\(hangWalls\(sheets, projects\), projects\) : sheets/);
});

test("an unknown or missing look still draws, and a sheet can be words alone", () => {
  const [page] = storyPages([{ look: "hologram", title: "Still here" }]);
  assert.ok((STORY_LOOKS as readonly string[]).includes(page.look));
  const words = renderToStaticMarkup(h(HomeStory, { pages: [{ ...page, photos: [{ src: "pending:abc", alt: "" }] }] }));
  assert.match(words, /Still here/);
  assert.ok(!words.includes("<img"), "a photo still on somebody's phone has no address yet");
  assert.match(words, /class="story-signature/, "with no portrait the yellow is signed, not empty");
});

/* ── what Studio stores ───────────────────────────────────── */

test("pictures survive the trip through one line of text each", () => {
  const photos = [{ src: "hilman/a", alt: "Two people, one | of them waving" }, { src: "https://x.test/b.jpg", alt: "" }];
  const stored = formatStoryPhotos(photos);
  assert.equal(stored, "hilman/a | Two people, one   of them waving\nhttps://x.test/b.jpg");
  assert.equal(formatStoryPhotos(parseStoryPhotos(stored)), stored, "and back");
  assert.equal(parseStoryPhotos("hilman/a | typing ")[0].alt, "typing ", "the space before the next word is kept while it is typed");
  assert.deepEqual(parseStoryPhotos("\n | no address\n"), []);
  assert.deepEqual(parseStoryPhotos(null), []);
});

test("the pen goes under the words between asterisks, and never lets go of their comma", () => {
  assert.deepEqual(parseInk("between *design*, *code* and *video*."), [
    { text: "between ", ink: false },
    { text: "design", ink: true, tail: "," },
    { text: " ", ink: false },
    { text: "code", ink: true },
    { text: " and ", ink: false },
    { text: "video", ink: true, tail: "." },
  ]);
  assert.deepEqual(parseInk("nothing marked"), [{ text: "nothing marked", ink: false }]);
  assert.deepEqual(parseInk("a lone * star"), [{ text: "a lone * star", ink: false }]);
});

test("the Home form saves exactly what it shows", () => {
  const schema = PAGE_SCHEMAS.home;
  const shown = resolveProfileData("home", {});
  const form = Object.fromEntries(schema.fields.map((field) => [field.key, readField(shown, field)]));
  const saved = cleanPageData(schema, form, { field: "an old field, kept" }, Object.keys(home));
  assert.deepEqual(resolveProfileData("home", saved).story, home.story);
  assert.equal(saved.field, "an old field, kept", "what this form no longer shows is not thrown away");
});

test("the first screen's old sentences give way when they were only ever defaults", () => {
  const stored = { headline: "I design interfaces, build them, and edit videos.", intro: "Informatics student at ITS in Surabaya.", statement: "My days move between *design*, *code* and *video*." };
  const shown = resolveProfileData("home", stored);
  for (const key of Object.keys(stored)) assert.equal(shown[key], home[key], key);
});

test("a default that was stored by accident gives way; one that was chosen does not", () => {
  const old = "A curious mind.\nA little bit of everything.";
  assert.equal(resolveProfileData("home", { headline: old }).headline, home.headline, "saved by an earlier form, never typed");
  assert.equal(resolveProfileData("home", { headline: "Mine." }).headline, "Mine.");
  assert.equal(resolveProfileData("home", { headline: old, profile_version: PROFILE_VERSION }).headline, old, "picked again on purpose");
  assert.equal(resolveProfileData("home", { headline: "" }).headline, "", "and cleared stays cleared");
});

/* ── how it moves ─────────────────────────────────────────── */

test("the plain page comes first: nothing sticks or moves outside its conditions", () => {
  const plain = css.slice(0, css.indexOf("@media screen and (prefers-reduced-motion: no-preference)"));
  assert.ok(plain.length > 2000);
  assert.doesNotMatch(plain, /position:\s*sticky|animation|transition|view-timeline/);
  for (const [at] of css.matchAll(/@keyframes/g)) assert.ok(at);
  const moving = css.slice(css.indexOf("@supports"));
  assert.match(moving, /^@supports \(animation-timeline: view\(\)\) and \(timeline-scope: --story-open\) \{/);
  assert.doesNotMatch(css.slice(0, css.indexOf("@supports")), /animation(-\w+)?:/, "every animation needs a scroll timeline to run on");
});

test("sheets stack only where a whole sheet fits", () => {
  const stack = css.match(/@media ([^{]+)\{\s*\.story\[data-story="stacked"\] \.story-pages/)?.[1] ?? "";
  assert.match(stack, /min-height: 34rem/);
  const room = css.match(/--story-room: ([^;]+);/)?.[1] ?? "";
  assert.match(room, /^calc\(100svh - var\(--story-nav\) - var\(--story-tab\) - var\(--story-gap\)\)$/, "measured with the phone's toolbar showing");
  assert.doesNotMatch(room, /--story-edge/, "the margin at its sides grows with a wide window; taken off the height as well, the words no longer fit");
  assert.match(css, /\.story\[data-story="stacked"\] \.story-sheet \{\s*height: var\(--story-room\)/);
  assert.match(css, /\.story-room \{[^}]*height: var\(--story-room\)/, "the guard's ruler is exactly as tall as a sheet");
});

test("the layout never changes under someone who is reading", () => {
  const guard = read("components/story/story-guard.tsx").replace(/\/\*[\s\S]*?\*\//g, "");
  // It used to put the other layout on to see whether it fitted. On a laptop
  // that made the yellow page vanish halfway through growing.
  assert.equal(guard.match(/dataset\.story = /g)?.length, 1, "set in one place, once the answer is known");
  assert.match(guard, /if \(story\.dataset\.story === next\) return;\s*const stay = placeIn\(story\);\s*story\.dataset\.story = next;\s*stay\(\);/, "and whoever is halfway stays where they were");
  assert.match(out, /<span[^>]*class="story-room"/, "the ruler is in the page");
});

test("only what is cheap moves, and it is always an animation tied to the scrollbar", () => {
  const frames = [...css.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?\n {4}\})/g)];
  assert.ok(frames.length >= 6);
  for (const [, name, body] of frames) {
    assert.match(name, /^story-/);
    for (const [, property] of body.matchAll(/^\s+([\w-]+):/gm)) {
      assert.match(property, /^(opacity|visibility|translate|rotate|scale|stroke-dash(array|offset))$/, `${name} moves ${property}`);
    }
  }
  const animated = css.match(/animation: story-[\w-]+ linear both;/g) ?? [];
  const timed = css.match(/animation: story-[\w-]+ linear both;\s*animation-timeline: (--story-open|var\(--story-(?:line|next)\));/g) ?? [];
  assert.equal(timed.length, animated.length);
});

test("the page scrolls itself: nobody listens to the wheel, snaps, or runs a frame loop", () => {
  assert.doesNotMatch(css, /scroll-snap|overscroll|scroll-behavior/);
  for (const file of readdirSync(new URL("../components/story", import.meta.url)).filter((name) => name.endsWith(".tsx"))) {
    const src = read(`components/story/${file}`);
    assert.doesNotMatch(src, /"(scroll|wheel|touchmove)"|requestAnimationFrame|preventDefault|framer-motion|gsap/, file);
  }
});

/* ── the end of the page ──────────────────────────────────── */

test("going back with the keyboard to the first screen brings it back", () => {
  const guard = read("components/story/story-guard.tsx");
  assert.match(guard, /if \(own < 0\) \{\s*(?:\/\/[^\n]*\n\s*)*if \(window\.scrollY > 8\) window\.scrollTo\(\{ top: 0 \}\);\s*return;/, "the yellow lies over its links long before a sheet does");
});

test("nothing unseen lies over something that can be pressed", () => {
  // The sentence waits, invisible, on top of the greeting and its two buttons.
  const rules = [...css.matchAll(/\.story\[data-story="stacked"\] \.story-statement \{([^}]*)\}/g)].map((rule) => rule[1]);
  const over = rules.find((rule) => /position: absolute/.test(rule)) ?? "";
  assert.ok(over, "it lies over them");
  assert.match(css, /@keyframes story-arrive \{\s*from \{[^}]*visibility: hidden/, "hidden, so neither a tap nor a Tab finds its links before it is there");
  for (const gone of ["story-put-away", "story-step-out"]) assert.match(css, new RegExp(`@keyframes ${gone} \\{[\\s\\S]*?to \\{[^}]*visibility: hidden`), `${gone}: and what has left takes no taps either`);
  assert.match(css, /\.story-strip \{[^}]*pointer-events: none/, "nor the empty places beside a tab");
});

test("the film's button stays where it is and says what it will do", () => {
  const film = read("components/story/story-film.tsx").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(film, /\{clip && state !== "failed" && \(\s*<button/, "a button that goes away takes the keyboard's place with it");
  for (const words of ["Pause", "Play it again", "Play it"]) assert.ok(film.includes(`"${words}"`), words);
  assert.doesNotMatch(film, /\bloop\b|autoPlay/);
});

test("what the keyboard reaches is not left behind the header", () => {
  assert.match(read("components/site-nav.tsx"), /<header[^>]*data-site-header/);
  assert.match(read("app/globals.css"), /html:has\(\[data-site-header\]\) \{\s*scroll-padding-top: calc\(var\(--site-header\) \+ 1px \+ 0\.5rem\)/);
  assert.match(css, /\.story-target \{[^}]*scroll-margin-top: -0\.5rem/, "and a sheet still lands right under it");
});

test("the contents page is plain links, and says so when there is nothing to list", () => {
  const html = renderToStaticMarkup(
    h(HomeIndex, {
      heading: "What else is in here",
      groups: [
        { title: "Works", rows: [{ href: "/works/one", label: "One", detail: "2026" }], more: { href: "/works", label: "All works" } },
        { title: "Journal", rows: [], empty: "The first note is still being written." },
      ],
    })
  );
  assert.match(html, /<a class="story-row group" href="\/works\/one"><span[^>]*>One<\/span><span aria-hidden="true" class="story-dots"><\/span><span[^>]*>2026<\/span><\/a>/);
  assert.match(html, /The first note is still being written\./);
});

test("the clock is Surabaya's, whoever is looking", () => {
  assert.equal(localTimeLine(new Date("2026-12-24T07:05:00Z")), "It’s 14:05 in Surabaya right now.");
  assert.match(localTimeLine(new Date("2026-12-24T17:30:00Z")), /^It’s 00:30 in Surabaya right now, so I’ll probably answer in the morning\.$/);
});

/* ── said once ────────────────────────────────────────────── */

test("a project's page does not repeat a sentence it has just said", () => {
  const subtitle = "3rd Place and Most Enterprise-Ready Solution, CyberHack 2026 Sima Arôme Manufacturing Innovation Challenge";
  assert.equal(
    sayOnce("3rd Place and Most Enterprise-Ready Solution at CyberHack 2026. A control tower that follows every factory batch from intake to dispatch.", subtitle),
    "A control tower that follows every factory batch from intake to dispatch."
  );
  assert.equal(sayOnce("CyberHack 2026 with Sima Arome, team project. 3rd Place and Most Enterprise-Ready Solution", subtitle), "CyberHack 2026 with Sima Arome, team project.");
  assert.equal(sayOnce("A Laravel app for shared kos bills.", "Final project, built with Wildan Kevin"), "A Laravel app for shared kos bills.");
  assert.equal(sayOnce("Personal project", "My personal project"), "Personal project", "two words are a label, not a repeat");
  assert.equal(sayOnce(null, subtitle), "");
});

test("a pinned work really comes to the front", () => {
  const list = [{ id: "a", featured: false, sort_order: 0 }, { id: "b", featured: true, sort_order: 3 }, { id: "c", featured: true, sort_order: 1 }, { id: "d", featured: false, sort_order: 2 }];
  assert.deepEqual(list.sort(curatedOrder).map((work) => work.id), ["c", "b", "a", "d"]);
  assert.match(read("lib/data.ts"), /isPublicProject\)\.sort\(curatedOrder\)/, "in every list, previous and next included");
});

test("a reader count is shown once it says something", () => {
  assert.equal(publicReaders(3), null);
  assert.equal(publicReaders(20), null, "twenty reads as nobody");
  assert.equal(publicReaders(null), null);
  assert.equal(publicReaders(READERS_SHOWN_FROM), `${READERS_SHOWN_FROM} readers`);
});

test("the note on Home asks the entry's question, not only its first sentence", () => {
  // Cut after one sentence it said "I came to a lecture" on a whole page of
  // empty lines, and the question that makes somebody open it was gone.
  const excerpt = "I came to a guest lecture expecting another discussion about how powerful AI has become. Instead, I left thinking about something much closer to myself: if AI can code, what are we still supposed to learn?";
  const [page] = storyPages([{ tab: "Write", look: "note" }], { ...note, excerpt });
  assert.equal(page.text, excerpt);
  const [long] = storyPages([{ tab: "Write", look: "note" }], { ...note, excerpt: `${"word ".repeat(100)}end.` });
  assert.ok(long.text.length <= 281 && long.text.endsWith("word…"), "but never more than a page of it");
  assert.match(css, /\.story-page\[data-look="note"\] \.story-text \{[^}]*-webkit-line-clamp: \d/, "a short window shows fewer lines of it");
});

test("the words of a covered sheet go quiet before the next one cuts through them", () => {
  // Caught halfway, a heading was sliced by the sheet that came over it. Five
  // of ten visitors took that for a mistake.
  assert.match(css, /\.story-page:not\(:last-child\) \.story-copy \{\s*animation: story-quiet linear both;\s*animation-timeline: var\(--story-next\);/);
  // Not while they can still be read: a recruiter took words that paled with
  // the next sheet far below them for a page that had not loaded. It begins
  // where the edge is about to reach them, which on a laptop is earlier.
  const from = [...css.matchAll(/story-quiet[\s\S]{0,120}?animation-range: entry (\d+)%|:not\(:last-child\) \.story-copy \{\s*animation-range: entry (\d+)%/g)].map((match) => Number(match[1] ?? match[2]));
  assert.deepEqual(from, [48, 28]);
  assert.match(css, /@keyframes story-quiet \{\s*to \{\s*opacity: 0\.\d+;/, "only quieter, so the keyboard still finds them");
  const two = renderToStaticMarkup(h(HomeStory, { headline: "I make things.", pages: storyPages([{ tab: "One", title: "One" }, { tab: "Two", title: "Two" }], null) }));
  assert.equal(two.match(/--story-next:--story-1/g)?.length, 1, "each sheet knows the one that covers it, and the last one has none");
});

test("a photo card beside his portrait can be seen when the keyboard is on it", () => {
  // The first one lies half behind him, and its ring was black on black.
  assert.match(css, /\.story-spot:has\(:focus-visible\) \{\s*z-index: \d/);
  assert.match(css, /\.story-pinned:focus-visible \{\s*outline: 3px solid var\(--hl\);[^}]*box-shadow: 0 0 0 9px #0c0b0a;/, "yellow between two dark lines shows on the black and on the yellow");
});

test("the last sheet is set like the Journal it leads to: the title by hand, the words to be read", () => {
  assert.match(css, /\[data-look="note"\] \.story-copy h2 \{\s*font-family: var\(--font-hand\)/);
  assert.match(css, /\[data-look="note"\] \.story-text \{[^}]*font-family: var\(--font-display\)/);
});

test("all three stamps are down before their sheet stands", () => {
  // Somebody who stopped there read "three stamps" and saw one.
  const range = css.match(/\.story-stamp \{[^}]*animation-range: entry calc\((\d+)% \+ var\(--s\) \* (\d+)%\) entry calc\((\d+)% \+ var\(--s\) \* (\d+)%\)/);
  assert.ok(range, "measured while the sheet comes in");
  assert.ok(Number(range[3]) + 2 * Number(range[4]) <= 105, "the third one with the sheet's last bit of way");
});

/* ── one of his works on Home, from Studio ────────────────── */

const BLANK = { tab: "", look: "wall", title: "", text: "", result: "", pictures: "", link: "", link_label: "" };
const PASSPORT = {
  url: "/works/passport", title: "Passport", line: "A stamp card that moved into everybody’s phone", summary: "We had a pile of cards we couldn’t use.",
  stream: "digital-lab" as const, card: "/works/passport/card.webp", cover: "/works/passport/cover.webp", award: "",
};

test("choosing a work fills a new sheet with what the site already knows about it", () => {
  assert.deepEqual(sheetFromWork(BLANK, PASSPORT), {
    tab: "Build", look: "screen", title: "A stamp card that moved into everybody’s phone.", text: "We had a pile of cards we couldn’t use.", result: "",
    pictures: "/works/passport/cover.webp | Passport: A stamp card that moved into everybody’s phone", link: "/works/passport", link_label: "See Passport",
  });
  const film = sheetFromWork(BLANK, { ...PASSPORT, stream: "visual-stories", award: "1st place" });
  assert.deepEqual([film.tab, film.look, film.result], ["Film", "film", "1st place"]);
  const bare = sheetFromWork(BLANK, { ...PASSPORT, line: "", cover: null, summary: "" });
  assert.deepEqual([bare.title, bare.pictures], ["Passport", "/works/passport/card.webp | Passport"], "its name and its card when there is nothing more");
  assert.equal(sheetFromWork(BLANK, { ...PASSPORT, cover: null, card: null }).pictures, "");
});

test("on a sheet that shows something else the new work takes its place, but a word he put on the tab stays", () => {
  const sheet = { ...BLANK, tab: "Build", look: "fan", title: "A farewell you could play.", text: "Old words", pictures: "/a.webp\n/b.webp", link: "/works/see-you-soon", link_label: "See how it plays" };
  const next = sheetFromWork(sheet, { ...PASSPORT, stream: "visual-design" });
  assert.deepEqual([next.tab, next.look, next.text, next.link], ["Design", "screen", "We had a pile of cards we couldn’t use.", "/works/passport"]);
  assert.equal(sheetFromWork({ ...sheet, tab: "Proud of" }, PASSPORT).tab, "Proud of");
});

test("and on his wall it hangs beside the others, once", () => {
  const wall = { ...BLANK, tab: "Design", title: "Designs", text: "Mine", pictures: "/works/kidnesia/tags.webp | Tags", link: "/works?stream=design", link_label: "All" };
  const more = sheetFromWork(wall, PASSPORT);
  assert.deepEqual({ ...more, pictures: "" }, { ...wall, pictures: "" }, "nothing else on it changes");
  assert.deepEqual(parseStoryPhotos(more.pictures).map((photo) => photo.src), ["/works/kidnesia/tags.webp", "/works/passport/card.webp"]);
  assert.deepEqual(sheetFromWork(more, PASSPORT), more);
});
