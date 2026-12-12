import { expect, it } from "vitest";
import { parseHistory, withEntry, type HistoryEntry } from "./history";

const entry = (id: number): HistoryEntry => ({
  title: `Video ${id}`,
  platform: "tiktok",
  url: `https://www.tiktok.com/@name/video/${id}`,
  savedAt: id,
});

it("keeps the newest ten", () => {
  const entries = Array.from({ length: 12 }, (_, id) => entry(id)).reduce(withEntry, [] as HistoryEntry[]);
  expect(entries).toHaveLength(10);
  expect(entries[0].title).toBe("Video 11");
});

it("moves a repeated video to the top", () => {
  const entries = withEntry([entry(2), entry(1)], { ...entry(1), savedAt: 9 });
  expect(entries.map((item) => item.savedAt)).toEqual([9, 2]);
});

it.each([null, "", "not json", "{}", '[{"title":1}]', '[{"title":"a","url":"b","savedAt":1,"platform":"toString"}]'])(
  "survives broken storage: %s",
  (text) => {
    expect(parseHistory(text)).toEqual([]);
  },
);
