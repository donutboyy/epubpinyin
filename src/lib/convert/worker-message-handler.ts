import { isWorkerOutboundMessage } from "@/lib/convert/worker-protocol";
import type { WorkerOutboundMessage } from "@/lib/convert/worker-protocol";

export type WorkerOutboundAction =
  | {
      kind: "progress";
      chapterIndex: number;
      chapterTotal: number;
    }
  | { kind: "complete"; data: Uint8Array; filename: string }
  | { kind: "cancelled" }
  | { kind: "error"; message: string }
  | { kind: "ignore" };

export function dispatchWorkerOutboundMessage(
  data: unknown,
): WorkerOutboundAction {
  if (!isWorkerOutboundMessage(data)) {
    return { kind: "ignore" };
  }

  const message: WorkerOutboundMessage = data;
  switch (message.type) {
    case "progress":
      return {
        kind: "progress",
        chapterIndex: message.chapterIndex,
        chapterTotal: message.chapterTotal,
      };
    case "complete":
      return {
        kind: "complete",
        data: message.data,
        filename: message.filename,
      };
    case "cancelled":
      return { kind: "cancelled" };
    case "error":
      return { kind: "error", message: message.message };
    default: {
      const _exhaustive: never = message;
      return _exhaustive;
    }
  }
}
