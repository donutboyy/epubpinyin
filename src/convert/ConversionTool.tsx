import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type DragEvent,
} from "react";

import {
  conversionUiReducer,
  initialConversionUiState,
  isFileInputBusy,
  isPanelBusy,
} from "@/convert/conversion-ui-state";
import { downloadBlob } from "@/convert/download";
import {
  dataTransferHasDroppedFiles,
  extractEpubFileFromDataTransfer,
  REJECTED_DROP_MESSAGE,
} from "@/convert/epub-file";
import { displayMessagesFromValidationResult } from "@/convert/validation-ui";
import { ConversionCancelledError } from "@/lib/convert/epub";
import {
  runConversion,
  type RunConversionHandle,
} from "@/lib/convert/run-conversion";
import { formatChapterProgress } from "@/lib/convert/worker-protocol";
import type { ValidationSuccess } from "@/lib/validation/validate";
import { validateEpubFile } from "@/lib/validation/validate";

export function ConversionTool() {
  const [state, dispatch] = useReducer(
    conversionUiReducer,
    undefined,
    initialConversionUiState,
  );
  const [dragOver, setDragOver] = useState(false);
  const activeConversionRef = useRef<RunConversionHandle | null>(null);
  const pendingConversionRef = useRef<ValidationSuccess | null>(null);
  const validationRequestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeConversionRef.current?.cancel();
      activeConversionRef.current = null;
      pendingConversionRef.current = null;
    };
  }, []);

  const startConversion = useCallback(async (validated: ValidationSuccess) => {
    if (activeConversionRef.current) {
      return;
    }

    dispatch({ type: "start_converting" });
    pendingConversionRef.current = null;

    try {
      const handle = runConversion(validated.buffer, validated.filename, {
        onProgress(chapterIndex, chapterTotal) {
          if (!mountedRef.current) {
            return;
          }
          dispatch({
            type: "progress",
            label: formatChapterProgress(chapterIndex, chapterTotal),
          });
        },
      });
      activeConversionRef.current = handle;

      const { data, filename } = await handle.promise;
      if (!mountedRef.current) {
        return;
      }
      downloadBlob(data, filename);
      dispatch({ type: "conversion_done", filename });
      pendingConversionRef.current = null;
    } catch (cause) {
      if (!mountedRef.current) {
        return;
      }
      pendingConversionRef.current = null;
      if (cause instanceof ConversionCancelledError) {
        dispatch({ type: "conversion_cancelled" });
      } else {
        dispatch({
          type: "conversion_error",
          message:
            cause instanceof Error ? cause.message : "Conversion failed",
        });
      }
    } finally {
      activeConversionRef.current = null;
    }
  }, []);

  const handleFile = useCallback(
    async (file: File | null) => {
      if (!file) {
        return;
      }

      const requestId = ++validationRequestIdRef.current;
      dispatch({ type: "file_selected" });
      pendingConversionRef.current = null;

      const result = await validateEpubFile(file);
      if (
        !mountedRef.current ||
        validationRequestIdRef.current !== requestId
      ) {
        return;
      }

      const display = displayMessagesFromValidationResult(result);
      if (display && "error" in display) {
        dispatch({ type: "validation_failed", message: display.error });
        return;
      }

      if (!result.ok) {
        dispatch({
          type: "validation_failed",
          message: "Validation failed.",
        });
        return;
      }

      if (display && "warning" in display) {
        pendingConversionRef.current = result;
        dispatch({ type: "validation_warning", message: display.warning });
        return;
      }

      await startConversion(result);
    },
    [startConversion],
  );

  const handleContinueAfterWarning = useCallback(() => {
    const pending = pendingConversionRef.current;
    if (!pending || activeConversionRef.current) {
      return;
    }
    pendingConversionRef.current = null;
    void startConversion(pending);
  }, [startConversion]);

  const handleDismissWarning = useCallback(() => {
    pendingConversionRef.current = null;
    dispatch({ type: "dismiss_warning" });
  }, []);

  const handleCancel = useCallback(() => {
    if (state.cancelPending || !activeConversionRef.current) {
      return;
    }
    dispatch({ type: "cancel_requested" });
    activeConversionRef.current.cancel();
  }, [state.cancelPending]);

  const handleDragEnter = useCallback((event: DragEvent) => {
    event.preventDefault();
    if (!isFileInputBusy(state)) {
      setDragOver(true);
    }
  }, [state]);

  const handleDragLeave = useCallback((event: DragEvent) => {
    event.preventDefault();
    const related = event.relatedTarget as Node | null;
    if (related && event.currentTarget.contains(related)) {
      return;
    }
    setDragOver(false);
  }, []);

  const handleDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = isFileInputBusy(state) ? "none" : "copy";
  }, [state]);

  const handleDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      setDragOver(false);
      if (isFileInputBusy(state)) {
        return;
      }
      const transfer = event.dataTransfer;
      const file = extractEpubFileFromDataTransfer(transfer);
      if (file) {
        void handleFile(file);
        return;
      }
      if (dataTransferHasDroppedFiles(transfer)) {
        dispatch({
          type: "validation_failed",
          message: REJECTED_DROP_MESSAGE,
        });
      }
    },
    [handleFile, state],
  );

  const panelClassName = [
    "convert-panel",
    dragOver && !isFileInputBusy(state) ? "convert-panel--drag-over" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={panelClassName}
      aria-busy={isPanelBusy(state)}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <p>
        Upload a reflowable EPUB with Simplified Chinese text. All spine
        chapters are annotated on your device; download starts when conversion
        finishes.
      </p>

      <p className="drop-hint">Drag and drop an EPUB here, or choose a file.</p>

      <label className="file-input">
        <span>Choose EPUB</span>
        <input
          type="file"
          accept=".epub,application/epub+zip"
          disabled={isFileInputBusy(state)}
          onChange={(event) => {
            void handleFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
      </label>

      {state.status === "validating" && (
        <p className="status" aria-live="polite">
          Validating…
        </p>
      )}

      {state.status === "warning" && state.warning && (
        <div className="warning-panel" role="alert">
          <p className="status warning">{state.warning}</p>
          <div className="warning-actions">
            <button
              type="button"
              className="continue-button"
              onClick={handleContinueAfterWarning}
            >
              Continue anyway
            </button>
            <button
              type="button"
              className="dismiss-button"
              onClick={handleDismissWarning}
            >
              Choose another file
            </button>
          </div>
        </div>
      )}

      {state.status === "converting" && (
        <div className="converting-controls">
          <p className="status" aria-live="polite">
            {state.progressLabel ?? "Preparing…"}
          </p>
          <button
            type="button"
            className="cancel-button"
            disabled={state.cancelPending}
            onClick={handleCancel}
          >
            Cancel
          </button>
        </div>
      )}
      {state.status === "done" && state.lastFilename && (
        <p className="status success">Downloaded {state.lastFilename}</p>
      )}
      {state.status === "cancelled" && (
        <p className="status">Conversion cancelled.</p>
      )}
      {state.status === "error" && state.error && (
        <p className="status error" role="alert">
          {state.error}
        </p>
      )}

      <p className="hint">
        Navigation files and images are copied unchanged; only spine body text
        receives pinyin.
      </p>
    </section>
  );
}
