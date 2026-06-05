export type ConversionStatus =
  | "idle"
  | "validating"
  | "warning"
  | "converting"
  | "done"
  | "error"
  | "cancelled";

export interface ConversionUiState {
  status: ConversionStatus;
  error: string | null;
  warning: string | null;
  lastFilename: string | null;
  progressLabel: string | null;
  cancelPending: boolean;
}

export type ConversionUiAction =
  | { type: "file_selected" }
  | { type: "validation_failed"; message: string }
  | { type: "validation_warning"; message: string }
  | { type: "start_converting" }
  | { type: "progress"; label: string }
  | { type: "conversion_done"; filename: string }
  | { type: "conversion_error"; message: string }
  | { type: "conversion_cancelled" }
  | { type: "dismiss_warning" }
  | { type: "cancel_requested" };

export function initialConversionUiState(): ConversionUiState {
  return {
    status: "idle",
    error: null,
    warning: null,
    lastFilename: null,
    progressLabel: null,
    cancelPending: false,
  };
}

export function conversionUiReducer(
  state: ConversionUiState,
  action: ConversionUiAction,
): ConversionUiState {
  switch (action.type) {
    case "file_selected":
      return {
        status: "validating",
        error: null,
        warning: null,
        lastFilename: null,
        progressLabel: null,
        cancelPending: false,
      };
    case "validation_failed":
      return {
        ...state,
        status: "error",
        error: action.message,
        warning: null,
        progressLabel: null,
        cancelPending: false,
      };
    case "validation_warning":
      return {
        ...state,
        status: "warning",
        warning: action.message,
        error: null,
        progressLabel: null,
        cancelPending: false,
      };
    case "start_converting":
      return {
        ...state,
        status: "converting",
        warning: null,
        progressLabel: null,
        cancelPending: false,
      };
    case "progress":
      if (state.status !== "converting") {
        return state;
      }
      return { ...state, progressLabel: action.label };
    case "conversion_done":
      return {
        status: "done",
        error: null,
        warning: null,
        lastFilename: action.filename,
        progressLabel: null,
        cancelPending: false,
      };
    case "conversion_error":
      return {
        ...state,
        status: "error",
        error: action.message,
        progressLabel: null,
        cancelPending: false,
      };
    case "conversion_cancelled":
      return {
        ...state,
        status: "cancelled",
        error: null,
        progressLabel: null,
        cancelPending: false,
      };
    case "dismiss_warning":
      return {
        ...initialConversionUiState(),
      };
    case "cancel_requested":
      if (state.status !== "converting") {
        return state;
      }
      return { ...state, cancelPending: true };
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

export function isFileInputBusy(state: ConversionUiState): boolean {
  return state.status === "validating" || state.status === "converting";
}

export function isPanelBusy(state: ConversionUiState): boolean {
  return isFileInputBusy(state) || state.status === "warning";
}
