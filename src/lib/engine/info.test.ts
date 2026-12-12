import { describe, expect, it } from "vitest";
import { titleOf, toItems, type RawVideo } from "./info";

describe("titleOf", () => {
  it.each([
    [{ title: "Video by studio", description: "104 Fridays. Then he vanished.\n\nMore text" }, "104 Fridays. Then he vanished."],
    [{ title: "50 happy customers. #restaurant #g...", description: "50 happy customers. #restaurant #google" }, "50 happy customers."],
    [{ title: "Video by studio", description: "" }, "Video by studio"],
    [{ title: "Video by studio", description: "#one #two\nReal caption" }, "Real caption"],
    [{ title: "#one #two", description: null }, "#one"],
    [{ title: "1.3M views · 23K reactions | 5 exercises | Someone", description: "5 exercises" }, "5 exercises"],
    [{ title: "1.3M views · 23K reactions | 5 exercises | Someone", description: "" }, "5 exercises | Someone"],
    [{ title: "100 views of Paris | Travel", description: "Something else" }, "100 views of Paris | Travel"],
    [{ title: "A normal title", description: "Something else" }, "A normal title"],
    [{ title: null, description: null }, ""],
  ])("%j", (video, title) => {
    expect(titleOf(video)).toBe(title);
  });

  it("shortens very long captions at a word", () => {
    const title = titleOf({ title: "", description: "word ".repeat(100) });
    expect(title.length).toBeLessThanOrEqual(203);
    expect(title.endsWith("word...")).toBe(true);
  });
});

// Shaped like the real answers, with the addresses removed.
const instagram: RawVideo = {
  title: "Video by studio",
  description: "The caption",
  uploader: "Web design",
  channel: "studio",
  thumbnail: "https://example.com/a.jpg",
  formats: [
    { vcodec: "none" },
    {},
    { vcodec: "vp09.00.21.08", width: 360, height: 640 },
    { vcodec: "vp09.00.40.08", width: 1080, height: 1920 },
  ],
};

describe("toItems", () => {
  it("reads a single video", () => {
    expect(toItems(instagram, "instagram")).toEqual([
      {
        index: 1,
        title: "The caption",
        author: "studio",
        durationSeconds: null,
        thumbnailUrl: "https://example.com/a.jpg",
        width: 1080,
        height: 1920,
      },
    ]);
  });

  it("uses the account name on TikTok", () => {
    const [item] = toItems({ ...instagram, uploader: "studio", channel: "Studio Name" }, "tiktok");
    expect(item.author).toBe("studio");
  });

  it("skips photos but keeps the numbers of the post", () => {
    const raw = {
      title: "Post by studio",
      entries: [{ ...instagram, playlist_index: 1 }, { playlist_index: 2, formats: [] }, null, { ...instagram, playlist_index: 4 }],
    };
    expect(toItems(raw, "instagram").map((item) => item.index)).toEqual([1, 4]);
  });

  it("finds no video in a slideshow that only has sound", () => {
    expect(toItems({ title: "Slideshow", formats: [{ vcodec: "none" }] }, "tiktok")).toEqual([]);
  });
});
