import JSZip from "jszip";

const EPUB_MIMETYPE = "application/epub+zip";

/** Builds an EPUB zip with mimetype stored first and uncompressed. */
export async function buildEpubZip(
  entries: Map<string, Uint8Array | string>,
): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("mimetype", EPUB_MIMETYPE, { compression: "STORE" });

  for (const [path, content] of entries) {
    if (path === "mimetype") {
      continue;
    }
    zip.file(path, content);
  }

  return zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });
}

/** Reads an existing EPUB zip into a path → content map (excluding mimetype). */
export async function readEpubEntries(
  data: ArrayBuffer | Uint8Array,
): Promise<Map<string, Uint8Array>> {
  const zip = await JSZip.loadAsync(data);
  const entries = new Map<string, Uint8Array>();

  for (const [path, file] of Object.entries(zip.files)) {
    if (file.dir) {
      continue;
    }
    entries.set(path, await file.async("uint8array"));
  }

  return entries;
}

export function decodeText(bytes: Uint8Array): string {
  return new TextDecoder("utf-8").decode(bytes);
}

export function encodeText(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** Asserts EPUB packaging rules on raw zip bytes. */
export function assertEpubMimetypeFirst(data: Uint8Array): void {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  if (view.getUint32(0, true) !== 0x04034b50) {
    throw new Error("ZIP local file header not found at start of archive");
  }

  const nameLength = view.getUint16(26, true);
  const extraLength = view.getUint16(28, true);
  const name = new TextDecoder().decode(data.slice(30, 30 + nameLength));

  if (name !== "mimetype") {
    throw new Error(`First zip entry must be mimetype, got ${name}`);
  }

  const compressionMethod = view.getUint16(8, true);
  if (compressionMethod !== 0) {
    throw new Error("mimetype entry must be stored uncompressed");
  }

  const dataOffset = 30 + nameLength + extraLength;
  const mimetypeBytes = data.slice(dataOffset, dataOffset + 20);
  const mimetype = new TextDecoder().decode(mimetypeBytes).trim();

  if (mimetype !== EPUB_MIMETYPE) {
    throw new Error(`Unexpected mimetype content: ${mimetype}`);
  }
}
