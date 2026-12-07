import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Each file that styles for a screen size writes its media queries out,
// because StyleX only reads a query inlined from another file once that file
// has compiled, and the dev server doesn't wait for it. These copies must stay
// the same, or one part of a screen would change layout at another width.
const src = new URL("../../src/", import.meta.url);
const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
  (path) => path.endsWith(".ts") && !path.includes("__tests__")
);

const queries = files.flatMap((path) => {
  const text = readFileSync(new URL(path, src), "utf8");
  return [...text.matchAll(/^const (\w+) = "(@media [^"]+)";$/gm)].map(
    ([, name = "", query = ""]) => ({ path, name, query })
  );
});

it("finds the media queries", () => {
  expect(queries.length).toBeGreaterThan(0);
});

it("writes each media query the same way in every file", () => {
  const byName = Map.groupBy(queries, ({ name }) => name);
  const differing = [...byName].filter(
    ([, uses]) => new Set(uses.map(({ query }) => query)).size > 1
  );
  expect(
    differing.map(([name, uses]) => ({
      name,
      uses: uses.map(({ path, query }) => `${path}: ${query}`),
    }))
  ).toEqual([]);
});
