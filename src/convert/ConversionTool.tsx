import { useCallback, useEffect, useRef, useState } from "react";

import { ConversionCancelledError } from "@/lib/convert/epub";
import {
  runConversion,
  type RunConversionHandle,
} from "@/lib/convert/run-conversion";
import { formatChapterProgress } from "@/lib/convert/worker-protocol";
import type { ValidationSuccess } from "@/lib/validation/validate";
import { validateEpubFile } from "@/lib/validation/validate";

type Status =
  | "idle"
  | "validating"
  | "warning"
  | "converting"
  | "done"
  | "error"
  | "cancelled";

function downloadBlob(data: Uint8Array, filename: string): void {
  const blob = new Blob([data], { type: "application/epub+zip" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ConversionTool() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [lastFilename, setLastFilename] = useState<string | null>(null);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [cancelPending, setCancelPending] = useState(false);
  const activeConversionRef = useRef<RunConversionHandle | null>(null);
  const pendingConversionRef = useRef<ValidationSuccess | null>(null);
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

    setStatus("converting");
    setProgressLabel(null);
    setCancelPending(false);
    pendingConversionRef.current = null;

    try {
      const handle = runConversion(validated.buffer, validated.filename, {
        onProgress(chapterIndex, chapterTotal) {
          if (!mountedRef.current) {
            return;
          }
          setProgressLabel(formatChapterProgress(chapterIndex, chapterTotal));
        },
      });
      activeConversionRef.current = handle;

      const { data, filename } = await handle.promise;
      if (!mountedRef.current) {
        return;
      }
      downloadBlob(data, filename);
      setLastFilename(filename);
      setStatus("done");
      setProgressLabel(null);
      setWarning(null);
      pendingConversionRef.current = null;
    } catch (cause) {
      if (!mountedRef.current) {
        return;
      }
      setProgressLabel(null);
      pendingConversionRef.current = null;
      if (cause instanceof ConversionCancelledError) {
        setStatus("cancelled");
        setError(null);
      } else {
        setStatus("error");
        setError(cause instanceof Error ? cause.message : "Conversion failed");
      }
    } finally {
      activeConversionRef.current = null;
      setCancelPending(false);
    }
  }, []);

  const handleFile = useCallback(
    async (file: File | null) => {
      if (!file) {
        return;
      }

      setStatus("validating");
      setError(null);
      setWarning(null);
      setLastFilename(null);
      setProgressLabel(null);
      setCancelPending(false);
      pendingConversionRef.current = null;

      const result = await validateEpubFile(file);
      if (!mountedRef.current) {
        return;
      }

      if (!result.ok) {
        setStatus("error");
        setError(result.message);
        return;
      }

      if (result.warning) {
        pendingConversionRef.current = result;
        setWarning(result.warning);
        setStatus("warning");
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
    setWarning(null);
    setStatus("idle");
  }, []);

  const handleCancel = useCallback(() => {
    if (cancelPending || !activeConversionRef.current) {
      return;
    }
    setCancelPending(true);
    activeConversionRef.current.cancel();
  }, [cancelPending]);

  const inputBusy = status === "validating" || status === "converting";
  const panelBusy = inputBusy || status === "warning";

  return (
    <section className="convert-panel" aria-busy={panelBusy}>
      <p>
        Upload a reflowable EPUB with Simplified Chinese text. All spine
        chapters are annotated on your device; download starts when conversion
        finishes.
      </p>

      <label className="file-input">
        <span>Choose EPUB</span>
        <input
          type="file"
          accept=".epub,application/epub+zip"
          disabled={inputBusy}
          onChange={(event) => {
            void handleFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
      </label>

      {status === "validating" && (
        <p className="status" aria-live="polite">
          Validating…
        </p>
      )}

      {status === "warning" && warning && (
        <div className="warning-panel" role="alert">
          <p className="status warning">{warning}</p>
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

      {status === "converting" && (
        <div className="converting-controls">
          <p className="status" aria-live="polite">
            {progressLabel ?? "Preparing…"}
          </p>
          <button
            type="button"
            className="cancel-button"
            disabled={cancelPending}
            onClick={handleCancel}
          >
            Cancel
          </button>
        </div>
      )}
      {status === "done" && lastFilename && (
        <p className="status success">Downloaded {lastFilename}</p>
      )}
      {status === "cancelled" && (
        <p className="status">Conversion cancelled.</p>
      )}
      {status === "error" && error && (
        <p className="status error" role="alert">
          {error}
        </p>
      )}

      <p className="hint">
        Navigation files and images are copied unchanged; only spine body text
        receives pinyin.
      </p>
    </section>
  );
}
