import {
  ConversionCancelledError,
  type EpubConversionResult,
} from "@/lib/convert/epub";
import { dispatchWorkerOutboundMessage } from "@/lib/convert/worker-message-handler";
import type { WorkerInboundMessage } from "@/lib/convert/worker-protocol";

export interface RunConversionCallbacks {
  onProgress?: (chapterIndex: number, chapterTotal: number) => void;
}

export interface RunConversionHandle {
  promise: Promise<EpubConversionResult>;
  cancel: () => void;
}

export function runConversion(
  buffer: ArrayBuffer,
  filename: string,
  callbacks: RunConversionCallbacks = {},
): RunConversionHandle {
  const worker = new Worker(new URL("./epub.worker.ts", import.meta.url), {
    type: "module",
  });

  let settled = false;

  const promise = new Promise<EpubConversionResult>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent) => {
      const action = dispatchWorkerOutboundMessage(event.data);

      switch (action.kind) {
        case "progress":
          callbacks.onProgress?.(action.chapterIndex, action.chapterTotal);
          break;
        case "complete":
          settled = true;
          worker.terminate();
          resolve({ data: action.data, filename: action.filename });
          break;
        case "cancelled":
          settled = true;
          worker.terminate();
          reject(new ConversionCancelledError());
          break;
        case "error":
          settled = true;
          worker.terminate();
          reject(new Error(action.message));
          break;
        case "ignore":
          break;
        default: {
          const _exhaustive: never = action;
          return _exhaustive;
        }
      }
    };

    worker.onerror = (event: ErrorEvent) => {
      if (settled) {
        return;
      }
      settled = true;
      worker.terminate();
      const detail = event.message || "Conversion worker failed";
      const location =
        event.filename !== "" ? ` (${event.filename}:${event.lineno})` : "";
      reject(new Error(`${detail}${location}`));
    };

    const start: WorkerInboundMessage = { type: "start", buffer, filename };
    worker.postMessage(start, { transfer: [buffer] });
  });

  return {
    promise,
    cancel: () => {
      if (!settled) {
        worker.postMessage({ type: "cancel" } satisfies WorkerInboundMessage);
      }
    },
  };
}
