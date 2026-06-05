import { readFile } from "node:fs/promises";
import { join } from "node:path";
import JSZip from "jszip";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { convertEpub } from "@/lib/convert/epub";
import {
  RUBY_CSS_FILENAME,
  RUBY_CSS_ID,
  rubyCssZipPath,
} from "@/lib/epub/ruby-css";
import {
  installWorkerDom,
  resetWorkerDomInstallForTests,
} from "@/lib/xml/install-worker-dom";

const minimalFixturePath = join(process.cwd(), "test/fixtures/minimal.epub");

type DomGlobalName =
  | "DOMParser"
  | "XMLSerializer"
  | "Node"
  | "Document"
  | "DocumentFragment"
  | "Element"
  | "Text";

const DOM_GLOBALS: DomGlobalName[] = [
  "DOMParser",
  "XMLSerializer",
  "Node",
  "Document",
  "DocumentFragment",
  "Element",
  "Text",
];

function snapshotDomGlobals(): Partial<Record<DomGlobalName, unknown>> {
  const snapshot: Partial<Record<DomGlobalName, unknown>> = {};
  for (const name of DOM_GLOBALS) {
    snapshot[name] = globalThis[name];
  }
  return snapshot;
}

function restoreDomGlobals(
  snapshot: Partial<Record<DomGlobalName, unknown>>,
): void {
  for (const name of DOM_GLOBALS) {
    const value = snapshot[name];
    if (value === undefined) {
      Reflect.deleteProperty(globalThis, name);
    } else {
      globalThis[name] = value as never;
    }
  }
}

function clearDomGlobals(): void {
  for (const name of DOM_GLOBALS) {
    Reflect.deleteProperty(globalThis, name);
  }
}

describe("installWorkerDom", () => {
  let savedGlobals: Partial<Record<DomGlobalName, unknown>>;

  beforeEach(() => {
    savedGlobals = snapshotDomGlobals();
    resetWorkerDomInstallForTests();
    clearDomGlobals();
  });

  afterEach(() => {
    resetWorkerDomInstallForTests();
    restoreDomGlobals(savedGlobals);
  });

  it("provides DOMParser and XMLSerializer when missing", () => {
    installWorkerDom();

    expect(globalThis.DOMParser).toBeTypeOf("function");
    expect(globalThis.XMLSerializer).toBeTypeOf("function");

    const document = new DOMParser().parseFromString(
      "<package><manifest/></package>",
      "application/xml",
    );
    expect(document.querySelector("manifest")).not.toBeNull();

    const serialized = new XMLSerializer().serializeToString(document);
    expect(serialized).toContain("<package>");
  });

  it("is a no-op when native DOMParser already exists", () => {
    restoreDomGlobals(savedGlobals);
    resetWorkerDomInstallForTests();

    const native = globalThis.DOMParser;
    installWorkerDom();
    expect(globalThis.DOMParser).toBe(native);
  });

  it("converts a fixture EPUB without native DOM globals", async () => {
    installWorkerDom();

    const source = await readFile(minimalFixturePath);
    const { data, filename } = await convertEpub(source, "minimal.epub");

    expect(filename).toBe("minimal-pinyin.epub");

    const zip = await JSZip.loadAsync(data);
    const css = await zip.file(rubyCssZipPath("OEBPS"))?.async("string");
    expect(css).toContain("ruby rt");

    const opf = await zip.file("OEBPS/content.opf")?.async("string");
    expect(opf).toContain(`id="${RUBY_CSS_ID}"`);
    expect(opf).toContain(`href="${RUBY_CSS_FILENAME}"`);

    const chapter = await zip.file("OEBPS/chapter.xhtml")?.async("string");
    expect(chapter).toMatch(/<ruby>你<rt>nǐ<\/rt><\/ruby>/);
    expect(chapter).toMatch(/<ruby>中<rt>zhōng<\/rt><\/ruby>/);
    expect(chapter).not.toContain("py-result-item");
    expect(chapter).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(chapter).toContain("<!DOCTYPE html>");
  });
});
