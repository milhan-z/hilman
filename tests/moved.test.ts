import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { movedTo } from "../lib/moved";
import { slugify } from "../lib/utils";

test("an address that was shared before it had a name still leads to the page", () => {
  assert.equal(movedTo("/journal/u"), "/journal/from-a-media-portfolio");
  assert.equal(movedTo("/journal/anything-else"), undefined);
  const to = movedTo("/journal/u")!;
  assert.equal(slugify(to.split("/").pop()!), to.split("/").pop(), "an address Studio would accept");
  assert.equal(movedTo(to), undefined, "and it does not go round in circles");
  const page = readFileSync(new URL("../app/(site)/journal/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /if \(!post\) \{\s*const moved = movedTo\(`\/journal\/\$\{params\.slug\}`\);\s*if \(moved\) permanentRedirect\(moved\);\s*notFound\(\);/, "only when there is no such entry any more, so the old address keeps working until the new one is there");
});
