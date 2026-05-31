import { buildEpubZip, encodeText } from "@/lib/epub/repack";

const CONTAINER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

const OPF_XML = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">minimal-test</dc:identifier>
    <dc:title>Minimal Test</dc:title>
    <dc:language>zh-CN</dc:language>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="chapter"/>
  </spine>
</package>`;

const NCX_XML = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="minimal-test"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>Minimal Test</text>
  </docTitle>
  <navMap>
    <navPoint id="navpoint-1" playOrder="1">
      <navLabel>
        <text>Chapter</text>
      </navLabel>
      <content src="chapter.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`;

const NAV_XHTML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>Table of Contents</title>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Contents</h1>
    <ol>
      <li><a href="chapter.xhtml">Chapter</a></li>
    </ol>
  </nav>
</body>
</html>`;

/** Reader-valid chapter used in the minimal fixture EPUB. */
export const MINIMAL_FIXTURE_CHAPTER_XHTML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>Chapter</title>
</head>
<body>
  <p>你好世界。</p>
  <p>Existing ruby: <ruby>中<rt>zhōng</rt></ruby>国</p>
</body>
</html>`;

/** Chapter fragment with script/style regions for annotation unit tests. */
export const MINIMAL_CHAPTER_XHTML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head>
  <title>Chapter</title>
</head>
<body>
  <p>你好世界。</p>
  <p>Existing ruby: <ruby>中<rt>zhōng</rt></ruby>国</p>
  <script>var x = "你好";</script>
  <style>.hidden { display: none; }</style>
</body>
</html>`;

/** Builds the minimal single-chapter test EPUB bytes. */
export async function buildMinimalEpub(): Promise<Uint8Array> {
  const entries = new Map<string, Uint8Array | string>([
    ["META-INF/container.xml", encodeText(CONTAINER_XML)],
    ["OEBPS/content.opf", encodeText(OPF_XML)],
    ["OEBPS/toc.ncx", encodeText(NCX_XML)],
    ["OEBPS/nav.xhtml", encodeText(NAV_XHTML)],
    ["OEBPS/chapter.xhtml", encodeText(MINIMAL_FIXTURE_CHAPTER_XHTML)],
  ]);

  return buildEpubZip(entries);
}
