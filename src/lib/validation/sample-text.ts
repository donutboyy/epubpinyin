import { getAnnotatableSpinePaths, type EpubPackage } from "@/lib/epub/opf";
import { decodeText } from "@/lib/epub/repack";
import {
  TRADITIONAL_SAMPLE_MAX_CHARS,
  TRADITIONAL_SAMPLE_MAX_CHAPTERS,
} from "@/lib/validation/constants";

/** Strip XHTML/HTML tags for plain-text sampling. */
export function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

export function collectSpineSampleText(
  pkg: EpubPackage,
  entries: Map<string, Uint8Array>,
): string {
  const chapterPaths = getAnnotatableSpinePaths(pkg).slice(
    0,
    TRADITIONAL_SAMPLE_MAX_CHAPTERS,
  );

  let sample = "";
  for (const path of chapterPaths) {
    const bytes = entries.get(path);
    if (!bytes) {
      continue;
    }
    sample += stripHtmlToText(decodeText(bytes));
    if (countCjk(sample) >= TRADITIONAL_SAMPLE_MAX_CHARS) {
      break;
    }
  }

  // Cap UTF-16 code units (~4 per CJK char) so very long samples do not skew ratio work.
  return sample.slice(0, TRADITIONAL_SAMPLE_MAX_CHARS * 4);
}

function countCjk(text: string): number {
  let count = 0;
  for (const char of text) {
    if (/\p{Script=Han}/u.test(char)) {
      count += 1;
    }
  }
  return count;
}
