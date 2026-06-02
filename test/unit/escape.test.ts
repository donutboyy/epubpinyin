import { describe, expect, it } from "vitest";

import { injectRubyCssLink, rubyCssLinkTag } from "@/lib/epub/ruby-css";
import { escapeHtml } from "@/lib/xml/escape";

describe("escapeHtml", () => {
  it("escapes characters used in HTML text and attributes", () => {
    expect(escapeHtml(`a&b"c<d>e`)).toBe("a&amp;b&quot;c&lt;d&gt;e");
  });

  it("is used for ruby stylesheet link hrefs", () => {
    const href = 'dir/style"bad&.css';
    expect(rubyCssLinkTag(href)).toBe(
      `<link rel="stylesheet" type="text/css" href="${escapeHtml(href)}"/>`,
    );

    const injected = injectRubyCssLink(
      "<html><head></head><body></body></html>",
      '../epubpinyin-ruby.css"',
    );
    expect(injected).toContain(
      `href="${escapeHtml('../epubpinyin-ruby.css"')}"`,
    );
  });
});
