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

export class ConversionCancelledError extends Error {
  constructor() {
    super("Conversion cancelled");
    this.name = "ConversionCancelledError";
  }
}

export interface ConvertEpubOptions {
  /** Called after each spine chapter is annotated (1-based index). */
  onProgress?: (chapterIndex: number, chapterTotal: number) => void;
  /** Checked between pipeline steps; when true, conversion stops cooperatively. */
  shouldCancel?: () => boolean;
}

export function isConversionCancelled(cause: unknown): boolean {
  return (
    cause instanceof ConversionCancelledError ||
    (cause instanceof Error && cause.name === "ConversionCancelledError")
  );
}

function throwIfCancelled(options: ConvertEpubOptions): void {
  if (options.shouldCancel?.()) {
    throw new ConversionCancelledError();
  }
}

/**
 * Annotates every annotatable spine XHTML chapter and repacks the EPUB.
 * Non-spine assets, navigation files, and binary resources are copied unchanged.
 */
export async function convertEpub(
  source: ArrayBuffer | Uint8Array,
  sourceFilename: string,
  options: ConvertEpubOptions = {},
): Promise<EpubConversionResult> {
  const entries = await readEpubEntries(source);
  throwIfCancelled(options);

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
  const chapterTotal = chapterPaths.length;
  throwIfCancelled(options);

  for (
    let chapterIndex = 0;
    chapterIndex < chapterPaths.length;
    chapterIndex++
  ) {
    throwIfCancelled(options);

    const chapterPath = chapterPaths[chapterIndex]!;
    const chapterBytes = entries.get(chapterPath);
    if (!chapterBytes) {
      throw new Error(`Spine chapter missing from archive: ${chapterPath}`);
    }

    const cssHref = relativeZipPath(chapterPath, cssZipPath);
    const chapterSource = decodeText(chapterBytes);
    let annotated = annotateChapterHtml(chapterSource);
    annotated = injectRubyCssLink(annotated, cssHref);
    entries.set(chapterPath, encodeText(annotated));

    options.onProgress?.(chapterIndex + 1, chapterTotal);
  }

  entries.set(cssZipPath, encodeText(RUBY_CSS));

  const updatedOpf = registerManifestItem(decodeText(opfBytes), {
    id: RUBY_CSS_ID,
    href: RUBY_CSS_FILENAME,
    mediaType: "text/css",
  });
  entries.set(opfPath, encodeText(updatedOpf));

  throwIfCancelled(options);
  const data = await buildEpubZip(entries);

  return {
    data,
    filename: buildOutputFilename(sourceFilename),
  };
}
