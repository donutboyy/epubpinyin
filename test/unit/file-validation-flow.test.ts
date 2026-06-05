import { describe, expect, it, vi } from "vitest";

import {
  applyFileValidationOutcome,
  resolveFileValidation,
} from "@/convert/file-validation-flow";
import { messageForReason } from "@/lib/validation/messages";
import type {
  ValidationResult,
  ValidationSuccess,
} from "@/lib/validation/validate";

function makeFile(name: string): File {
  return new File([new Uint8Array([0])], name, {
    type: "application/epub+zip",
  });
}

function success(filename: string): ValidationResult {
  return {
    ok: true,
    buffer: new ArrayBuffer(8),
    filename,
  };
}

const validated: ValidationSuccess = {
  ok: true,
  buffer: new ArrayBuffer(8),
  filename: "novel.epub",
};

describe("resolveFileValidation", () => {
  it("ignores stale validation when a newer file was selected", async () => {
    let resolveFirst!: (result: ValidationResult) => void;
    const firstValidation = new Promise<ValidationResult>((resolve) => {
      resolveFirst = resolve;
    });

    const validateEpubFile = vi
      .fn()
      .mockReturnValueOnce(firstValidation)
      .mockReturnValueOnce(Promise.resolve(success("second.epub")));

    const validationRequestIdRef = { current: 0 };
    const mountedRef = { current: true };
    const ctx = { validationRequestIdRef, mountedRef, validateEpubFile };

    const firstRequestId = ++validationRequestIdRef.current;
    const firstRun = resolveFileValidation(
      makeFile("first.epub"),
      firstRequestId,
      ctx,
    );

    const secondRequestId = ++validationRequestIdRef.current;
    const secondOutcome = await resolveFileValidation(
      makeFile("second.epub"),
      secondRequestId,
      ctx,
    );

    expect(secondOutcome).toEqual({
      kind: "ready",
      validated: success("second.epub"),
    });

    resolveFirst({
      ok: false,
      reason: "drm",
      message: messageForReason("drm"),
    });

    expect(await firstRun).toEqual({ kind: "ignored" });
  });

  it("ignores validation after unmount", async () => {
    let resolveValidation!: (result: ValidationResult) => void;
    const validation = new Promise<ValidationResult>((resolve) => {
      resolveValidation = resolve;
    });

    const mountedRef = { current: true };
    const validationRequestIdRef = { current: 1 };
    const requestId = 1;

    const run = resolveFileValidation(makeFile("novel.epub"), requestId, {
      validationRequestIdRef,
      mountedRef,
      validateEpubFile: vi.fn().mockReturnValue(validation),
    });

    mountedRef.current = false;
    resolveValidation(success("novel.epub"));

    expect(await run).toEqual({ kind: "ignored" });
  });

  it("ignores aborted validation", async () => {
    const validateEpubFile = vi
      .fn()
      .mockRejectedValue(new DOMException("Validation aborted", "AbortError"));

    const outcome = await resolveFileValidation(makeFile("novel.epub"), 1, {
      validationRequestIdRef: { current: 1 },
      mountedRef: { current: true },
      validateEpubFile,
    });

    expect(outcome).toEqual({ kind: "ignored" });
  });
});

describe("applyFileValidationOutcome", () => {
  it("does nothing for ignored outcomes", () => {
    const dispatch = vi.fn();
    const pending = { current: validated };
    const startConversion = vi.fn();

    applyFileValidationOutcome(
      { kind: "ignored" },
      dispatch,
      pending,
      startConversion,
    );

    expect(dispatch).not.toHaveBeenCalled();
    expect(pending.current).toBe(validated);
    expect(startConversion).not.toHaveBeenCalled();
  });

  it("dispatches validation_failed", () => {
    const dispatch = vi.fn();

    applyFileValidationOutcome(
      { kind: "failed", message: "DRM-protected EPUBs cannot be converted." },
      dispatch,
      { current: null },
      vi.fn(),
    );

    expect(dispatch).toHaveBeenCalledWith({
      type: "validation_failed",
      message: "DRM-protected EPUBs cannot be converted.",
    });
  });

  it("stores pending validation and dispatches warning", () => {
    const dispatch = vi.fn();
    const pending = { current: null as ValidationSuccess | null };

    applyFileValidationOutcome(
      { kind: "warning", message: "Large file", validated },
      dispatch,
      pending,
      vi.fn(),
    );

    expect(pending.current).toBe(validated);
    expect(dispatch).toHaveBeenCalledWith({
      type: "validation_warning",
      message: "Large file",
    });
  });

  it("clears pending and starts conversion", async () => {
    const dispatch = vi.fn();
    const pending = { current: validated };
    const startConversion = vi.fn().mockResolvedValue(undefined);

    await applyFileValidationOutcome(
      { kind: "ready", validated },
      dispatch,
      pending,
      startConversion,
    );

    expect(pending.current).toBeNull();
    expect(startConversion).toHaveBeenCalledWith(validated);
    expect(dispatch).not.toHaveBeenCalled();
  });
});
