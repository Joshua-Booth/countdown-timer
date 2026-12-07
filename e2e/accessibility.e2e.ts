import type { Page } from "@playwright/test";
import type { AxeResults } from "axe-core";

import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";

const axeScript = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

const themes = [
  { colorScheme: "light", contrast: "no-preference" },
  { colorScheme: "dark", contrast: "no-preference" },
  { colorScheme: "light", contrast: "more" },
  { colorScheme: "dark", contrast: "more" },
] as const;

interface Axe {
  readonly run: (
    context: Document,
    options: { readonly rules: Record<string, { readonly enabled: boolean }> }
  ) => Promise<AxeResults>;
}

// Every screen the app has, and what shows once each has loaded.
const screens = (page: Page) => [
  { path: "/", ready: page.getByRole("button", { name: "Start" }) },
  { path: "/stopwatch", ready: page.getByRole("button", { name: "Start" }) },
  {
    path: "/clock",
    ready: page.getByRole("heading", { name: "Page not found" }),
  },
];

const violationsOn = async (page: Page) => {
  await page.addScriptTag({ path: axeScript });
  return page.evaluate(async () => {
    const { axe } = globalThis as unknown as { axe: Axe };
    // Voice control users say the name they see, so it must hold the
    // visible text. axe keeps this rule off by default.
    const results = await axe.run(document, {
      rules: { "label-content-name-mismatch": { enabled: true } },
    });
    return results.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target.join(" ")),
    }));
  });
};

// Stories check each page on its own. This checks whole screens, where the
// tab bar, the header and the page meet.
test("every screen passes axe in all four themes", async ({ page }) => {
  for (const theme of themes) {
    await page.emulateMedia(theme);
    for (const { path, ready } of screens(page)) {
      await page.goto(path);
      await expect(ready).toBeVisible();
      expect(
        await violationsOn(page),
        `${path}, ${theme.colorScheme}, contrast ${theme.contrast}`
      ).toEqual([]);
    }
  }
});

// On a phone the tab bar is fixed along the bottom, under the sheet. axe
// doesn't know the dialog is drawn above everything, so it would take the bar
// to cover the sheet's text and leave its contrast unchecked. The bar is
// inert behind the dialog, and the screens above check it, so it's hidden.
test("the settings dialog passes axe in all four themes", async ({ page }) => {
  for (const theme of themes) {
    await page.emulateMedia(theme);
    await page.goto("/");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("switch", { name: "Sound" })).toBeFocused();
    await page
      .locator("nav")
      .evaluate((nav) => nav.style.setProperty("display", "none"));
    expect(
      await violationsOn(page),
      `${theme.colorScheme}, contrast ${theme.contrast}`
    ).toEqual([]);
  }
});

test("a running and a finished timer pass axe too", async ({ page }) => {
  // A minute leaves axe time to check the running timer on a busy machine,
  // and jumping the clock ends it without the wait.
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("textbox", { name: "Minutes" }).fill("1");
  await page.getByRole("textbox", { name: "Seconds" }).fill("0");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  expect(await violationsOn(page), "running").toEqual([]);
  await page.clock.fastForward("01:00");
  await expect(page.getByRole("status")).toHaveText("Time's up");
  expect(await violationsOn(page), "done").toEqual([]);
  await page.getByRole("link", { name: "Stopwatch", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(await violationsOn(page), "time-up banner").toEqual([]);
});
