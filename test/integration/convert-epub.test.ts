import { readFile } from "node:fs/promises";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";

import { convertEpub } from "@/lib/convert/epub";
import { assertEpubMimetypeFirst, decodeText } from "@/lib/epub/repack";
import {
  RUBY_CSS_FILENAME,
  RUBY_CSS_ID,
  rubyCssZipPath,
} from "@/lib/epub/ruby-css";
import { MULTI_FIXTURE_IMAGE_BYTES } from "../helpers/multi-chapter-epub";

const minimalFixturePath = join(process.cwd(), "test/fixtures/minimal.epub");
const multiFixturePath = join(
  process.cwd(),
  "test/fixtures/multi-chapter.epub",
);

describe("convertEpub", () => {
  describe("minimal.epub", () => {
    it("declares EPUB 3 navigation", async () => {
      const source = await readFile(minimalFixturePath);
      const zip = await JSZip.loadAsync(source);
      const opf = await zip.file("OEBPS/content.opf")?.async("string");
      const nav = await zip.file("OEBPS/nav.xhtml")?.async("string");

      expect(opf).toContain('properties="nav"');
      expect(opf).toContain('href="nav.xhtml"');
      expect(opf).toContain('<spine toc="ncx">');
      expect(nav).toContain('epub:type="toc"');
    });

    it("injects ruby CSS and annotates the chapter", async () => {
      const source = await readFile(minimalFixturePath);
      const { data, filename } = await convertEpub(source, "minimal.epub");

      expect(filename).toBe("minimal-pinyin.epub");

      const zip = await JSZip.loadAsync(data);
      const css = await zip.file(rubyCssZipPath("OEBPS"))?.async("string");
      expect(css).toContain("ruby rt");
      expect(css).not.toContain(".epubpinyin-stack");

      const opf = await zip.file("OEBPS/content.opf")?.async("string");
      expect(opf).toContain(`id="${RUBY_CSS_ID}"`);
      expect(opf).toContain(`href="${RUBY_CSS_FILENAME}"`);

      const chapter = await zip.file("OEBPS/chapter.xhtml")?.async("string");
      expect(chapter).toContain(`href="${RUBY_CSS_FILENAME}"`);
      expect(chapter).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
      expect(chapter).toMatch(/<ruby>中<rt>zhōng<\/rt><\/ruby>/);
      expect(chapter).not.toContain("py-result-item");
      expect(chapter).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(chapter).toContain("<!DOCTYPE html>");
    });

    it("repacks with valid mimetype first and uncompressed", async () => {
      const source = await readFile(minimalFixturePath);
      const { data } = await convertEpub(source, "minimal.epub");

      expect(() => assertEpubMimetypeFirst(data)).not.toThrow();
    });

    it("preserves structural EPUB metadata", async () => {
      const source = await readFile(minimalFixturePath);
      const { data } = await convertEpub(source, "minimal.epub");

      const zip = await JSZip.loadAsync(data);
      const sourceZip = await JSZip.loadAsync(source);

      const container = await zip
        .file("META-INF/container.xml")
        ?.async("uint8array");
      expect(decodeText(container!)).toBe(
        decodeText(
          (await sourceZip
            .file("META-INF/container.xml")!
            .async("uint8array"))!,
        ),
      );

      const nav = await zip.file("OEBPS/nav.xhtml")?.async("string");
      const sourceNav = await sourceZip
        .file("OEBPS/nav.xhtml")
        ?.async("string");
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

  describe("multi-chapter.epub", () => {
    it("annotates every spine chapter with correct stylesheet hrefs", async () => {
      const source = await readFile(multiFixturePath);
      const { data, filename } = await convertEpub(
        source,
        "multi-chapter.epub",
      );

      expect(filename).toBe("multi-chapter-pinyin.epub");

      const zip = await JSZip.loadAsync(data);
      const opf = await zip.file("OEBPS/content.opf")?.async("string");

      expect(opf).toContain('<itemref idref="chapter1"/>');
      expect(opf).toContain('<itemref idref="chapter2"/>');
      expect(opf).toContain('<itemref idref="chapter3"/>');

      const chapter1 = await zip.file("OEBPS/chapter1.xhtml")?.async("string");
      const chapter2 = await zip
        .file("OEBPS/text/chapter2.xhtml")
        ?.async("string");
      const chapter3 = await zip.file("OEBPS/chapter3.xhtml")?.async("string");

      expect(chapter1).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
      expect(chapter2).toMatch(/<ruby>世<rt>shì<\/rt><\/ruby>/);
      expect(chapter3).toMatch(/<ruby>中<rt>zhōng<\/rt><\/ruby>/);
      expect(chapter1).not.toMatch(/<ruby>中<rt>zhōng<\/rt><\/ruby>/);
      expect(chapter3).not.toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
      expect(chapter1).toContain(`href="${RUBY_CSS_FILENAME}"`);
      expect(chapter2).toContain('href="../epubpinyin-ruby.css"');
      expect(chapter3).toContain(`href="${RUBY_CSS_FILENAME}"`);
    });

    it("leaves non-spine assets byte-identical", async () => {
      const source = await readFile(multiFixturePath);
      const { data } = await convertEpub(source, "multi-chapter.epub");

      const zip = await JSZip.loadAsync(data);
      const sourceZip = await JSZip.loadAsync(source);

      const image = await zip.file("OEBPS/cover.png")?.async("uint8array");
      const sourceImage = await sourceZip
        .file("OEBPS/cover.png")
        ?.async("uint8array");
      expect(image).toEqual(sourceImage);
      expect(image).toEqual(MULTI_FIXTURE_IMAGE_BYTES);

      const nav = await zip.file("OEBPS/nav.xhtml")?.async("string");
      const sourceNav = await sourceZip
        .file("OEBPS/nav.xhtml")
        ?.async("string");
      expect(nav).toBe(sourceNav);

      const ncx = await zip.file("OEBPS/toc.ncx")?.async("string");
      const sourceNcx = await sourceZip.file("OEBPS/toc.ncx")?.async("string");
      expect(ncx).toBe(sourceNcx);

      const container = await zip
        .file("META-INF/container.xml")
        ?.async("uint8array");
      const sourceContainer = await sourceZip
        .file("META-INF/container.xml")
        ?.async("uint8array");
      expect(decodeText(container!)).toBe(decodeText(sourceContainer!));
    });

    it("registers the injected stylesheet in the OPF manifest", async () => {
      const source = await readFile(multiFixturePath);
      const { data } = await convertEpub(source, "multi-chapter.epub");

      const zip = await JSZip.loadAsync(data);
      const opf = await zip.file("OEBPS/content.opf")?.async("string");
      const css = await zip.file(rubyCssZipPath("OEBPS"))?.async("string");

      expect(opf).toContain(`id="${RUBY_CSS_ID}"`);
      expect(opf).toContain(`href="${RUBY_CSS_FILENAME}"`);
      expect(css).toContain("ruby rt");
    });
  });
});
