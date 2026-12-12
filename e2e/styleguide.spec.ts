import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/styleguide");
});

test("quality can be changed with the arrow keys", async ({ page }) => {
  const group = page.getByRole("group", { name: "Quality" }).first();
  await group.getByRole("radio", { name: /Best quality/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: /Plays anywhere/ })).toBeChecked();
});

test("progress reports a number only when the size is known", async ({ page }) => {
  await expect(page.getByRole("progressbar", { name: "Downloading" }).first()).toHaveAttribute("aria-valuenow", "42");
  await expect(page.getByRole("progressbar", { name: "Size unknown" }).first()).not.toHaveAttribute("aria-valuenow");
});

test("an error is tied to the link field", async ({ page }) => {
  const field = page.locator('input[aria-invalid="true"]').first();
  await expect(field).toHaveAccessibleDescription("This link is not from Instagram, TikTok or Facebook.");
});

for (const width of [360, 768, 1440]) {
  test(`fits a ${width}px wide screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const field = await page.getByLabel("Link from Instagram, TikTok or Facebook").first().boundingBox();
    expect(field?.height).toBe(64);
  });
}

test("a thumbnail that cannot load says so", async ({ page }) => {
  // "No picture" and "Broken link", once on ink and once on paper.
  await expect(page.getByText("No preview")).toHaveCount(4);
});
