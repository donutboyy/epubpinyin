import "@/lib/xml/worker-dom-polyfill";

import { convertEpub, isConversionCancelled } from "@/lib/convert/epub";
import type {
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from "@/lib/convert/worker-protocol";

let cancelRequested = false;
let running = false;

self.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
  const message = event.data;

  if (message.type === "cancel") {
    cancelRequested = true;
    return;
  }

  if (message.type !== "start") {
    return;
  }

  if (running) {
    return;
  }

  running = true;
  cancelRequested = false;
  const { buffer, filename } = message;

  void (async () => {
    try {
      const result = await convertEpub(buffer, filename, {
        onProgress(chapterIndex, chapterTotal) {
          const progress: WorkerOutboundMessage = {
            type: "progress",
            chapterIndex,
            chapterTotal,
          };
          self.postMessage(progress);
        },
        shouldCancel: () => cancelRequested,
      });

      const complete: WorkerOutboundMessage = {
        type: "complete",
        data: result.data,
        filename: result.filename,
      };
      self.postMessage(complete, { transfer: [result.data.buffer] });
    } catch (cause) {
      if (isConversionCancelled(cause)) {
        const cancelled: WorkerOutboundMessage = { type: "cancelled" };
        self.postMessage(cancelled);
        return;
      }

      const error: WorkerOutboundMessage = {
        type: "error",
        message: cause instanceof Error ? cause.message : "Conversion failed",
      };
      self.postMessage(error);
    } finally {
      running = false;
    }
  })();
};
