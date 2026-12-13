import { expect, test, type Page } from "@playwright/test";

/** The real page, with the answers of the API written out here. No video site is contacted. */

const link = "https://www.tiktok.com/@name/video/1";
const item = {
  index: 1,
  title: "Morning at the harbour",
  author: "name",
  durationSeconds: 42,
  thumbnailUrl: null,
  width: 720,
  height: 1280,
};

const stream = (...events: object[]) => ({
  contentType: "text/event-stream",
  body: events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
});

async function check(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Link from Instagram, TikTok or Facebook").fill(link);
  await page.keyboard.press("Enter");
}

test("has no demo data on it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Demo data")).toHaveCount(0);
});

test("sends the choice to the API and offers the file", async ({ page }) => {
  await page.route("**/api/info", (route) => route.fulfill({ json: { platform: "tiktok", sourceUrl: link, items: [item] } }));
  await page.route("**/api/jobs", (route) => route.fulfill({ status: 202, json: { jobId: "job1" } }));
  await page.route("**/api/jobs/job1/events", (route) =>
    route.fulfill(stream({ type: "queued" }, { type: "done", fileName: "Morning.m4a", sizeBytes: 2048 })),
  );
  await check(page);
  await page.getByRole("radio", { name: /Audio only/ }).check();
  const started = page.waitForRequest("**/api/jobs");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await started).postDataJSON()).toEqual({ url: link, itemIndex: 1, quality: "audio" });
  await expect(page.getByText("Morning.m4a, 2.0 KB")).toBeVisible();
  await expect(page.getByRole("link", { name: "Save file" })).toHaveAttribute("href", "/api/jobs/job1/file");
});

test("shows the reason the API gives", async ({ page }) => {
  await page.route("**/api/info", (route) => route.fulfill({ status: 403, json: { error: { code: "LOGIN_REQUIRED" } } }));
  await check(page);
  await expect(page.getByRole("alert").filter({ hasText: "private or needs a login" })).toBeVisible();
});

test("says so when the app itself does not answer", async ({ page }) => {
  await page.route("**/api/info", (route) => route.abort());
  await check(page);
  await expect(page.getByRole("alert").filter({ hasText: "The download did not work." })).toBeVisible();
});

test("is signed, and the link keeps this page open", async ({ page }) => {
  await page.goto("/");
  const signature = page.getByRole("contentinfo").getByRole("link", { name: /SparkWebDigital/ });
  await expect(signature).toHaveAttribute("href", "https://www.sparkwebdigital.ca/");
  await expect(signature).toHaveAttribute("target", "_blank");
});

test("shows the yt-dlp version, or how to install it", async ({ page }) => {
  await page.goto("/");
  const version = page.getByRole("contentinfo").getByText(/^yt-dlp \d{4}\./);
  const install = page.getByRole("alert").filter({ hasText: "not installed" });
  await expect(version.or(install)).toBeVisible({ timeout: 20_000 });
});

test("has its own page for addresses that do not exist", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
  await page.getByRole("link", { name: "Back to the downloader" }).click();
  await expect(page.getByLabel("Link from Instagram, TikTok or Facebook")).toBeVisible();
});
