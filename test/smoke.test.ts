import { describe, expect, it } from "vitest";

describe("smoke", () => {
  it("imports shared modules without error", async () => {
    const { ConversionTool } = await import("@/convert/ConversionTool");
    const { convertEpub } = await import("@/lib/convert/epub");
    const { runConversion } = await import("@/lib/convert/run-conversion");
    const { dispatchWorkerOutboundMessage } =
      await import("@/lib/convert/worker-message-handler");
    const protocol = await import("@/lib/convert/worker-protocol");
    const { validateEpubFile } = await import("@/lib/validation/validate");
    expect(ConversionTool).toBeTypeOf("function");
    expect(validateEpubFile).toBeTypeOf("function");
    expect(convertEpub).toBeTypeOf("function");
    expect(runConversion).toBeTypeOf("function");
    expect(dispatchWorkerOutboundMessage).toBeTypeOf("function");
    expect(protocol.formatChapterProgress).toBeTypeOf("function");
  });
});
