import { annotateChapterHtml } from "@/lib/annotate/chapter";
import { findOpfPath, getSpineChapterPath, parseOpf } from "@/lib/epub/opf";
import { registerManifestItem } from "@/lib/epub/opf-write";
import {
  buildEpubZip,
  decodeText,
  encodeText,
  readEpubEntries,
} from "@/lib/epub/repack";
import {
  injectRubyCssLink,
  RUBY_CSS,
  RUBY_CSS_FILENAME,
  RUBY_CSS_ID,
  rubyCssZipPath,
} from "@/lib/epub/ruby-css";
import { buildOutputFilename } from "@/lib/filename";

export interface SpikeConversionResult {
  data: Uint8Array;
  filename: string;
}

/**
 * Phase 1 spike: annotate the first spine chapter and repack the EPUB.
 * Other chapters and assets are copied unchanged.
 */
export async function convertEpubSpike(
  source: ArrayBuffer | Uint8Array,
  sourceFilename: string,
): Promise<SpikeConversionResult> {
  const entries = await readEpubEntries(source);

  const containerBytes = entries.get("META-INF/container.xml");
  if (!containerBytes) {
    throw new Error("Not a valid EPUB: missing META-INF/container.xml");
  }

  const opfPath = findOpfPath(decodeText(containerBytes));
  const opfBytes = entries.get(opfPath);
  if (!opfBytes) {
    throw new Error(`Not a valid EPUB: missing OPF at ${opfPath}`);
  }

  const pkg = parseOpf(opfPath, decodeText(opfBytes));
  const chapterPath = getSpineChapterPath(pkg, 0);
  if (!chapterPath) {
    throw new Error("EPUB spine has no readable chapter");
  }

  const chapterBytes = entries.get(chapterPath);
  if (!chapterBytes) {
    throw new Error(`Spine chapter missing from archive: ${chapterPath}`);
  }

  const chapterSource = decodeText(chapterBytes);
  let annotated = annotateChapterHtml(chapterSource);
  annotated = injectRubyCssLink(annotated);
  entries.set(chapterPath, encodeText(annotated));

  const cssZipPath = rubyCssZipPath(pkg.opfDir);
  entries.set(cssZipPath, encodeText(RUBY_CSS));

  const updatedOpf = registerManifestItem(decodeText(opfBytes), {
    id: RUBY_CSS_ID,
    href: RUBY_CSS_FILENAME,
    mediaType: "text/css",
  });
  entries.set(opfPath, encodeText(updatedOpf));

  const outputEntries = new Map<string, Uint8Array | string>();
  for (const [path, content] of entries) {
    outputEntries.set(path, content);
  }

  const data = await buildEpubZip(outputEntries);

  return {
    data,
    filename: buildOutputFilename(sourceFilename),
  };
}
