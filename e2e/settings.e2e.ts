import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

test("turns the sound off and keeps it off after a reload", async ({
  page,
}) => {
  await page.goto("/stopwatch");
  const gear = page.getByRole("button", { name: "Settings" });
  await gear.click();
  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).toBeFocused();
  await expect(sound).toBeChecked();
  await sound.click();
  await expect(sound).not.toBeChecked();

  await page.reload();
  await expect(page.getByRole("dialog")).toBeHidden();
  await gear.click();
  await expect(sound).not.toBeChecked();
});

test("closes with Escape or Close and gives focus back to the gear", async ({
  page,
}) => {
  await page.goto("/");
  const gear = page.getByRole("button", { name: "Settings" });
  const dialog = page.getByRole("dialog", { name: "Settings" });

  await gear.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(gear).toBeFocused();

  await gear.click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  await expect(gear).toBeFocused();
});

test("holds the page's shortcuts while it's open", async ({ page }) => {
  await page.goto("/stopwatch");
  // Opened with a click, the kit moves focus again a frame later to hide
  // its ring, and a Space pressed in between is lost.
  await page.getByRole("button", { name: "Settings" }).focus();
  await page.keyboard.press("Enter");
  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).toBeFocused();

  // Space presses the switch, not the stopwatch's Start.
  await page.keyboard.press(" ");
  await expect(sound).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Start", exact: true })
  ).toBeVisible();
});

// Waits for the browser to draw this many frames.
const frames = (page: Page, count: number) =>
  page.evaluate(
    (left) =>
      new Promise<void>((done) => {
        const step = () => (--left > 0 ? requestAnimationFrame(step) : done());
        requestAnimationFrame(step);
      }),
    count
  );

// Held, Space sends more key presses. Pressed on the first, the dialog would
// open and pass the rest to the Sound switch, which would flip on keyup.
test("a held Space on the gear opens it once let go", async ({ page }) => {
  await page.goto("/stopwatch");
  await page.getByRole("button", { name: "Settings" }).focus();
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await page.keyboard.down(" ");
  await frames(page, 10);
  await page.keyboard.down(" ");
  await frames(page, 10);
  await expect(dialog).toBeHidden();

  await page.keyboard.up(" ");
  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).toBeFocused();
  await expect(sound).toBeChecked();
});

// A held Enter presses the gear on its first keydown, as a native button
// does. The dialog then moves focus to the switch, where the repeats would
// flip it over and over.
test("a held Enter on the gear opens it and leaves Sound alone", async ({
  page,
}) => {
  await page.goto("/stopwatch");
  await page.getByRole("button", { name: "Settings" }).focus();
  await page.keyboard.down("Enter");
  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).toBeFocused();
  // One repeat, as two would flip it back.
  await page.keyboard.down("Enter");
  await frames(page, 10);
  await page.keyboard.up("Enter");
  await expect(sound).toBeChecked();
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
});

// Close shuts the dialog on the first keydown and gives focus back to the
// gear, which the repeats would press to open it again.
test("a held Enter on Close shuts it for good", async ({ page }) => {
  await page.goto("/stopwatch");
  const gear = page.getByRole("button", { name: "Settings" });
  await gear.click();
  await page.getByRole("button", { name: "Close" }).focus();
  await page.keyboard.down("Enter");
  await expect(gear).toBeFocused();
  await page.keyboard.down("Enter");
  await frames(page, 10);
  await page.keyboard.up("Enter");
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeHidden();
  await expect(gear).toBeFocused();
});

// The browser presses a button on Space with a modifier held, as it does
// without one.
test("Ctrl+Space on the gear opens it", async ({ page }) => {
  await page.goto("/stopwatch");
  await page.getByRole("button", { name: "Settings" }).focus();
  await page.keyboard.down("Control");
  await page.keyboard.press(" ");
  await page.keyboard.up("Control");
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start", exact: true })
  ).toBeVisible();
});

test("an old /settings link opens the timer", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Timer" })).toBeVisible();
});

test("Space on the gear opens it rather than starting the stopwatch", async ({
  page,
}) => {
  await page.goto("/stopwatch");
  await page.getByRole("button", { name: "Settings" }).focus();
  await page.keyboard.press(" ");
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Start", exact: true })
  ).toBeVisible();
});

test("Back closes it and goes back a page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Stopwatch", exact: true }).click();
  const gear = page.getByRole("button", { name: "Settings" });
  await expect(gear).toHaveAttribute("aria-expanded", "false");
  await gear.click();
  await expect(gear).toHaveAttribute("aria-expanded", "true");

  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Timer" })).toBeVisible();
  await expect(gear).toHaveAttribute("aria-expanded", "false");
});
