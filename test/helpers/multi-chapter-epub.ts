import { buildEpubZip, encodeText } from "@/lib/epub/repack";

/** 1×1 PNG used as a non-spine asset for byte-identity checks. */
export const MULTI_FIXTURE_IMAGE_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06,
  0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44,
  0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d,
  0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42,
  0x60, 0x82,
]);

const CONTAINER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

const OPF_XML = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">multi-chapter-test</dc:identifier>
    <dc:title>Multi Chapter Test</dc:title>
    <dc:language>zh-CN</dc:language>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="cover" href="cover.png" media-type="image/png"/>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
    <item id="chapter2" href="text/chapter2.xhtml" media-type="application/xhtml+xml"/>
    <item id="chapter3" href="chapter3.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="chapter1"/>
    <itemref idref="chapter2"/>
    <itemref idref="chapter3"/>
  </spine>
</package>`;

const NCX_XML = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="multi-chapter-test"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>Multi Chapter Test</text>
  </docTitle>
  <navMap>
    <navPoint id="navpoint-1" playOrder="1">
      <navLabel><text>One</text></navLabel>
      <content src="chapter1.xhtml"/>
    </navPoint>
    <navPoint id="navpoint-2" playOrder="2">
      <navLabel><text>Two</text></navLabel>
      <content src="text/chapter2.xhtml"/>
    </navPoint>
    <navPoint id="navpoint-3" playOrder="3">
      <navLabel><text>Three</text></navLabel>
      <content src="chapter3.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`;

const NAV_XHTML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>Contents</title>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Contents</h1>
    <ol>
      <li><a href="chapter1.xhtml">One</a></li>
      <li><a href="text/chapter2.xhtml">Two</a></li>
      <li><a href="chapter3.xhtml">Three</a></li>
    </ol>
  </nav>
</body>
</html>`;

function chapterXhtml(title: string, body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>${title}</title>
</head>
<body>
${body}
</body>
</html>`;
}

export const MULTI_CHAPTER1_XHTML = chapterXhtml(
  "Chapter One",
  "  <p>第一章你好。</p>",
);
export const MULTI_CHAPTER2_XHTML = chapterXhtml(
  "Chapter Two",
  `  <p>第二章世界。</p>
  <p><img src="cover.png" alt="cover"/></p>`,
);
export const MULTI_CHAPTER3_XHTML = chapterXhtml(
  "Chapter Three",
  "  <p>第三章中国。</p>",
);

/** Builds a three-chapter test EPUB with nav and a non-spine image asset. */
export async function buildMultiChapterEpub(): Promise<Uint8Array> {
  const entries = new Map<string, Uint8Array | string>([
    ["META-INF/container.xml", encodeText(CONTAINER_XML)],
    ["OEBPS/content.opf", encodeText(OPF_XML)],
    ["OEBPS/toc.ncx", encodeText(NCX_XML)],
    ["OEBPS/nav.xhtml", encodeText(NAV_XHTML)],
    ["OEBPS/cover.png", MULTI_FIXTURE_IMAGE_BYTES],
    ["OEBPS/chapter1.xhtml", encodeText(MULTI_CHAPTER1_XHTML)],
    ["OEBPS/text/chapter2.xhtml", encodeText(MULTI_CHAPTER2_XHTML)],
    ["OEBPS/chapter3.xhtml", encodeText(MULTI_CHAPTER3_XHTML)],
  ]);

  return buildEpubZip(entries);
}
