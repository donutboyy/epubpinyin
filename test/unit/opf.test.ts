import { describe, expect, it } from "vitest";

import {
  getAnnotatableSpinePaths,
  isAnnotatableSpineItem,
  parseOpf,
} from "@/lib/epub/opf";

const OPF_WITH_NAV_IN_SPINE = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">nav-spine-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
    <item id="cover" href="cover.png" media-type="image/png"/>
  </manifest>
  <spine>
    <itemref idref="nav"/>
    <itemref idref="chapter"/>
    <itemref idref="cover"/>
  </spine>
</package>`;

describe("isAnnotatableSpineItem", () => {
  it("accepts spine XHTML body documents", () => {
    expect(
      isAnnotatableSpineItem({
        id: "chapter",
        href: "chapter.xhtml",
        mediaType: "application/xhtml+xml",
      }),
    ).toBe(true);
  });

  it("rejects nav documents and non-text assets", () => {
    expect(
      isAnnotatableSpineItem({
        id: "nav",
        href: "nav.xhtml",
        mediaType: "application/xhtml+xml",
        properties: "nav",
      }),
    ).toBe(false);

    expect(
      isAnnotatableSpineItem({
        id: "cover",
        href: "cover.png",
        mediaType: "image/png",
      }),
    ).toBe(false);
  });
});

describe("getAnnotatableSpinePaths", () => {
  it("returns only annotatable spine items in spine order", () => {
    const pkg = parseOpf("OEBPS/content.opf", OPF_WITH_NAV_IN_SPINE);

    expect(getAnnotatableSpinePaths(pkg)).toEqual(["OEBPS/chapter.xhtml"]);
  });

  it("deduplicates repeated spine entries for the same chapter path", () => {
    const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">duplicate-spine</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
    <item id="chapter-copy" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
    <itemref idref="chapter-copy"/>
  </spine>
</package>`;
    const pkg = parseOpf("OEBPS/content.opf", opf);

    expect(getAnnotatableSpinePaths(pkg)).toEqual(["OEBPS/chapter.xhtml"]);
  });

  it("throws when spine idref is missing from manifest", () => {
    const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">broken-spine</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="missing"/>
  </spine>
</package>`;
    const pkg = parseOpf("OEBPS/content.opf", opf);

    expect(() => getAnnotatableSpinePaths(pkg)).toThrow(
      "Spine references missing manifest item: missing",
    );
  });
});
