import { describe, expect, it } from "vitest";

import { registerManifestItem } from "@/lib/epub/opf-write";

const SAMPLE_OPF = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">test</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`;

describe("registerManifestItem", () => {
  it("adds a stylesheet entry to the OPF manifest", () => {
    const updated = registerManifestItem(SAMPLE_OPF, {
      id: "epubpinyin-ruby",
      href: "epubpinyin-ruby.css",
      mediaType: "text/css",
    });

    expect(updated).toContain('id="epubpinyin-ruby"');
    expect(updated).toContain('href="epubpinyin-ruby.css"');
    expect(updated).toContain('media-type="text/css"');
    expect(updated).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
  });

  it("is idempotent when the item already exists", () => {
    const once = registerManifestItem(SAMPLE_OPF, {
      id: "epubpinyin-ruby",
      href: "epubpinyin-ruby.css",
      mediaType: "text/css",
    });
    const twice = registerManifestItem(once, {
      id: "epubpinyin-ruby",
      href: "epubpinyin-ruby.css",
      mediaType: "text/css",
    });

    expect(twice.match(/id="epubpinyin-ruby"/g)?.length).toBe(1);
  });
});
