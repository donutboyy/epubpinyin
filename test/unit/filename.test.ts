import { describe, expect, it } from "vitest";

import { buildOutputFilename } from "@/lib/filename";

describe("buildOutputFilename", () => {
  it("appends -pinyin before .epub extension", () => {
    expect(buildOutputFilename("novel.epub")).toBe("novel-pinyin.epub");
  });

  it("handles names without extension", () => {
    expect(buildOutputFilename("novel")).toBe("novel-pinyin.epub");
  });

  it("falls back for empty input", () => {
    expect(buildOutputFilename("")).toBe("book-pinyin.epub");
  });
});
