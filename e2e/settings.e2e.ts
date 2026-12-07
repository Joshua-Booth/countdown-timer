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
