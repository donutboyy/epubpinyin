export const REJECTED_DROP_MESSAGE =
  "Please drop an EPUB file (.epub).";

const EPUB_EXTENSIONS = [".epub"];

const EPUB_MIME_TYPES = new Set([
  "application/epub+zip",
  "application/epub",
]);

export function isAcceptedEpubFile(file: File): boolean {
  const name = file.name.toLowerCase();
  if (EPUB_EXTENSIONS.some((ext) => name.endsWith(ext))) {
    return true;
  }
  const type = file.type.toLowerCase();
  return type !== "" && EPUB_MIME_TYPES.has(type);
}

export function extractEpubFileFromDataTransfer(
  transfer: DataTransfer,
): File | null {
  if (transfer.files.length > 0) {
    for (const file of transfer.files) {
      if (isAcceptedEpubFile(file)) {
        return file;
      }
    }
    return null;
  }

  for (const item of transfer.items) {
    if (item.kind !== "file") {
      continue;
    }
    const file = item.getAsFile();
    if (file && isAcceptedEpubFile(file)) {
      return file;
    }
  }

  return null;
}

export function dataTransferHasDroppedFiles(transfer: DataTransfer): boolean {
  if (transfer.files.length > 0) {
    return true;
  }

  for (const item of transfer.items) {
    if (item.kind === "file") {
      return true;
    }
  }

  return false;
}
