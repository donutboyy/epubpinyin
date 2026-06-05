import { describe, expect, it } from "vitest";

import {
  dataTransferHasDroppedFiles,
  extractEpubFileFromDataTransfer,
  isAcceptedEpubFile,
} from "@/convert/epub-file";

function makeFile(name: string, type: string): File {
  return new File([new Uint8Array([0])], name, { type });
}

describe("isAcceptedEpubFile", () => {
  it("accepts .epub extension regardless of MIME", () => {
    expect(isAcceptedEpubFile(makeFile("novel.epub", ""))).toBe(true);
    expect(isAcceptedEpubFile(makeFile("NOVEL.EPUB", ""))).toBe(true);
  });

  it("accepts epub MIME types", () => {
    expect(
      isAcceptedEpubFile(makeFile("download", "application/epub+zip")),
    ).toBe(true);
  });

  it("rejects non-epub files", () => {
    expect(isAcceptedEpubFile(makeFile("notes.txt", "text/plain"))).toBe(false);
    expect(isAcceptedEpubFile(makeFile("book.zip", "application/zip"))).toBe(
      false,
    );
  });
});

describe("extractEpubFileFromDataTransfer", () => {
  it("returns the first accepted file from files list", () => {
    const transfer = new DataTransfer();
    transfer.items.add(makeFile("notes.txt", "text/plain"));
    transfer.items.add(makeFile("novel.epub", "application/epub+zip"));

    expect(extractEpubFileFromDataTransfer(transfer)?.name).toBe("novel.epub");
  });

  it("returns null when no accepted file is present", () => {
    const transfer = new DataTransfer();
    transfer.items.add(makeFile("cover.png", "image/png"));
    expect(extractEpubFileFromDataTransfer(transfer)).toBeNull();
  });

  it("checks items when files list has no accepted epub", () => {
    const epub = makeFile("novel.epub", "application/epub+zip");
    const transfer = {
      files: [makeFile("notes.txt", "text/plain")],
      items: [
        {
          kind: "file",
          getAsFile: () => epub,
        },
      ],
    } as unknown as DataTransfer;

    expect(extractEpubFileFromDataTransfer(transfer)?.name).toBe("novel.epub");
  });
});

describe("dataTransferHasDroppedFiles", () => {
  it("returns true when files were dropped", () => {
    const transfer = new DataTransfer();
    transfer.items.add(makeFile("notes.txt", "text/plain"));
    expect(dataTransferHasDroppedFiles(transfer)).toBe(true);
  });

  it("returns false for an empty transfer", () => {
    expect(dataTransferHasDroppedFiles(new DataTransfer())).toBe(false);
  });
});
