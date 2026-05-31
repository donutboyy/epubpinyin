import { describe, expect, it } from "vitest";
import { buildOutputFilename } from "@/lib/filename";

describe("smoke", () => {
  it("imports shared modules without error", async () => {
    const { ConversionTool } = await import("@/convert/ConversionTool");
    expect(ConversionTool).toBeTypeOf("function");
  });

  it("buildOutputFilename follows product rule", () => {
    expect(buildOutputFilename("novel.epub")).toBe("novel-pinyin.epub");
  });
});
