import { SIZE_LIMIT_BYTES, SIZE_WARN_BYTES } from "@/lib/validation/constants";
import { SIZE_WARNING_MESSAGE } from "@/lib/validation/messages";
import type { ValidationReason } from "@/lib/validation/reasons";

export interface FileSizeCheck {
  ok: boolean;
  reason?: ValidationReason;
  warning?: string;
}

export function checkFileSize(fileSize: number): FileSizeCheck {
  if (fileSize > SIZE_LIMIT_BYTES) {
    return { ok: false, reason: "tooLarge" };
  }
  if (fileSize > SIZE_WARN_BYTES) {
    return { ok: true, warning: SIZE_WARNING_MESSAGE };
  }
  return { ok: true };
}
