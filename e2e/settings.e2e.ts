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
  await page.getByRole("button", { name: "Settings" }).click();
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
