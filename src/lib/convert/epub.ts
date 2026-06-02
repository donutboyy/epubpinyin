import { annotateChapterHtml } from "@/lib/annotate/chapter";
import {
  findOpfPath,
  getAnnotatableSpinePaths,
  parseOpf,
} from "@/lib/epub/opf";
import { registerManifestItem } from "@/lib/epub/opf-write";
import { relativeZipPath } from "@/lib/epub/path";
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

export interface EpubConversionResult {
  data: Uint8Array;
  filename: string;
}

/**
 * Annotates every annotatable spine XHTML chapter and repacks the EPUB.
 * Non-spine assets, navigation files, and binary resources are copied unchanged.
 */
export async function convertEpub(
  source: ArrayBuffer | Uint8Array,
  sourceFilename: string,
): Promise<EpubConversionResult> {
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
  const chapterPaths = getAnnotatableSpinePaths(pkg);
  if (chapterPaths.length === 0) {
    throw new Error("EPUB spine has no annotatable chapters");
  }

  const cssZipPath = rubyCssZipPath(pkg.opfDir);

  for (const chapterPath of chapterPaths) {
    const chapterBytes = entries.get(chapterPath);
    if (!chapterBytes) {
      throw new Error(`Spine chapter missing from archive: ${chapterPath}`);
    }

    const cssHref = relativeZipPath(chapterPath, cssZipPath);
    const chapterSource = decodeText(chapterBytes);
    let annotated = annotateChapterHtml(chapterSource);
    annotated = injectRubyCssLink(annotated, cssHref);
    entries.set(chapterPath, encodeText(annotated));
  }

  entries.set(cssZipPath, encodeText(RUBY_CSS));

  const updatedOpf = registerManifestItem(decodeText(opfBytes), {
    id: RUBY_CSS_ID,
    href: RUBY_CSS_FILENAME,
    mediaType: "text/css",
  });
  entries.set(opfPath, encodeText(updatedOpf));

  const data = await buildEpubZip(entries);

  return {
    data,
    filename: buildOutputFilename(sourceFilename),
  };
}
