import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

interface LayoutShift extends PerformanceEntry {
  readonly value: number;
  readonly hadRecentInput: boolean;
}

// Collects the page's layout shifts from its first paint. The browser leaves
// out a shift that follows a click or key press, so each test reloads before
// it measures, and nothing it checks comes from input.
const recordShifts = (page: Page) =>
  page.addInitScript(() => {
    const shifts: Array<number> = [];
    Object.assign(globalThis, { layoutShifts: shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<LayoutShift>) {
        if (!entry.hadRecentInput) {
          shifts.push(entry.value);
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

// Waits for the browser to draw this many frames, each a chance to shift.
const frames = (page: Page, count: number) =>
  page.evaluate(
    (left) =>
      new Promise<void>((done) => {
        const step = () => (--left > 0 ? requestAnimationFrame(step) : done());
        requestAnimationFrame(step);
      }),
    count
  );

const totalShift = async (page: Page) => {
  await frames(page, 2);
  return page.evaluate(() =>
    (
      globalThis as unknown as { layoutShifts: Array<number> }
    ).layoutShifts.reduce((sum, value) => sum + value, 0)
  );
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const startTimer = async (page: Page, seconds: string) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Minutes" }).fill("0");
  await page.getByRole("textbox", { name: "Seconds" }).fill(seconds);
  await button(page, "Start").click();
};

test("the first paint uses Lato, so no text moves when it arrives", async ({
  page,
}) => {
  await page.route(/\.woff2$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await recordShifts(page);

  await page.goto("/stopwatch");
  await expect(button(page, "Start")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.fonts.check("700 1em Lato")))
    .toBe(true);
  expect(await totalShift(page)).toBe(0);
});

test("a running stopwatch and its laps hold still", async ({ page }) => {
  await page.goto("/stopwatch");
  await button(page, "Start").click();
  await button(page, "Lap").click();
  await button(page, "Lap").click();
  await recordShifts(page);

  await page.reload();
  await expect(page.getByRole("list").getByRole("listitem")).toHaveCount(3);
  // About a second of ticks, so every digit takes every value.
  await frames(page, 60);
  expect(await totalShift(page)).toBe(0);
});

test("Pause turns to Stop in place when time's up", async ({ page }) => {
  await startTimer(page, "2");
  await recordShifts(page);

  await page.reload();
  await expect(page.getByRole("status")).toHaveText("Time's up");
  expect(await totalShift(page)).toBe(0);
});

test("the time's up banner moves nothing on another page", async ({ page }) => {
  await startTimer(page, "2");
  await page.getByRole("link", { name: "Stopwatch", exact: true }).click();
  await recordShifts(page);

  await page.reload();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(await totalShift(page)).toBe(0);
});
