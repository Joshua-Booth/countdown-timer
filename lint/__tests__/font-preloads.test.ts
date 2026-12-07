import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// index.html preloads the Latin file of each Lato weight, and the entrypoint
// waits for those weights before it draws. If either falls out of step with
// fonts.css, a weight loads late and its text moves when it arrives.
const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const preloaded = [
  ...read("index.html").matchAll(
    /href="\/src\/shared\/ui\/fonts\/([\w-]+\.woff2)"/g
  ),
].map(([, file]) => file);

const faces = read("src/shared/ui/fonts/fonts.css")
  .split("@font-face")
  .slice(1)
  .map((face) => ({
    weight: /font-weight: (\d+);/.exec(face)?.[1],
    file: /url\("\.\/([\w-]+\.woff2)"\)/.exec(face)?.[1],
  }))
  .filter(({ file }) => file?.includes("-latin."));

const awaited = [
  ...(
    /const latoWeights = \[([^\]]*)\]/.exec(
      read("src/app/entrypoint/browser.ts")
    )?.[1] ?? ""
  ).matchAll(/"(\d+)"/g),
].map(([, weight]) => weight);

it("finds the fonts", () => {
  expect(faces.length).toBeGreaterThan(0);
});

it("preloads the Latin file of every weight", () => {
  expect(new Set(preloaded)).toEqual(new Set(faces.map(({ file }) => file)));
});

it("waits for every weight before the first paint", () => {
  expect(new Set(awaited)).toEqual(new Set(faces.map(({ weight }) => weight)));
});
