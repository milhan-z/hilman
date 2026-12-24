import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { SyncMark } from "../components/admin/connectivity-pill";
import { MessageCard } from "../components/admin/message-card";
import { HomeHeader } from "../components/admin/mobile/home-header";
import { QuickAddGrid } from "../components/admin/mobile/quick-add-grid";
import { RecentList } from "../components/admin/recent-list";

/** Studio's first screen, and what stands around every other one. */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
const draw = (element: React.ReactElement) => renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router as never }, element));
const words = (html: string) => html.replace(/<span class="sr-only">[^<]*<\/span>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("all is well is not an announcement: Studio says where your work is when it is not on the site yet", () => {
  // SYNCED stood in capitals on every screen, and Home said it a second time.
  const calm = draw(React.createElement(SyncMark, { kind: "synced", label: "Synced", detail: "The site has everything you've saved.", waiting: 0, onOpen() {} }));
  assert.equal(words(calm), "");
  assert.match(calm, /aria-label="Synced\. /, "it can still be asked");
  const queued = draw(React.createElement(SyncMark, { kind: "queued", label: "Queued", detail: "2 changes waiting to send.", waiting: 2, onOpen() {} }));
  assert.equal(words(queued), "Queued 2");
  assert.doesNotMatch(words(draw(React.createElement(HomeHeader, { name: "Hilman" }))), /Everything is on the site/);
});

test("the four ways to start stand in one row, and lead where they always did", () => {
  const out = draw(React.createElement(QuickAddGrid));
  assert.match(out, /grid-cols-4/);
  assert.equal(out.match(/<svg/g)?.length, 4);
  assert.deepEqual([...out.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["/admin/projects/new", "/admin/journal/new", "/admin/media"]);
});

test("what you touched last is found by its picture, and only a draft is marked", () => {
  const row = { id: "1", kind: "project" as const, title: "KidNesia", status: "published", when: "9 h ago", image: "/works/kidnesia/cover.webp", corner: false };
  const out = draw(React.createElement(RecentList, { rows: [row, { ...row, id: "2", kind: "journal", title: "A weekend with the camera", status: "draft", image: null }] }));
  assert.equal(out.match(/data-thumb/g)?.length, 2);
  assert.match(words(out), /KidNesia Work · 9 h ago A weekend with the camera Draft · Note · 9 h ago/);
  assert.match(out, /href="\/admin\/projects\/1"[\s\S]*href="\/admin\/journal\/2"/);
});

test("a message is a message, with quiet things to do under it", () => {
  const message = { id: "m1", name: "Rani", email: "r@example.test", body: "Hello there", created_at: "2026-12-01T00:00:00Z", status: "new" as const };
  const out = draw(React.createElement("ul", null, React.createElement(MessageCard, { message })));
  assert.match(out, /href="mailto:r@example\.test/);
  assert.match(out, /\(new\)/);
  assert.doesNotMatch(out, /shadow-card|bg-surface/, "not a card in a list of cards");
  assert.doesNotMatch(out, /Delete/);
});

test("the way around stays while a long page moves", () => {
  // On a laptop the rail scrolled away with the page, and a bar floated 32px under the top.
  assert.match(read("app/admin/layout.tsx"), /<aside className="[^"]*lg:sticky lg:top-0 lg:h-\[100dvh\]/);
  assert.match(read("components/admin/live-editor.tsx"), /"lg:sticky lg:top-0 lg:z-20 lg:-mt-8 lg:px-0"/);
});

test("Studio speaks in sentences", () => {
  const files = ["app/admin", "components/admin"].flatMap((folder) =>
    (readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true }) as string[]).filter((name) => name.endsWith(".tsx")).map((name) => `${folder}/${name}`)
  );
  const loud = files.filter((file) => /["'` ]uppercase["'` ]/.test(read(file).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "")));
  assert.deepEqual(loud, []);
});
