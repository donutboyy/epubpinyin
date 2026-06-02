import { describe, expect, it } from "vitest";

describe("smoke", () => {
  it("imports shared modules without error", async () => {
    const { ConversionTool } = await import("@/convert/ConversionTool");
    const { convertEpub } = await import("@/lib/convert/epub");
    expect(ConversionTool).toBeTypeOf("function");
    expect(convertEpub).toBeTypeOf("function");
  });
});
