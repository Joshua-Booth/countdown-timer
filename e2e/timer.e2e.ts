import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const countdown = (page: Page) => page.getByRole("timer");

const setTime = async (page: Page, minutes: string, seconds: string) => {
  await page.getByRole("textbox", { name: "Minutes" }).fill(minutes);
  await page.getByRole("textbox", { name: "Seconds" }).fill(seconds);
};

// The clock runs while the page loads, then stops, so only runFor moves it.
// Left running, a busy machine adds real time between steps, and the
// countdown can show seconds less than the test expects.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-07T09:40:00Z") });
  await page.goto("/");
  await page.clock.pauseAt(new Date("2026-12-07T09:41:00Z"));
});

test("counts down, pauses, resumes, ends and goes back to the set time", async ({
  page,
}) => {
  await setTime(page, "1", "30");
  await button(page, "Start").click();
  await expect(countdown(page)).toHaveText("01 : 30");

  await page.clock.runFor(30_500);
  await expect(countdown(page)).toHaveText("01 : 00");

  await button(page, "Pause").click();
  await expect(page.getByRole("status")).toHaveText("Paused");
  await page.clock.runFor(10_000);
  await expect(countdown(page)).toHaveText("01 : 00");

  await button(page, "Resume").click();
  await page.clock.runFor(60_000);
  await expect(page.getByRole("status")).toHaveText("Time's up");
  await expect(page).toHaveTitle(/^Time's up/);

  await button(page, "Stop").click();
  await expect(page.getByRole("textbox", { name: "Minutes" })).toHaveValue(
    "01"
  );
  await expect(page.getByRole("textbox", { name: "Seconds" })).toHaveValue(
    "30"
  );
});

test("restarts from the whole time", async ({ page }) => {
  await setTime(page, "0", "20");
  await button(page, "Start").click();
  await page.clock.runFor(8500);
  await expect(countdown(page)).toHaveText("00 : 12");
  await button(page, "Restart").click();
  await expect(countdown(page)).toHaveText("00 : 20");
});

test("Space starts and pauses once per press, even on a focused button", async ({
  page,
}) => {
  await setTime(page, "5", "0");
  await button(page, "Start").focus();
  await page.keyboard.press("Space");
  await expect(button(page, "Pause")).toBeVisible();
  await page.clock.runFor(1000);
  await expect(button(page, "Pause")).toBeVisible();

  // Pressed twice, a focused Pause would pause and then resume.
  await button(page, "Pause").focus();
  await page.keyboard.press("Space");
  await expect(button(page, "Resume")).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.getByRole("status")).toHaveText("Paused");
  await button(page, "Resume").click();

  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("Space");
  await expect(button(page, "Resume")).toBeVisible();
  await page.keyboard.press("r");
  await expect(countdown(page)).toHaveText("05 : 00");
});

test("Enter in a field starts the timer", async ({ page }) => {
  await setTime(page, "0", "45");
  await page.getByRole("textbox", { name: "Seconds" }).press("Enter");
  await expect(countdown(page)).toHaveText("00 : 45");
});

test("won't start with no time set", async ({ page }) => {
  await setTime(page, "0", "0");
  await expect(button(page, "Start")).toBeDisabled();
});

test("keeps running through a reload", async ({ page }) => {
  await setTime(page, "2", "0");
  await button(page, "Start").click();
  await page.clock.runFor(15_500);
  await page.reload();
  await expect(countdown(page)).toHaveText("01 : 45");
  // The clock stands still across the reload, so this shows it still counts.
  await page.clock.runFor(1000);
  await expect(countdown(page)).toHaveText("01 : 44");
});

test("Back cancels the countdown", async ({ page }) => {
  await button(page, "Start").click();
  await page.getByRole("button", { name: "Change the time" }).click();
  await expect(button(page, "Start")).toBeVisible();
  // A click leaves focus alone, so a phone doesn't raise its keyboard.
  await expect(
    page.getByRole("textbox", { name: "Minutes" })
  ).not.toBeFocused();
});

// A wide window has room to say what it does, so it's words under the ring
// rather than the phone's chevron in the header.
test("a wide window says Change the time under the ring", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await button(page, "Start").click();
  await expect(
    page.getByRole("main").getByRole("button", { name: "Change the time" })
  ).toHaveText("Change the time");
});

// Change the time goes as it's pressed, so without this a keyboard user would
// be left at the top of the page.
for (const key of ["Enter", " "]) {
  test(`${key === " " ? "Space" : key} on Change the time puts focus in Minutes`, async ({
    page,
  }) => {
    await button(page, "Start").click();
    await page.getByRole("button", { name: "Change the time" }).focus();
    await page.keyboard.press(key);
    const minutes = page.getByRole("textbox", { name: "Minutes" });
    await expect(minutes).toBeFocused();
    // The value is selected, as Tab leaves it, so typing replaces it.
    await page.keyboard.type("5");
    await expect(minutes).toHaveValue("5");
  });
}

// A held Enter presses the button once. Its repeats land on Minutes once
// focus moves there, and mustn't start the timer again.
test("a held Enter on Change the time stays on the set time", async ({
  page,
}) => {
  await button(page, "Start").click();
  await page.getByRole("button", { name: "Change the time" }).focus();
  await page.keyboard.down("Enter");
  const minutes = page.getByRole("textbox", { name: "Minutes" });
  await expect(minutes).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.clock.runFor(1000);
  await page.keyboard.up("Enter");
  await expect(countdown(page)).toBeHidden();
  await expect(minutes).toBeFocused();
});

test("a timer that ends on another tab shows a banner that stops it", async ({
  page,
}) => {
  await setTime(page, "0", "5");
  await button(page, "Start").click();
  await page.getByRole("link", { name: "Stopwatch", exact: true }).click();
  await page.clock.runFor(5000);
  const banner = page.getByRole("alert");
  await expect(banner).toContainText("Time's up");
  await banner.getByRole("button", { name: "Stop" }).click();
  await expect(banner).toBeHidden();
  await page.getByRole("link", { name: "Timer", exact: true }).click();
  await expect(button(page, "Start")).toBeVisible();
});

test("Space on Change the time goes back rather than pausing", async ({
  page,
}) => {
  await button(page, "Start").click();
  await page.getByRole("button", { name: "Change the time" }).focus();
  await page.keyboard.press(" ");
  await expect(button(page, "Start")).toBeVisible();
});
