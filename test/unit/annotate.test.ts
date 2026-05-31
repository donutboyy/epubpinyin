import { describe, expect, it } from "vitest";

import { annotateChapterHtml } from "@/lib/annotate/chapter";
import { buildAnnotatedSegmentHtml } from "@/lib/annotate/segment-html";
import { MINIMAL_CHAPTER_XHTML } from "../helpers/minimal-epub";

// @vitest-environment happy-dom

describe("buildAnnotatedSegmentHtml", () => {
  it("builds minimal ruby markup without pinyin-pro wrapper spans", () => {
    const output = buildAnnotatedSegmentHtml("你好");

    expect(output).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
    expect(output).toMatch(/<ruby>好<rt>hǎo<\/rt><\/ruby>/);
    expect(output).not.toContain("py-result-item");
    expect(output).not.toContain("py-chinese-item");
  });
});

describe("annotateChapterHtml", () => {
  it("annotates plain Chinese with minimal ruby and rt", () => {
    const input = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body><p>你好</p></body>
</html>`;

    const output = annotateChapterHtml(input);

    expect(output).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
    expect(output).not.toContain("py-result-item");
  });

  it("leaves existing ruby unchanged", () => {
    const input = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body><p><ruby>中<rt>zhōng</rt></ruby></p></body>
</html>`;

    const output = annotateChapterHtml(input);

    expect(output).toContain("<ruby>中<rt>zhōng</rt></ruby>");
    expect(output.match(/<ruby/g)?.length).toBe(1);
  });

  it("does not annotate script content", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    expect(output).toMatch(/<script>var x = "你好";<\/script>/);
  });

  it("does not annotate style content", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    expect(output).toContain("<style>.hidden { display: none; }</style>");
  });

  it("preserves the XML prolog and DOCTYPE", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    expect(output).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(output).toContain("<!DOCTYPE html>");
  });
});
