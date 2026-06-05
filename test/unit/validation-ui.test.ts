import { describe, expect, it } from "vitest";

import {
  displayMessagesFromValidationResult,
  validationErrorDisplayMessage,
  validationWarningDisplayMessage,
  SIZE_WARNING_MESSAGE,
} from "@/convert/validation-ui";
import { messageForReason } from "@/lib/validation/messages";
import type { ValidationReason } from "@/lib/validation/reasons";

const REASONS: ValidationReason[] = [
  "invalidFile",
  "fixedLayout",
  "drm",
  "tooLarge",
  "traditional",
];

describe("validation UI messages", () => {
  it("uses validation module copy for each rejection reason", () => {
    for (const reason of REASONS) {
      expect(validationErrorDisplayMessage(reason)).toBe(messageForReason(reason));
    }
  });

  it("maps ValidationFailure to the same message shown in validate", () => {
    for (const reason of REASONS) {
      const message = messageForReason(reason);
      const result = displayMessagesFromValidationResult({
        ok: false,
        reason,
        message,
      });
      expect(result).toEqual({ error: message });
    }
  });

  it("maps size warning from validation success", () => {
    const warning = SIZE_WARNING_MESSAGE;
    const result = displayMessagesFromValidationResult({
      ok: true,
      buffer: new ArrayBuffer(0),
      filename: "big.epub",
      warning,
    });
    expect(result).toEqual({
      warning: validationWarningDisplayMessage(warning),
    });
  });

  it("returns null for a clean validation success", () => {
    expect(
      displayMessagesFromValidationResult({
        ok: true,
        buffer: new ArrayBuffer(8),
        filename: "novel.epub",
      }),
    ).toBeNull();
  });
});
