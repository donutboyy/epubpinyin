import { describe, expect, it } from "vitest";

import {
  conversionUiReducer,
  initialConversionUiState,
  isFileInputBusy,
  isPanelBusy,
  type ConversionUiState,
} from "@/convert/conversion-ui-state";

function reduceAll(
  initial: ConversionUiState,
  ...actions: Parameters<typeof conversionUiReducer>[1][]
): ConversionUiState {
  return actions.reduce(
    (state, action) => conversionUiReducer(state, action),
    initial,
  );
}

describe("conversionUiReducer", () => {
  it("starts idle", () => {
    expect(initialConversionUiState()).toEqual({
      status: "idle",
      error: null,
      warning: null,
      lastFilename: null,
      progressLabel: null,
      cancelPending: false,
    });
  });

  it("file_selected moves to validating and clears prior UI", () => {
    const prior = reduceAll(initialConversionUiState(), {
      type: "validation_failed",
      message: "old",
    });
    const next = conversionUiReducer(prior, { type: "file_selected" });
    expect(next.status).toBe("validating");
    expect(next.error).toBeNull();
    expect(next.warning).toBeNull();
    expect(next.lastFilename).toBeNull();
  });

  it("validation_failed shows a single error", () => {
    const next = reduceAll(
      initialConversionUiState(),
      { type: "file_selected" },
      {
        type: "validation_failed",
        message: "DRM-protected EPUBs cannot be converted.",
      },
    );
    expect(next).toMatchObject({
      status: "error",
      error: "DRM-protected EPUBs cannot be converted.",
      warning: null,
    });
  });

  it("validation_warning holds warning until dismissed or converting", () => {
    const warning = reduceAll(
      initialConversionUiState(),
      { type: "file_selected" },
      {
        type: "validation_warning",
        message: "slow",
      },
    );
    expect(warning.status).toBe("warning");
    expect(warning.warning).toBe("slow");

    const idle = conversionUiReducer(warning, { type: "dismiss_warning" });
    expect(idle).toEqual(initialConversionUiState());

    const converting = conversionUiReducer(warning, {
      type: "start_converting",
    });
    expect(converting.status).toBe("converting");
    expect(converting.warning).toBeNull();
  });

  it("converting → cancelled clears error and progress", () => {
    const converting = reduceAll(
      initialConversionUiState(),
      { type: "start_converting" },
      { type: "progress", label: "Chapter 2 of 5" },
      { type: "cancel_requested" },
    );
    expect(converting.cancelPending).toBe(true);

    const cancelled = conversionUiReducer(converting, {
      type: "conversion_cancelled",
    });
    expect(cancelled).toMatchObject({
      status: "cancelled",
      error: null,
      progressLabel: null,
      cancelPending: false,
    });
  });

  it("converting → error surfaces conversion message", () => {
    const next = reduceAll(
      initialConversionUiState(),
      { type: "start_converting" },
      {
        type: "conversion_error",
        message: "Worker exploded",
      },
    );
    expect(next).toMatchObject({
      status: "error",
      error: "Worker exploded",
    });
  });

  it("conversion_done records filename", () => {
    const next = reduceAll(
      initialConversionUiState(),
      { type: "start_converting" },
      {
        type: "conversion_done",
        filename: "novel-pinyin.epub",
      },
    );
    expect(next).toMatchObject({
      status: "done",
      lastFilename: "novel-pinyin.epub",
      error: null,
    });
  });

  it("ignores progress when not converting", () => {
    const next = conversionUiReducer(initialConversionUiState(), {
      type: "progress",
      label: "Chapter 1 of 1",
    });
    expect(next.progressLabel).toBeNull();
  });
});

describe("conversion UI selectors", () => {
  it("marks file input busy only while validating or converting", () => {
    expect(
      isFileInputBusy({ ...initialConversionUiState(), status: "idle" }),
    ).toBe(false);
    expect(
      isFileInputBusy({ ...initialConversionUiState(), status: "validating" }),
    ).toBe(true);
    expect(
      isFileInputBusy({ ...initialConversionUiState(), status: "converting" }),
    ).toBe(true);
    expect(
      isFileInputBusy({ ...initialConversionUiState(), status: "warning" }),
    ).toBe(false);
  });

  it("marks panel busy during warning as well", () => {
    expect(
      isPanelBusy({ ...initialConversionUiState(), status: "warning" }),
    ).toBe(true);
  });
});
