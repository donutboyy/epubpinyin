import { useCallback, useEffect, useRef, useState } from "react";

import { ConversionCancelledError } from "@/lib/convert/epub";
import {
  runConversion,
  type RunConversionHandle,
} from "@/lib/convert/run-conversion";
import { formatChapterProgress } from "@/lib/convert/worker-protocol";

type Status = "idle" | "converting" | "done" | "error" | "cancelled";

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
  const [lastFilename, setLastFilename] = useState<string | null>(null);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [cancelPending, setCancelPending] = useState(false);
  const activeConversionRef = useRef<RunConversionHandle | null>(null);

  useEffect(() => {
    return () => {
      activeConversionRef.current?.cancel();
      activeConversionRef.current = null;
    };
  }, []);

  const handleFile = useCallback(async (file: File | null) => {
    if (!file) {
      return;
    }

    setStatus("converting");
    setError(null);
    setLastFilename(null);
    setProgressLabel(null);
    setCancelPending(false);

    try {
      const buffer = await file.arrayBuffer();
      const handle = runConversion(buffer, file.name, {
        onProgress(chapterIndex, chapterTotal) {
          setProgressLabel(formatChapterProgress(chapterIndex, chapterTotal));
        },
      });
      activeConversionRef.current = handle;

      const { data, filename } = await handle.promise;
      downloadBlob(data, filename);
      setLastFilename(filename);
      setStatus("done");
      setProgressLabel(null);
    } catch (cause) {
      setProgressLabel(null);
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

  const handleCancel = useCallback(() => {
    if (cancelPending || !activeConversionRef.current) {
      return;
    }
    setCancelPending(true);
    activeConversionRef.current.cancel();
  }, [cancelPending]);

  return (
    <section className="convert-panel" aria-busy={status === "converting"}>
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
          disabled={status === "converting"}
          onChange={(event) => {
            void handleFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
      </label>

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
