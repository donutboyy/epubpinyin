import { useCallback, useState } from "react";

import { convertEpubSpike } from "@/lib/convert/spike";

type Status = "idle" | "converting" | "done" | "error";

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

  const handleFile = useCallback(async (file: File | null) => {
    if (!file) {
      return;
    }

    setStatus("converting");
    setError(null);
    setLastFilename(null);

    try {
      const buffer = await file.arrayBuffer();
      const { data, filename } = await convertEpubSpike(buffer, file.name);
      downloadBlob(data, filename);
      setLastFilename(filename);
      setStatus("done");
    } catch (cause) {
      setStatus("error");
      setError(cause instanceof Error ? cause.message : "Conversion failed");
    }
  }, []);

  return (
    <section className="convert-panel">
      <p>
        Upload a reflowable EPUB with Simplified Chinese text. The first spine
        chapter is annotated on your device; download starts when conversion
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

      {status === "converting" && <p className="status">Converting…</p>}
      {status === "done" && lastFilename && (
        <p className="status success">Downloaded {lastFilename}</p>
      )}
      {status === "error" && error && (
        <p className="status error" role="alert">
          {error}
        </p>
      )}

      <p className="hint">
        Spike build: first chapter only. Full-book conversion comes in a later
        release.
      </p>
    </section>
  );
}
