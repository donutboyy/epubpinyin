import { readFile } from "node:fs/promises";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";

import { convertEpubSpike } from "@/lib/convert/spike";
import { assertEpubMimetypeFirst, decodeText } from "@/lib/epub/repack";
import {
  RUBY_CSS_FILENAME,
  RUBY_CSS_ID,
  rubyCssZipPath,
} from "@/lib/epub/ruby-css";
import { buildOutputFilename } from "@/lib/filename";

const fixturePath = join(process.cwd(), "test/fixtures/minimal.epub");

describe("convertEpubSpike", () => {
  it("buildOutputFilename follows product rule", () => {
    expect(buildOutputFilename("novel.epub")).toBe("novel-pinyin.epub");
  });

  it("fixture EPUB declares EPUB 3 navigation", async () => {
    const source = await readFile(fixturePath);
    const zip = await JSZip.loadAsync(source);
    const opf = await zip.file("OEBPS/content.opf")?.async("string");
    const nav = await zip.file("OEBPS/nav.xhtml")?.async("string");

    expect(opf).toContain('properties="nav"');
    expect(opf).toContain('href="nav.xhtml"');
    expect(opf).toContain('<spine toc="ncx">');
    expect(nav).toContain('epub:type="toc"');
  });

  it("converts fixture EPUB with injected ruby CSS", async () => {
    const source = await readFile(fixturePath);
    const { data, filename } = await convertEpubSpike(source, "minimal.epub");

    expect(filename).toBe("minimal-pinyin.epub");

    const zip = await JSZip.loadAsync(data);
    const css = await zip.file(rubyCssZipPath("OEBPS"))?.async("string");
    expect(css).toContain("ruby rt");
    expect(css).not.toContain(".epubpinyin-stack");

    const opf = await zip.file("OEBPS/content.opf")?.async("string");
    expect(opf).toContain(`id="${RUBY_CSS_ID}"`);
    expect(opf).toContain(`href="${RUBY_CSS_FILENAME}"`);

    const chapter = await zip.file("OEBPS/chapter.xhtml")?.async("string");
    expect(chapter).toContain(RUBY_CSS_FILENAME);
    expect(chapter).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
    expect(chapter).toMatch(/<ruby>中<rt>zhōng<\/rt><\/ruby>/);
    expect(chapter).not.toContain("py-result-item");
    expect(chapter).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(chapter).toContain("<!DOCTYPE html>");
  });

  it("repacked EPUB has valid mimetype first and uncompressed", async () => {
    const source = await readFile(fixturePath);
    const { data } = await convertEpubSpike(source, "minimal.epub");

    expect(() => assertEpubMimetypeFirst(data)).not.toThrow();
  });

  it("preserves structural EPUB metadata after conversion", async () => {
    const source = await readFile(fixturePath);
    const { data } = await convertEpubSpike(source, "minimal.epub");

    const zip = await JSZip.loadAsync(data);
    const sourceZip = await JSZip.loadAsync(source);

    const container = await zip
      .file("META-INF/container.xml")
      ?.async("uint8array");
    expect(decodeText(container!)).toBe(
      decodeText(
        (await sourceZip.file("META-INF/container.xml")!.async("uint8array"))!,
      ),
    );

    const nav = await zip.file("OEBPS/nav.xhtml")?.async("string");
    const sourceNav = await sourceZip.file("OEBPS/nav.xhtml")?.async("string");
    expect(nav).toBe(sourceNav);

    const ncx = await zip.file("OEBPS/toc.ncx")?.async("string");
    const sourceNcx = await sourceZip.file("OEBPS/toc.ncx")?.async("string");
    expect(ncx).toBe(sourceNcx);

    const opf = await zip.file("OEBPS/content.opf")?.async("string");
    expect(opf).toContain('<spine toc="ncx">');
    expect(opf).toContain('<itemref idref="chapter"/>');
    expect(opf).not.toContain('idref="nav"');
  });
});
