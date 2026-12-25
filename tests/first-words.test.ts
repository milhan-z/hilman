import assert from "node:assert/strict";
import test from "node:test";

import { firstWords } from "../lib/first-words";

test("a list says how something begins, and leaves the rest to the page", () => {
  assert.equal(firstWords("I came to a guest lecture expecting another discussion about how powerful AI has become. Instead, I left thinking about something else."), "I came to a guest lecture expecting another discussion about how powerful AI has become.");
  assert.equal(firstWords("My first portfolio was a PDF I sent everywhere. This is how it turned into a place that feels like me."), "My first portfolio was a PDF I sent everywhere.");
  assert.equal(firstWords("No. That was my answer for a whole year. Then I said yes."), "No. That was my answer for a whole year.", "a few words are not a beginning yet");
  assert.equal(firstWords("Version 2.0 of the site took a week longer than I thought it would. So did this."), "Version 2.0 of the site took a week longer than I thought it would.");
  assert.equal(firstWords("Without a full stop"), "Without a full stop");
  assert.equal(firstWords(""), "");
  assert.equal(firstWords(null), "");
  const long = firstWords(`${"word ".repeat(60)}end.`);
  assert.ok(long.length <= 131 && long.endsWith("word…"));
});
