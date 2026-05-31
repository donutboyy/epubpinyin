import { pinyin } from "pinyin-pro";

import { PINYIN_SEGMENT_OPTIONS } from "./options";

interface PinyinToken {
  origin: string;
  pinyin: string;
  isZh: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tokenize(text: string): PinyinToken[] {
  return pinyin(text, PINYIN_SEGMENT_OPTIONS) as PinyinToken[];
}

function buildRubyAnnotation(character: string, reading: string): string {
  return `<ruby>${escapeHtml(character)}<rt>${escapeHtml(reading)}</rt></ruby>`;
}

/** Builds minimal ruby HTML for a plain-text segment (no pinyin-pro wrapper spans). */
export function buildAnnotatedSegmentHtml(text: string): string {
  let html = "";

  for (const token of tokenize(text)) {
    if (token.isZh) {
      html += buildRubyAnnotation(token.origin, token.pinyin);
      continue;
    }

    html += escapeHtml(token.origin);
  }

  return html;
}
