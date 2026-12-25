import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import test from "node:test";

import { shareImage } from "../lib/share";
import { DEFAULT_SHARE_IMAGE, JOURNAL_SHARE_IMAGE } from "../lib/site";

/**
 * What somebody sees of this site before they have opened it: the picture
 * under a link in a chat, a mail or an application.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const file = (url: string) => new URL(`../public${url}`, import.meta.url);

/** Width and height out of a JPEG's own frame header. */
function jpegSize(path: URL): [number, number] {
  const bytes = readFileSync(path);
  assert.equal(bytes.readUInt16BE(0), 0xffd8, `${path} is a JPEG`);
  for (let at = 2; at < bytes.length; ) {
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  throw new Error(`${path} has no size`);
}

test("the picture under a link is a JPEG in the shape every chat shows, and light", () => {
  for (const image of [DEFAULT_SHARE_IMAGE, JOURNAL_SHARE_IMAGE]) {
    assert.deepEqual(jpegSize(file(image.url)), [1200, 630], image.url);
    assert.ok(statSync(file(image.url)).size < 300_000, "WhatsApp leaves a heavier one out");
    assert.ok(image.alt.length > 20);
  }
});

test("every work that ships with the site has its own, cut from its cover", () => {
  const works = readdirSync(new URL("../public/works", import.meta.url)).filter((slug) => existsSync(file(`/works/${slug}/card.webp`)));
  assert.ok(works.length >= 10);
  for (const slug of works) {
    const image = shareImage(`/works/${slug}/card.webp`, slug)!;
    assert.equal(image.url, `/works/${slug}/share.jpg`);
    assert.deepEqual(jpegSize(file(image.url)), [1200, 630], slug);
  }
});

test("one chosen in Studio is asked for in the same shape, and none is no picture", () => {
  assert.equal(shareImage("https://images.example/a.png", "A")?.url, "https://images.example/a.png");
  assert.equal(shareImage(null, "A"), null);
  assert.equal(shareImage("pending:abc", "A"), null);
  assert.match(read("lib/share.ts"), /f_jpg,q_auto,w_1200,h_630,c_fill/);
});

test("a work shows the cover it has in the gallery, and the Journal its own book", () => {
  assert.match(read("app/(site)/works/[slug]/page.tsx"), /shareImage\(project\.thumbnail_public_id \?\? project\.cover_public_id, project\.title\) \?\? DEFAULT_SHARE_IMAGE/);
  assert.match(read("app/(site)/journal/[slug]/page.tsx"), /shareImage\(post\.cover_public_id, post\.title\) \?\? JOURNAL_SHARE_IMAGE/);
  assert.match(read("app/(site)/journal/page.tsx"), /images: \[JOURNAL_SHARE_IMAGE\]/);
  assert.match(read("app/layout.tsx"), /images: \[DEFAULT_SHARE_IMAGE\]/);
  assert.ok(!existsSync(new URL("../app/opengraph-image.tsx", import.meta.url)), "and nothing draws the old one any more");
});
