import { describe, expect, it } from "vitest";

import { annotateChapterHtml } from "@/lib/annotate/chapter";
import { buildAnnotatedSegmentHtml } from "@/lib/annotate/segment-html";
import { SKIP_ANNOTATION_TAGS } from "@/lib/annotate/skip-tags";
import { MINIMAL_CHAPTER_XHTML } from "../helpers/minimal-epub";

// @vitest-environment happy-dom

const CHAPTER_PREFIX = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body>`;
const CHAPTER_SUFFIX = `</body>
</html>`;

function chapterWithBody(innerHtml: string): string {
  return `${CHAPTER_PREFIX}${innerHtml}${CHAPTER_SUFFIX}`;
}

function assertParsableXhtml(html: string): void {
  const document = new DOMParser().parseFromString(
    html,
    "application/xhtml+xml",
  );
  expect(document.querySelector("parsererror")).toBeNull();
}

function countRuby(html: string): number {
  return html.match(/<ruby/g)?.length ?? 0;
}

describe("buildAnnotatedSegmentHtml", () => {
  it("builds minimal ruby markup without pinyin-pro wrapper spans", () => {
    const output = buildAnnotatedSegmentHtml("你好");

    expect(output).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
    expect(output).toMatch(/<ruby>好<rt>hǎo<\/rt><\/ruby>/);
    expect(output).not.toContain("py-result-item");
    expect(output).not.toContain("py-chinese-item");
  });

  it("applies surname reading for 张 at head of 张国荣", () => {
    const output = buildAnnotatedSegmentHtml("张国荣");

    expect(output).toMatch(/<ruby>张<rt>zhāng<\/rt><\/ruby>/);
    expect(output).not.toMatch(/<rt>zhàng<\/rt>/);
  });

  it("applies tone sandhi for 一 in 一会儿", () => {
    const output = buildAnnotatedSegmentHtml("一会儿");

    expect(output).toMatch(/<ruby>一<rt>yí<\/rt><\/ruby>/);
    expect(output).not.toMatch(/<rt>yī<\/rt>/);
  });
});

describe("annotateChapterHtml", () => {
  it("annotates plain Chinese with minimal ruby and rt", () => {
    const output = annotateChapterHtml(chapterWithBody("<p>你好</p>"));

    expect(output).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
    expect(output).not.toContain("py-result-item");
  });

  it("leaves existing ruby unchanged", () => {
    const output = annotateChapterHtml(
      chapterWithBody("<p><ruby>中<rt>zhōng</rt></ruby></p>"),
    );

    expect(output).toContain("<ruby>中<rt>zhōng</rt></ruby>");
    expect(countRuby(output)).toBe(1);
  });

  it("does not annotate script content", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    expect(output).toMatch(/<script>var x = "你好";<\/script>/);
  });

  it("does not annotate style content", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    expect(output).toContain("<style>.hidden { display: none; }</style>");
  });

  it.each([...SKIP_ANNOTATION_TAGS].filter((tag) => tag !== "ruby"))(
    "preserves Chinese inside <%s> without ruby",
    (tag) => {
      const inner = `汉字 inside ${tag}`;
      const output = annotateChapterHtml(
        chapterWithBody(`<${tag}>${inner}</${tag}>`),
      );

      expect(output).toContain(`<${tag}>${inner}</${tag}>`);
      expect(countRuby(output)).toBe(0);
    },
  );

  it("annotates prose but not an adjacent code block", () => {
    const output = annotateChapterHtml(
      chapterWithBody(
        "<p>正文在这里。</p><pre><code>const 中文 = true;</code></pre>",
      ),
    );

    expect(output).toMatch(/<ruby>正<rt>/);
    expect(output).toContain("<pre><code>const 中文 = true;</code></pre>");
    expect(output).not.toMatch(/<pre>[\s\S]*<ruby>/);
  });

  it("does not annotate Chinese in image alt attributes", () => {
    const output = annotateChapterHtml(
      chapterWithBody('<p><img src="x.png" alt="封面汉字"/></p>'),
    );

    expect(output).toContain('alt="封面汉字"');
    expect(countRuby(output)).toBe(0);
  });

  it("is idempotent on re-run (no nested or duplicate ruby)", () => {
    const input = chapterWithBody("<p>你好世界。</p>");
    const once = annotateChapterHtml(input);
    const twice = annotateChapterHtml(once);

    expect(twice).toBe(once);
    expect(countRuby(twice)).toBe(countRuby(once));
  });

  it("produces parseable XHTML after annotation", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    assertParsableXhtml(output);
  });

  it("preserves the XML prolog and DOCTYPE", () => {
    const output = annotateChapterHtml(MINIMAL_CHAPTER_XHTML);
    expect(output).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(output).toContain("<!DOCTYPE html>");
  });
});
