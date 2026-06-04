import { describe, expect, it } from "vitest";

import { convertEpub, isConversionCancelled } from "@/lib/convert/epub";
import { buildEpubZip, encodeText } from "@/lib/epub/repack";
import { MINIMAL_FIXTURE_CHAPTER_XHTML } from "../helpers/minimal-epub";

const CONTAINER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

const OPF_IMAGE_ONLY_SPINE = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">image-only</dc:identifier>
  </metadata>
  <manifest>
    <item id="cover" href="cover.png" media-type="image/png"/>
  </manifest>
  <spine>
    <itemref idref="cover"/>
  </spine>
</package>`;

const OPF_MISSING_CHAPTER_FILE = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">missing-file</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`;

async function buildEpubFromOpf(opfXml: string): Promise<Uint8Array> {
  return buildEpubZip(
    new Map([
      ["META-INF/container.xml", encodeText(CONTAINER_XML)],
      ["OEBPS/content.opf", encodeText(opfXml)],
    ]),
  );
}

describe("isConversionCancelled", () => {
  it("matches by error name when instanceof fails across bundles", () => {
    const err = new Error("Conversion cancelled");
    err.name = "ConversionCancelledError";
    expect(isConversionCancelled(err)).toBe(true);
    expect(isConversionCancelled(new Error("other"))).toBe(false);
  });
});

describe("convertEpub errors", () => {
  it("rejects EPUBs with no annotatable spine chapters", async () => {
    const epub = await buildEpubFromOpf(OPF_IMAGE_ONLY_SPINE);

    await expect(convertEpub(epub, "images.epub")).rejects.toThrow(
      "EPUB spine has no annotatable chapters",
    );
  });

  it("rejects EPUBs when a spine chapter file is missing from the archive", async () => {
    const epub = await buildEpubFromOpf(OPF_MISSING_CHAPTER_FILE);

    await expect(convertEpub(epub, "missing.epub")).rejects.toThrow(
      "Spine chapter missing from archive: OEBPS/chapter.xhtml",
    );
  });

  it("rejects EPUBs when spine idref is missing from manifest", async () => {
    const brokenOpf = OPF_MISSING_CHAPTER_FILE.replace(
      'idref="chapter"',
      'idref="ghost"',
    );
    const broken = await buildEpubZip(
      new Map([
        ["META-INF/container.xml", encodeText(CONTAINER_XML)],
        ["OEBPS/content.opf", encodeText(brokenOpf)],
        ["OEBPS/chapter.xhtml", encodeText(MINIMAL_FIXTURE_CHAPTER_XHTML)],
      ]),
    );

    await expect(convertEpub(broken, "broken.epub")).rejects.toThrow(
      "Spine references missing manifest item: ghost",
    );
  });
});
