import { describe, expect, it } from "vitest";

describe("smoke", () => {
  it("imports shared modules without error", async () => {
    const { ConversionTool } = await import("@/convert/ConversionTool");
    const { convertEpubSpike } = await import("@/lib/convert/spike");
    expect(ConversionTool).toBeTypeOf("function");
    expect(convertEpubSpike).toBeTypeOf("function");
  });
});
