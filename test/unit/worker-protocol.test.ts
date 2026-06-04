import { describe, expect, it } from "vitest";

import {
  formatChapterProgress,
  isWorkerInboundMessage,
  isWorkerOutboundMessage,
} from "@/lib/convert/worker-protocol";

describe("worker protocol", () => {
  it("accepts valid inbound messages", () => {
    expect(isWorkerInboundMessage({ type: "cancel" })).toBe(true);
    expect(
      isWorkerInboundMessage({
        type: "start",
        buffer: new ArrayBuffer(8),
        filename: "novel.epub",
      }),
    ).toBe(true);
  });

  it("rejects invalid inbound messages", () => {
    expect(isWorkerInboundMessage(null)).toBe(false);
    expect(isWorkerInboundMessage({ type: "start" })).toBe(false);
    expect(
      isWorkerInboundMessage({
        type: "start",
        buffer: "not-a-buffer",
        filename: "novel.epub",
      }),
    ).toBe(false);
  });

  it("accepts valid outbound messages", () => {
    expect(isWorkerOutboundMessage({ type: "cancelled" })).toBe(true);
    expect(
      isWorkerOutboundMessage({ type: "error", message: "bad epub" }),
    ).toBe(true);
    expect(
      isWorkerOutboundMessage({
        type: "progress",
        chapterIndex: 2,
        chapterTotal: 5,
      }),
    ).toBe(true);
    expect(
      isWorkerOutboundMessage({
        type: "complete",
        data: new Uint8Array([1, 2]),
        filename: "novel-pinyin.epub",
      }),
    ).toBe(true);
  });

  it("rejects invalid outbound messages", () => {
    expect(isWorkerOutboundMessage({ type: "complete" })).toBe(false);
    expect(isWorkerOutboundMessage({ type: "progress", chapterIndex: 1 })).toBe(
      false,
    );
  });

  it("formats chapter progress for display", () => {
    expect(formatChapterProgress(12, 48)).toBe("Chapter 12 of 48");
  });
});
