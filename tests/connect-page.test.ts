import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { PAGE_SCHEMAS } from "../components/admin/page-schemas";
import { ConnectForm } from "../components/connect/connect-form";
import { WaysToReach } from "../components/connect/ways-to-reach";
import { waysToReach } from "../lib/ways-to-reach";

/**
 * Connect is where a recruiter ends up. Two kinds of people come here: those
 * who want an address they can use from their own mail, and those who would
 * rather write right away. Both have to find what they need on the first
 * screen, and nobody may lose what they wrote.
 */

const h = React.createElement;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const socials = [{ label: "LinkedIn", url: "https://www.linkedin.com/in/hilman-azhar" }, { label: "GitHub", url: "https://github.com/milhan-z/" }];

test("the direct ways are listed by name, his email first and his CV last", () => {
  assert.deepEqual(waysToReach({ email: " me@example.com ", socials, cv: "https://example.com/cv.pdf" }), [
    { label: "Email", words: "me@example.com", href: "mailto:me@example.com", copy: "me@example.com" },
    { label: "LinkedIn", words: "hilman-azhar", href: "https://www.linkedin.com/in/hilman-azhar" },
    { label: "GitHub", words: "milhan-z", href: "https://github.com/milhan-z/" },
    { label: "CV", words: "Open my CV", href: "https://example.com/cv.pdf" },
  ]);
});

test("what he has not filled in is not there: no empty rows, no invented address", () => {
  assert.deepEqual(waysToReach({ socials: [] }), []);
  for (const email of ["", "not an address", "a@b", undefined, 5]) assert.deepEqual(waysToReach({ email, socials: [] }), []);
  for (const cv of ["", "javascript:alert(1)", undefined]) assert.deepEqual(waysToReach({ cv, socials: [] }), []);
  assert.equal(waysToReach({ socials: [{ label: "Site", url: "https://hilaz.vercel.app/" }] })[0].words, "hilaz.vercel.app", "an address without a name on it is shown as itself");
});

test("the email can be copied, and says so to everybody", () => {
  const out = renderToStaticMarkup(h(WaysToReach, { ways: waysToReach({ email: "me@example.com", socials }) }));
  assert.match(out, /<a [^>]*href="mailto:me@example\.com"/);
  assert.match(out, /<button type="button"[^>]*>Copy<span class="sr-only"> my email address<\/span><\/button>/);
  assert.match(out, /role="status"/);
  assert.equal(out.match(/\(opens in a new tab\)/g)?.length, 2);
  assert.equal(renderToStaticMarkup(h(WaysToReach, { ways: [] })), "");
});

const form = renderToStaticMarkup(h(ConnectForm, { email: "me@example.com" }));

test("the card asks for three things, each with a label you can see", () => {
  const labels = [...form.matchAll(/<label for="([^"]+)"[^>]*>([^<]+)<\/label>/g)].map((match) => [match[1], match[2]]);
  assert.deepEqual(labels, [["body", "Your message"], ["name", "Your name"], ["email", "Your email"]]);
  for (const id of ["body", "name", "email"]) assert.match(form, new RegExp(`id="${id}"[^>]*required|required[^>]*id="${id}"`), id);
  assert.match(form, /type="email"[^>]*|autoComplete="email"/);
});

test("before you send, it says what happens next", () => {
  const words = form.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.match(words, /Send it over/);
  assert.match(words, /It lands on my desk, and I’ll answer to your email\./);
});

test("the trap for robots is still there, and nobody else ever meets it", () => {
  assert.match(form, /<div aria-hidden="true"[^>]*><label>[^<]*<input [^>]*tabindex="-1"[^>]*name="website"/i);
});

test("nothing that worked is lost: a failed note stays, and a sent one cannot go twice", () => {
  const source = read("components/connect/connect-form.tsx");
  assert.match(source, /if \(locked \|\| submitting\.current\) event\.preventDefault\(\)/);
  assert.match(source, /aria-disabled=\{locked\}/, "the button keeps the keyboard's place");
  assert.match(source, /role="alert"/);
  assert.match(source, /Your message is still here/);
  assert.match(source, /state\.status === "error"[\s\S]{0,700}mailto:/, "and there is another way when it fails");
  assert.match(source, /Write another one/);
});

test("the stamp is decoration, and is postmarked only once the card has gone", () => {
  assert.match(read("components/connect/connect-form.tsx"), /data-sent=\{sent \|\| undefined\}/);
  const css = read("components/connect/connect.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /\.postcard\[data-sent\] \.postmark \{[^}]*opacity: 0?\.\d+/);
  const still = css.slice(0, css.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.doesNotMatch(still, /transition|animation/, "with less motion it is simply there");
});

test("he can put his email there himself, in Studio", () => {
  const field = PAGE_SCHEMAS.connect.fields.find((item) => item.key === "email");
  assert.equal(field?.kind, "text");
  assert.match(field?.hint ?? "", /Everybody can read it/);
});

test("the page has one title, the ways and the card, in that order", () => {
  const page = read("app/(site)/connect/page.tsx");
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  const order = ["<h1", "<WaysToReach", "<ConnectForm"].map((mark) => page.indexOf(mark));
  assert.ok(order.every((at) => at > 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});
