import { SIZE_WARNING_MESSAGE } from "@/lib/validation/messages";
import type { ValidationResult } from "@/lib/validation/validate";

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
    return { warning: result.warning };
  }
  return null;
}

export { SIZE_WARNING_MESSAGE };
