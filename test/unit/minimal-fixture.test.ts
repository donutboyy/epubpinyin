import { readFile } from "node:fs/promises";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";

import { assertEpubMimetypeFirst } from "@/lib/epub/repack";

const fixturePath = join(process.cwd(), "test/fixtures/minimal.epub");

describe("minimal.epub fixture", () => {
  it("has dual EPUB 3 nav and EPUB 2 NCX navigation", async () => {
    const source = await readFile(fixturePath);
    const zip = await JSZip.loadAsync(source);

    const opf = await zip.file("OEBPS/content.opf")?.async("string");
    const nav = await zip.file("OEBPS/nav.xhtml")?.async("string");
    const ncx = await zip.file("OEBPS/toc.ncx")?.async("string");

    expect(opf).toContain('properties="nav"');
    expect(opf).toContain('href="nav.xhtml"');
    expect(opf).toContain('href="toc.ncx"');
    expect(opf).toContain('<spine toc="ncx">');
    expect(opf).not.toContain('idref="nav"');
    expect(nav).toContain('epub:type="toc"');
    expect(ncx).toContain('<content src="chapter.xhtml"/>');
  });

  it("packages mimetype first and uncompressed", async () => {
    const source = await readFile(fixturePath);
    expect(() => assertEpubMimetypeFirst(source)).not.toThrow();
  });
});
