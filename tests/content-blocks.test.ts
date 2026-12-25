import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { blocksOf, type BlockSource } from "../lib/content-blocks";

/**
 * The database hands out a thousand rows at most, says nothing about the ones
 * it kept, and every paragraph is a row. Read in one go, the endings of the
 * longest entries would be the first to go missing, without an error anywhere.
 */

interface Row { id: string; owner_id: string; type: string; position: number; data: Record<string, unknown> }

/** A database that behaves like the real one: ordered, filtered, and never more than `cap` rows. */
function database(rows: Row[], cap = 1000, failAt = Infinity) {
  const asked: { ids: string[]; from: number; to: number }[] = [];
  const source = {
    from: () => {
      let ids: string[] = [];
      let from = 0;
      let to = Infinity;
      let counted = false;
      const query = {
        select: (_: string, options?: { count?: string }) => ((counted = options?.count === "exact"), query),
        eq: () => query,
        in: (_: string, wanted: string[]) => ((ids = wanted), query),
        order: () => query,
        range: (a: number, b: number) => ((from = a), (to = b), query),
        then: (done: (answer: unknown) => unknown) => {
          asked.push({ ids, from, to });
          if (asked.length > failAt) return Promise.resolve({ data: null, error: { message: "gone" }, count: null }).then(done);
          const found = rows.filter((row) => ids.includes(row.owner_id)).sort((a, b) => a.owner_id.localeCompare(b.owner_id) || a.position - b.position);
          return Promise.resolve({ data: found.slice(from, Math.min(to + 1, from + cap)), error: null, count: counted ? found.length : null }).then(done);
        },
      };
      return query;
    },
  };
  return { source: source as unknown as BlockSource, asked };
}

const entries = (count: number, length: number): Row[] =>
  Array.from({ length: count }, (_, entry) => Array.from({ length }, (_, position) => ({ id: `${entry}-${position}`, owner_id: `entry-${String(entry).padStart(4, "0")}`, type: "paragraph", position, data: { text: `${entry}.${position}` } }))).flat();
const owners = (rows: Row[]) => [...new Set(rows.map((row) => row.owner_id))];

test("sixty long entries come back whole, to their last paragraph", async () => {
  const rows = entries(60, 120);
  const { source, asked } = database(rows);
  const { blocks, error } = await blocksOf(source, "journal", owners(rows));
  assert.equal(error, null);
  assert.equal(blocks.size, 60);
  for (const [, own] of blocks) {
    assert.equal(own.length, 120);
    assert.deepEqual(own.map((block) => block.position), Array.from({ length: 120 }, (_, position) => position));
  }
  assert.equal(asked.length, 8, "7,200 rows are eight questions");
});

test("a few short ones are one question, as before", async () => {
  const rows = entries(10, 25);
  const { source, asked } = database(rows);
  const { blocks } = await blocksOf(source, "project", owners(rows));
  assert.equal(blocks.size, 10);
  assert.equal(asked.length, 1);
  assert.deepEqual((await blocksOf(source, "project", [])).blocks.size, 0);
  assert.equal(asked.length, 1, "and none is no question at all");
});

test("a stricter database only takes more questions, and very many entries are asked for in parts", async () => {
  const strict = entries(12, 100);
  const small = database(strict, 200);
  assert.equal([...(await blocksOf(small.source, "journal", owners(strict))).blocks.values()].flat().length, 1200);
  const crowd = entries(250, 1);
  const { source, asked } = database(crowd);
  assert.equal((await blocksOf(source, "journal", owners(crowd))).blocks.size, 250);
  assert.ok(asked.every((question) => question.ids.length <= 100), "their ids travel in the address, which has an end");
});

test("half an answer is no answer", async () => {
  const rows = entries(30, 100);
  const { source } = database(rows, 1000, 1);
  const { blocks, error } = await blocksOf(source, "journal", owners(rows));
  assert.equal(error?.message, "gone");
  assert.equal(blocks.size, 0);
});

test("nobody reads the blocks of many entries any other way", () => {
  for (const path of ["lib/data.ts", "lib/studio-visibility.ts", "app/admin/actions.ts"]) {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    assert.match(source, /blocksOf\(/, path);
    assert.doesNotMatch(source, /from\("content_blocks"\)/, path);
  }
});
