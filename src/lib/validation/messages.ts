import type { ValidationReason } from "@/lib/validation/reasons";

export const SIZE_WARNING_MESSAGE =
  "This file is over 50 MB. Conversion may be slow in your browser.";

const REASON_MESSAGES: Record<ValidationReason, string> = {
  invalidFile: "This file does not look like a valid EPUB.",
  fixedLayout:
    "Fixed-layout EPUBs (such as comics and picture books) are not supported.",
  drm: "DRM-protected EPUBs cannot be converted.",
  tooLarge: "This file is over 100 MB. Choose a smaller EPUB.",
  traditional:
    "This book appears to use mostly Traditional Chinese. Only Simplified Chinese is supported in v1.",
};

export function messageForReason(reason: ValidationReason): string {
  return REASON_MESSAGES[reason];
}
