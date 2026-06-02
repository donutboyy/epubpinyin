import { describe, expect, it } from "vitest";

import { relativeZipPath } from "@/lib/epub/path";

describe("relativeZipPath", () => {
  it("returns a sibling filename for chapters in the same directory", () => {
    expect(
      relativeZipPath("OEBPS/chapter.xhtml", "OEBPS/epubpinyin-ruby.css"),
    ).toBe("epubpinyin-ruby.css");
  });

  it("walks up directories for nested chapter paths", () => {
    expect(
      relativeZipPath("OEBPS/text/chapter2.xhtml", "OEBPS/epubpinyin-ruby.css"),
    ).toBe("../epubpinyin-ruby.css");
  });
});
