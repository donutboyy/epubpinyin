import { describe, expect, it } from "vitest";

import { dispatchWorkerOutboundMessage } from "@/lib/convert/worker-message-handler";

describe("dispatchWorkerOutboundMessage", () => {
  it("ignores invalid payloads", () => {
    expect(dispatchWorkerOutboundMessage(null)).toEqual({ kind: "ignore" });
    expect(dispatchWorkerOutboundMessage({ type: "bogus" })).toEqual({
      kind: "ignore",
    });
  });

  it("maps progress messages", () => {
    expect(
      dispatchWorkerOutboundMessage({
        type: "progress",
        chapterIndex: 2,
        chapterTotal: 5,
      }),
    ).toEqual({
      kind: "progress",
      chapterIndex: 2,
      chapterTotal: 5,
    });
  });

  it("maps complete messages", () => {
    const data = new Uint8Array([1, 2, 3]);
    expect(
      dispatchWorkerOutboundMessage({
        type: "complete",
        data,
        filename: "novel-pinyin.epub",
      }),
    ).toEqual({
      kind: "complete",
      data,
      filename: "novel-pinyin.epub",
    });
  });

  it("maps cancelled and error messages", () => {
    expect(dispatchWorkerOutboundMessage({ type: "cancelled" })).toEqual({
      kind: "cancelled",
    });
    expect(
      dispatchWorkerOutboundMessage({
        type: "error",
        message: "bad epub",
      }),
    ).toEqual({
      kind: "error",
      message: "bad epub",
    });
  });
});
