import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = new URL("..", import.meta.url).pathname;
const files = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(join(root, path)).isDirectory() ? files(path) : path.endsWith(".tsx") ? [path] : [];
  });

/** What visitors get: not Studio, which is a tool and has its own rules. */
const PUBLIC = [...files("app"), ...files("components")].filter((path) => !/(^|\/)(admin|studio-offline)\//.test(path));

test("a visitor hears three voices: the serif, the sans and his hand", () => {
  // Small capitals in a typewriter's letter were a fourth. They stood above
  // his titles and on every tag, and said nothing the others could not.
  for (const path of PUBLIC) {
    const code = readFileSync(join(root, path), "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    if (path === "components/blocks/renderer.tsx") continue; // code is set as code
    if (path === "app/layout.tsx") continue; // where the letters are loaded
    assert.doesNotMatch(code, /["'` ]font-mono["'` ]/, path);
    assert.doesNotMatch(code, /["'` ]uppercase["'` ]/, `${path}: no small capitals either`);
  }
});

test("and the letter for code is only fetched by a page that has code on it", () => {
  assert.match(readFileSync(join(root, "app/layout.tsx"), "utf8"), /JetBrains_Mono\(\{[^}]*preload: false[^}]*\}\)/);
});
