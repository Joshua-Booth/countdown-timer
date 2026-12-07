import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Netlify builds with the Node and pnpm versions in netlify.toml, and
// everything else here runs on the ones mise.toml pins. They must match, or a
// deploy could build differently from the checks.
const root = new URL("../../", import.meta.url);
const read = (file: string) => readFileSync(new URL(file, root), "utf8");

const pinned = (text: string, key: string) =>
  new RegExp(`^\\s*${key}\\s*=\\s*"([^"]+)"`, "m").exec(text)?.[1];

it.each([
  ["node", "NODE_VERSION"],
  ["pnpm", "PNPM_VERSION"],
])("builds on Netlify with the %s version mise.toml pins", (tool, key) => {
  const mise = pinned(read("mise.toml"), tool);
  expect(mise).toBeDefined();
  expect(pinned(read("netlify.toml"), key)).toBe(mise);
});
