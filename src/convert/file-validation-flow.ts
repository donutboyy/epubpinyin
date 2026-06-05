import { displayMessagesFromValidationResult } from "@/convert/validation-ui";
import type { ConversionUiAction } from "@/convert/conversion-ui-state";
import type {
  ValidationResult,
  ValidationSuccess,
} from "@/lib/validation/validate";

export type ValidateEpubFileFn = (file: File) => Promise<ValidationResult>;

export type FileValidationOutcome =
  | { kind: "ignored" }
  | { kind: "failed"; message: string }
  | { kind: "warning"; message: string; validated: ValidationSuccess }
  | { kind: "ready"; validated: ValidationSuccess };

export interface FileValidationContext {
  validationRequestIdRef: { current: number };
  mountedRef: { current: boolean };
  validateEpubFile: ValidateEpubFileFn;
}

function isValidationAborted(cause: unknown): boolean {
  return cause instanceof DOMException && cause.name === "AbortError";
}

export async function resolveFileValidation(
  file: File,
  requestId: number,
  ctx: FileValidationContext,
): Promise<FileValidationOutcome> {
  let result: ValidationResult;
  try {
    result = await ctx.validateEpubFile(file);
  } catch (cause) {
    if (isValidationAborted(cause)) {
      return { kind: "ignored" };
    }
    throw cause;
  }

  if (
    !ctx.mountedRef.current ||
    ctx.validationRequestIdRef.current !== requestId
  ) {
    return { kind: "ignored" };
  }

  const display = displayMessagesFromValidationResult(result);
  if (display && "error" in display) {
    return { kind: "failed", message: display.error };
  }

  if (!result.ok) {
    return { kind: "failed", message: "Validation failed." };
  }

  if (display && "warning" in display) {
    return {
      kind: "warning",
      message: display.warning,
      validated: result,
    };
  }

  return { kind: "ready", validated: result };
}

export function applyFileValidationOutcome(
  outcome: FileValidationOutcome,
  dispatch: (action: ConversionUiAction) => void,
  pendingConversionRef: { current: ValidationSuccess | null },
  startConversion: (validated: ValidationSuccess) => Promise<void>,
): Promise<void> | void {
  switch (outcome.kind) {
    case "ignored":
      return;
    case "failed":
      dispatch({ type: "validation_failed", message: outcome.message });
      return;
    case "warning":
      pendingConversionRef.current = outcome.validated;
      dispatch({ type: "validation_warning", message: outcome.message });
      return;
    case "ready":
      pendingConversionRef.current = null;
      return startConversion(outcome.validated);
  }
}
