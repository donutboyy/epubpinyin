/** Messages sent from the main thread to the conversion worker. */
export type WorkerInboundMessage =
  | { type: "start"; buffer: ArrayBuffer; filename: string }
  | { type: "cancel" };

/** Messages sent from the conversion worker to the main thread. */
export type WorkerOutboundMessage =
  | { type: "progress"; chapterIndex: number; chapterTotal: number }
  | { type: "complete"; data: Uint8Array; filename: string }
  | { type: "error"; message: string }
  | { type: "cancelled" };

export function isWorkerInboundMessage(
  value: unknown,
): value is WorkerInboundMessage {
  if (!value || typeof value !== "object") {
    return false;
  }
  const msg = value as { type?: string };
  if (msg.type === "cancel") {
    return true;
  }
  if (msg.type === "start") {
    const start = value as {
      buffer?: unknown;
      filename?: unknown;
    };
    return (
      start.buffer instanceof ArrayBuffer && typeof start.filename === "string"
    );
  }
  return false;
}

export function isWorkerOutboundMessage(
  value: unknown,
): value is WorkerOutboundMessage {
  if (!value || typeof value !== "object") {
    return false;
  }
  const msg = value as { type?: string };
  switch (msg.type) {
    case "cancelled":
      return true;
    case "error":
      return typeof (value as { message?: unknown }).message === "string";
    case "progress":
      return (
        typeof (value as { chapterIndex?: unknown }).chapterIndex ===
          "number" &&
        typeof (value as { chapterTotal?: unknown }).chapterTotal === "number"
      );
    case "complete":
      return (
        (value as { data?: unknown }).data instanceof Uint8Array &&
        typeof (value as { filename?: unknown }).filename === "string"
      );
    default:
      return false;
  }
}

/** 1-based chapter index for UI copy (e.g. "Chapter 2 of 5"). */
export function formatChapterProgress(
  chapterIndex: number,
  chapterTotal: number,
): string {
  return `Chapter ${chapterIndex} of ${chapterTotal}`;
}
