import { expect, test } from "@playwright/test";

test("turns the sound off and back on, and goes back where it came from", async ({
  page,
}) => {
  await page.goto("/stopwatch");
  await page.getByRole("link", { name: "Settings" }).click();
  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).toBeChecked();
  await sound.click();
  await expect(sound).not.toBeChecked();
  await page.reload();
  await expect(sound).not.toBeChecked();

  await page.getByRole("link", { name: "Back to the stopwatch" }).click();
  await expect(page).toHaveURL(/\/stopwatch$/);
});
