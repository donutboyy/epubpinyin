import { messageForReason, SIZE_WARNING_MESSAGE } from "@/lib/validation/messages";
import type { ValidationReason } from "@/lib/validation/reasons";
import type { ValidationResult } from "@/lib/validation/validate";

/** User-facing copy for a failed scope check (must match `validate` messages). */
export function validationErrorDisplayMessage(reason: ValidationReason): string {
  return messageForReason(reason);
}

/** Message shown when validation returns `ok: true` with a size warning. */
export function validationWarningDisplayMessage(warning: string): string {
  return warning;
}

/**
 * Maps a validation result to UI strings. Failures and warnings use the same
 * messages produced by the validation module (`result.message` / `warning`).
 */
export function displayMessagesFromValidationResult(
  result: ValidationResult,
): { error: string } | { warning: string } | null {
  if (!result.ok) {
    return { error: result.message };
  }
  if (result.warning) {
    return { warning: validationWarningDisplayMessage(result.warning) };
  }
  return null;
}

export { SIZE_WARNING_MESSAGE };
