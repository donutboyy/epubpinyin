import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { convertEpub, ConversionCancelledError } from "@/lib/convert/epub";

const multiFixturePath = join(
  process.cwd(),
  "test/fixtures/multi-chapter.epub",
);

describe("convertEpub progress and cancel", () => {
  it("emits one progress event per annotatable spine chapter", async () => {
    const source = await readFile(multiFixturePath);
    const progress: Array<{ chapterIndex: number; chapterTotal: number }> = [];

    await convertEpub(source, "multi-chapter.epub", {
      onProgress(chapterIndex, chapterTotal) {
        progress.push({ chapterIndex, chapterTotal });
      },
    });

    expect(progress).toEqual([
      { chapterIndex: 1, chapterTotal: 3 },
      { chapterIndex: 2, chapterTotal: 3 },
      { chapterIndex: 3, chapterTotal: 3 },
    ]);
  });

  it("cancels after unzip before any chapter progress", async () => {
    const source = await readFile(multiFixturePath);
    const progress: number[] = [];

    await expect(
      convertEpub(source, "multi-chapter.epub", {
        onProgress(chapterIndex) {
          progress.push(chapterIndex);
        },
        shouldCancel: () => true,
      }),
    ).rejects.toBeInstanceOf(ConversionCancelledError);

    expect(progress).toEqual([]);
  });

  it("cancels after all chapters before repackaging", async () => {
    const source = await readFile(multiFixturePath);
    let chapterCount = 0;

    await expect(
      convertEpub(source, "multi-chapter.epub", {
        onProgress() {
          chapterCount += 1;
        },
        shouldCancel: () => chapterCount >= 3,
      }),
    ).rejects.toBeInstanceOf(ConversionCancelledError);

    expect(chapterCount).toBe(3);
  });

  it("stops cooperatively after the requested chapter without completing", async () => {
    const source = await readFile(multiFixturePath);
    let lastProgress = 0;

    await expect(
      convertEpub(source, "multi-chapter.epub", {
        onProgress(chapterIndex) {
          lastProgress = chapterIndex;
        },
        shouldCancel: () => lastProgress >= 2,
      }),
    ).rejects.toBeInstanceOf(ConversionCancelledError);

    expect(lastProgress).toBe(2);
  });
});
