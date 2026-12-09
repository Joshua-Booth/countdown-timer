import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

// The clock runs while the page loads, then stops, so only runFor moves it.
// Left running, a busy machine adds real time between steps, which changes
// the lap times and so which laps are marked fastest and slowest.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-07T09:40:00Z") });
  await page.goto("/stopwatch");
  await page.clock.pauseAt(new Date("2026-12-07T09:41:00Z"));
});

test("runs, laps, pauses and resets", async ({ page }) => {
  await expect(button(page, "Lap")).toBeDisabled();
  await button(page, "Start").click();
  await page.clock.runFor(12_340);
  await button(page, "Lap").click();
  await page.clock.runFor(5000);
  await page.keyboard.press("l");

  const laps = page.getByRole("list").getByRole("listitem");
  await expect(laps).toHaveCount(3);
  await expect(laps.nth(0)).toContainText("Lap 3");
  await expect(laps.nth(1)).toContainText("Fastest");
  await expect(laps.nth(2)).toContainText("Slowest");

  await button(page, "Pause").click();
  await expect(page.getByRole("status")).toHaveText("Paused");
  const time = await page.getByRole("timer").textContent();
  await page.clock.runFor(3000);
  await expect(page.getByRole("timer")).toHaveText(time ?? "");

  await page.keyboard.press("r");
  await expect(page.getByRole("timer")).toHaveText("00 : 00.00");
  await expect(laps).toHaveCount(0);
});

// A wide window keeps the room for laps beside the ring, so the ring holds
// still as they arrive, and says there are none yet.
test("a wide window keeps room for laps beside the ring", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const laps = page.getByRole("region", { name: "Laps" });
  await expect(laps).toContainText("No laps yet");
  const ring = await page.getByRole("timer").boundingBox();
  await button(page, "Start").click();
  await expect(laps.getByRole("listitem")).toHaveCount(1);
  expect(await page.getByRole("timer").boundingBox()).toEqual(ring);
});

test("a narrow window leaves laps out until there are some", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("region", { name: "Laps" })).toBeHidden();
  await button(page, "Start").click();
  await expect(page.getByRole("region", { name: "Laps" })).toBeVisible();
});

test("keeps its laps through a reload", async ({ page }) => {
  await button(page, "Start").click();
  await page.clock.runFor(4000);
  await button(page, "Lap").click();
  await page.reload();
  await expect(page.getByRole("list").getByRole("listitem")).toHaveCount(2);
  await expect(button(page, "Pause")).toBeVisible();
});
