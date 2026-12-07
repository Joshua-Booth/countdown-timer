import type { Locator, Page } from "@playwright/test";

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

// The browser's shift score leaves out whatever follows a press, so these
// compare where things sit before and after one. Reduced motion stops a
// pressed button's shrink from showing in the measurements.
const circle = (page: Page, name: string) =>
  button(page, name).locator("span").first();

// To a tenth of a pixel, as re-centring a wider button can land its circle
// a 64th of a pixel away.
const tenth = (value: number) => Math.round(value * 10) / 10;

const where = (...locators: Array<Locator>) =>
  Promise.all(
    locators.map(async (locator) => {
      const box = await locator.boundingBox();
      return (
        box && { x: tenth(box.x), y: tenth(box.y), width: tenth(box.width) }
      );
    })
  );

test("starting, pausing and resuming the timer moves nothing", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const heading = page.getByRole("heading", { name: "Timer" });
  const time = page.getByRole("timer");
  await page.goto("/");
  const [ready] = await where(heading);
  await startTimer(page, "30");

  const running = await where(
    heading,
    time,
    circle(page, "Restart"),
    circle(page, "Pause")
  );
  expect(running[0]).toEqual(ready);
  await button(page, "Pause").click();
  expect(
    await where(heading, time, circle(page, "Restart"), circle(page, "Resume"))
  ).toEqual(running);
  await button(page, "Resume").click();
  expect(
    await where(heading, time, circle(page, "Restart"), circle(page, "Pause"))
  ).toEqual(running);
});

test("starting, pausing and resuming the stopwatch moves nothing", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const heading = page.getByRole("heading", { name: "Stopwatch" });
  const time = page.getByRole("timer");
  await page.goto("/stopwatch");

  const ready = await where(
    heading,
    time,
    circle(page, "Lap"),
    circle(page, "Start")
  );
  await button(page, "Start").click();
  expect(
    await where(heading, time, circle(page, "Lap"), circle(page, "Pause"))
  ).toEqual(ready);
  await button(page, "Pause").click();
  expect(
    await where(heading, time, circle(page, "Reset"), circle(page, "Resume"))
  ).toEqual(ready);
  await button(page, "Resume").click();
  expect(
    await where(heading, time, circle(page, "Lap"), circle(page, "Pause"))
  ).toEqual(ready);
});

test("opening and closing settings moves nothing behind it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Short enough that the page scrolls, and scrolled a little, so locking the
  // scroll mustn't jump it. Only a little, as Playwright would scroll the gear
  // back into view to click it. Playwright's browsers draw scrollbars over
  // the page, so this can't see a scrollbar's width coming or going.
  const width = page.viewportSize()?.width ?? 375;
  await page.setViewportSize({ width, height: 480 });
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, 6));
  expect(await page.evaluate(() => window.scrollY)).toBe(6);

  const gear = button(page, "Settings");
  const dialog = page.getByRole("dialog", { name: "Settings" });
  const behind = () =>
    where(
      gear,
      page.getByRole("heading", { name: "Timer" }),
      circle(page, "Start")
    );
  const shut = await behind();
  await gear.click();
  await expect(dialog).toBeVisible();
  expect(await behind()).toEqual(shut);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await behind()).toEqual(shut);
});
