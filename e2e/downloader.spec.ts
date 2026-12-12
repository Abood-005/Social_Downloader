import { expect, test, type Page } from "@playwright/test";

const link = (word: string) => `https://www.tiktok.com/@demo/video/${word}`;
const field = (page: Page) => page.getByLabel("Link from Instagram, TikTok or Facebook");

/** Sends a paste event without touching the clipboard of the computer. */
async function paste(page: Page, text: string) {
  await field(page).evaluate((input, value) => {
    const data = new DataTransfer();
    data.setData("text", value);
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}

const title = (page: Page, name: string) => page.getByRole("heading", { level: 2, name });

test.beforeEach(async ({ page }) => {
  await page.goto("/demo");
  // The demo buttons only react once the page is ready for input.
  await page.waitForLoadState("networkidle");
});

test("goes from a pasted link to a finished file", async ({ page }) => {
  await paste(page, link("harbour"));
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();

  await expect(title(page, "Morning at the harbour")).toBeVisible();
  await expect(page.getByText("By demo, TikTok, 1080 x 1920")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Best quality/ })).toBeChecked();

  await page.getByRole("button", { name: "Download" }).click();
  await expect(field(page)).toBeDisabled();
  const bar = page.getByRole("progressbar", { name: "Downloading" });
  await expect(bar).toHaveAttribute("aria-valuenow", /^[1-9]/);
  await expect(page.getByText("Joining video and audio")).toBeVisible();

  const save = page.getByRole("link", { name: "Save file" });
  await expect(save).toBeVisible();
  const saved = page.waitForEvent("download");
  await save.click();
  await saved;

  await page.getByRole("button", { name: "Download another" }).click();
  await expect(field(page)).toHaveValue("");
  await expect(field(page)).toBeFocused();
  await expect(page.getByRole("heading", { name: "Recent downloads" })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Get again: Morning at the harbour" }).click();
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible();
});

test("takes the link out of shared text", async ({ page }) => {
  await paste(page, `Look at this! ${link("harbour")} Shared from the app`);
  await expect(field(page)).toHaveValue(link("harbour"));
  await expect(title(page, "Morning at the harbour")).toBeVisible();
});

test("refuses other sites and clears the error while typing", async ({ page }) => {
  await field(page).fill("https://example.com/video");
  await page.getByRole("button", { name: "Get video" }).click();
  await expect(field(page)).toHaveAccessibleDescription(/not from Instagram, TikTok or Facebook/);
  await field(page).fill("hello");
  await expect(field(page)).toHaveAccessibleDescription("");
  await page.keyboard.press("Enter");
  await expect(field(page)).toHaveAccessibleDescription(/does not look like a video link/);
});

test("names the site while typing", async ({ page }) => {
  await field(page).fill("https://fb.watch/abc/");
  await expect(page.locator("form").getByText("Facebook", { exact: true })).toBeVisible();
});

test("lets you pick one of several videos", async ({ page }) => {
  await paste(page, "https://www.instagram.com/p/several/");
  await expect(title(page, "Leaving the harbour")).toBeVisible();
  await page.getByRole("radio", { name: "Video 1, Leaving the harbour" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(title(page, "Open water")).toBeVisible();
  await page.getByRole("button", { name: "Download" }).click();
  await expect(title(page, "Open water")).toBeVisible();
});

test("can cancel while checking", async ({ page }) => {
  await paste(page, link("harbour"));
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue(link("harbour"));
  await page.waitForTimeout(1200);
  await expect(title(page, "Morning at the harbour")).toHaveCount(0);
});

test("can cancel a download and start it again", async ({ page }) => {
  await paste(page, link("harbour"));
  await page.getByRole("radio", { name: /Plays anywhere/ }).check();
  await page.getByRole("button", { name: "Download" }).click();
  await expect(page.getByRole("progressbar", { name: "Downloading" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Download cancelled.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Plays anywhere/ })).toBeChecked();
  await page.waitForTimeout(800);
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await page.getByRole("button", { name: "Download" }).click();
  await expect(page.getByRole("progressbar", { name: "Downloading" })).toBeVisible();
});

for (const [word, message] of [
  ["private", "This video is private or needs a login."],
  ["deleted", "This video could not be found."],
  ["photos", "There is no video in this post."],
  ["busy", "The site is blocking requests for now."],
  ["no-tools", "yt-dlp or ffmpeg is not installed."],
  ["slow", "The site took too long to answer."],
  ["broken", "The download did not work."],
]) {
  test(`explains the problem: ${word}`, async ({ page }) => {
    await paste(page, link(word));
    await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(field(page)).not.toBeFocused();
    await expect(field(page)).toHaveValue(link(word));
  });
}

test("keeps the percentage when a download stops halfway", async ({ page }) => {
  await paste(page, link("stops"));
  await page.getByRole("button", { name: "Download" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The download did not work." })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Stopped" })).toHaveAttribute("aria-valuenow", "60");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("progressbar", { name: "Downloading" })).toBeVisible();
});

test("offers another quality when the file is too large", async ({ page }) => {
  await paste(page, link("too-large"));
  await page.getByRole("button", { name: "Download" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "over the 2 GB limit" })).toBeVisible();
  await page.getByRole("button", { name: "Change quality" }).click();
  await page.getByRole("radio", { name: /Audio only/ }).check();
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible();
});

test("goes back one step at a time", async ({ page }) => {
  const back = page.getByRole("button", { name: "Back" });
  await paste(page, link("harbour"));
  await page.getByRole("radio", { name: /Audio only/ }).check();
  await page.getByRole("button", { name: "Download" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
  await expect(back).toHaveCount(0);
  await expect(page.getByText("Your audio is ready.")).toBeVisible({ timeout: 10_000 });

  await back.click();
  await expect(page.getByRole("radio", { name: /Audio only/ })).toBeChecked();
  await back.click();
  await expect(title(page, "Morning at the harbour")).toHaveCount(0);
  await expect(field(page)).toHaveValue(link("harbour"));
  await expect(field(page)).toBeFocused();
});

test("shows no percentage when the size is unknown", async ({ page }) => {
  await paste(page, link("unknown-size"));
  await page.getByRole("button", { name: "Download" }).click();
  const bar = page.getByRole("progressbar", { name: "Downloading" });
  await expect(bar).toBeVisible();
  await expect(bar).not.toHaveAttribute("aria-valuenow");
});

test("works with the keyboard alone", async ({ page }) => {
  await field(page).focus();
  await page.keyboard.type(link("harbour"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Video", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Back" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /Plays anywhere/ })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Save file" })).toBeVisible({ timeout: 10_000 });
});

for (const width of [360, 768, 1440]) {
  test(`every stage fits a ${width}px wide screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await fits();
    await paste(page, link("long-title"));
    await expect(page.getByRole("button", { name: "Download" })).toBeVisible();
    await fits();
    await page.getByRole("button", { name: "Download" }).click();
    await expect(page.getByRole("progressbar", { name: "Downloading" })).toBeVisible();
    await fits();
    await expect(page.getByRole("link", { name: "Save file" })).toBeVisible({ timeout: 10_000 });
    await fits();
    await page.getByRole("button", { name: "Download another" }).click();
    await fits();
  });
}

test("keeps the history in this browser only", async ({ page, browser }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`));
  await paste(page, link("harbour"));
  await page.getByRole("button", { name: "Download" }).click();
  await page.getByRole("button", { name: "Download another" }).click({ timeout: 10_000 });
  await expect(page.getByText("Saved in this browser only.")).toBeVisible();
  expect(sent.filter((request) => request.includes("harbour"))).toEqual([]);

  // Someone else who opens the same page has an empty list.
  const other = await browser.newContext();
  const theirs = await other.newPage();
  await theirs.goto(page.url());
  await theirs.waitForLoadState("networkidle");
  await expect(theirs.getByRole("heading", { name: "Recent downloads" })).toHaveCount(0);
  await other.close();

  await page.getByRole("button", { name: "Clear history" }).click();
  await expect(page.getByRole("heading", { name: "Recent downloads" })).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(window.localStorage))).toEqual([]);
});
