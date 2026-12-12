import { expect, test } from "@playwright/test";

// These never reach the video sites. Every request is refused before that.
const own = { Origin: "http://127.0.0.1:3000" };
const link = "https://www.tiktok.com/@name/video/1";

test("says which programs it found", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(Object.keys(await response.json()).sort()).toEqual(["ffmpeg", "ytDlp"]);
});

for (const [name, data, code] of [
  ["no body", undefined, "INVALID_LINK"],
  ["a link that is not text", { url: 5 }, "INVALID_LINK"],
  ["text without a link", { url: "hello" }, "INVALID_LINK"],
  ["another site", { url: "https://example.com/video" }, "UNSUPPORTED_SITE"],
] as const) {
  test(`refuses ${name}`, async ({ request }) => {
    const response = await request.post("/api/info", { headers: own, data });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: { code } });
  });
}

for (const change of [{ quality: "--exec" }, { itemIndex: 0 }, { itemIndex: "1" }, { url: "https://example.com/a" }]) {
  test(`does not start a download with ${JSON.stringify(change)}`, async ({ request }) => {
    const response = await request.post("/api/jobs", {
      headers: own,
      data: { url: link, itemIndex: 1, quality: "best", ...change },
    });
    expect(response.status()).toBe(400);
  });
}

for (const origin of ["https://example.com", "http://127.0.0.1:4000", "http://localhost.example.com:3000", "null", ""]) {
  test(`refuses requests from other pages: ${origin || "unknown"}`, async ({ request }) => {
    const headers: Record<string, string> = origin ? { Origin: origin } : {};
    const data = { url: link, itemIndex: 1, quality: "best" };
    expect((await request.post("/api/info", { headers, data })).status()).toBe(403);
    expect((await request.post("/api/jobs", { headers, data })).status()).toBe(403);
    expect((await request.delete("/api/jobs/x", { headers })).status()).toBe(403);
  });
}

test("answers clearly about unknown downloads", async ({ request }) => {
  const file = await request.get("/api/jobs/unknown/file");
  expect(file.status()).toBe(404);
  expect(await file.json()).toEqual({ error: { code: "NOT_FOUND" } });

  const events = await request.get("/api/jobs/unknown/events");
  expect(events.headers()["content-type"]).toContain("text/event-stream");
  expect(await events.text()).toBe('data: {"type":"error","code":"NOT_FOUND"}\n\n');

  expect((await request.delete("/api/jobs/unknown", { headers: own })).status()).toBe(204);
});
