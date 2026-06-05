import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { buildEpubZip, encodeText } from "@/lib/epub/repack";
import {
  hasDrmProtection,
  rightsXmlIndicatesEncryption,
} from "@/lib/validation/drm";
import { isFixedLayoutOpfXml } from "@/lib/validation/fixed-layout";
import {
  messageForReason,
  SIZE_WARNING_MESSAGE,
} from "@/lib/validation/messages";
import type { ValidationReason } from "@/lib/validation/reasons";
import { checkFileSize } from "@/lib/validation/size";
import {
  exceedsTraditionalThreshold,
  traditionalRatioInText,
} from "@/lib/validation/traditional";
import { validateEpubFile, validateEpubScope } from "@/lib/validation/validate";

const MB = 1024 * 1024;
const minimalFixturePath = join(process.cwd(), "test/fixtures/minimal.epub");

function fileWithReportedSize(
  data: Uint8Array,
  reportedSize: number,
  name: string,
): File {
  const file = new File([data], name, { type: "application/epub+zip" });
  Object.defineProperty(file, "size", {
    value: reportedSize,
    configurable: true,
  });
  return file;
}

async function minimalValidEpubEntries(
  chapterHtml: string,
): Promise<Map<string, Uint8Array>> {
  return new Map<string, Uint8Array>([
    [
      "META-INF/container.xml",
      encodeText(`<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`),
    ],
    [
      "OEBPS/content.opf",
      encodeText(`<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`),
    ],
    [
      "OEBPS/chapter.xhtml",
      encodeText(
        `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>${chapterHtml}</p></body></html>`,
      ),
    ],
  ]);
}

const REASONS: ValidationReason[] = [
  "invalidFile",
  "fixedLayout",
  "drm",
  "tooLarge",
  "traditional",
];

describe("validation messages", () => {
  it("maps each reason to exactly one user-facing message", () => {
    const messages = REASONS.map((reason) => messageForReason(reason));
    expect(new Set(messages).size).toBe(REASONS.length);
    for (const reason of REASONS) {
      expect(messageForReason(reason)).toBeTruthy();
    }
  });
});

describe("checkFileSize", () => {
  it("allows 49 MB without warning", () => {
    expect(checkFileSize(49 * MB)).toEqual({ ok: true });
  });

  it("warns at 51 MB", () => {
    expect(checkFileSize(51 * MB)).toEqual({
      ok: true,
      warning: SIZE_WARNING_MESSAGE,
    });
  });

  it("rejects 101 MB", () => {
    expect(checkFileSize(101 * MB)).toEqual({ ok: false, reason: "tooLarge" });
  });
});

describe("traditionalRatioInText", () => {
  it("allows at most 5% traditional markers", () => {
    const simplified = "你".repeat(96);
    const borderline = simplified + "國語書學";
    expect(traditionalRatioInText(borderline).ratio).toBeLessThanOrEqual(0.05);
    expect(exceedsTraditionalThreshold(borderline)).toBe(false);

    const over = simplified + "國".repeat(6);
    expect(traditionalRatioInText(over).ratio).toBeGreaterThan(0.05);
    expect(exceedsTraditionalThreshold(over)).toBe(true);
  });
});

describe("isFixedLayoutOpfXml", () => {
  it("detects pre-paginated rendition metadata", () => {
    const opf = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata>
    <meta property="rendition:layout">pre-paginated</meta>
  </metadata>
</package>`;
    expect(isFixedLayoutOpfXml(opf)).toBe(true);
  });

  it("allows reflowable metadata", () => {
    const opf = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata>
    <meta property="rendition:layout">reflowable</meta>
  </metadata>
</package>`;
    expect(isFixedLayoutOpfXml(opf)).toBe(false);
  });
});

describe("hasDrmProtection", () => {
  it("detects META-INF/encryption.xml", () => {
    const entries = new Map<string, Uint8Array>([
      ["META-INF/encryption.xml", encodeText("<encryption/>")],
    ]);
    expect(hasDrmProtection(entries)).toBe(true);
  });

  it("ignores rights.xml prose that mentions encryption in passing", () => {
    const rights = encodeText(
      "<rights><license>This publication is not encrypted.</license></rights>",
    );
    expect(rightsXmlIndicatesEncryption(rights)).toBe(false);
    expect(
      hasDrmProtection(
        new Map<string, Uint8Array>([["META-INF/rights.xml", rights]]),
      ),
    ).toBe(false);
  });

  it("detects structured encryption markers in rights.xml", () => {
    const rights = encodeText("<rights><Encrypted>true</Encrypted></rights>");
    expect(rightsXmlIndicatesEncryption(rights)).toBe(true);
    expect(
      hasDrmProtection(
        new Map<string, Uint8Array>([["META-INF/rights.xml", rights]]),
      ),
    ).toBe(true);
  });
});

describe("validateEpubScope", () => {
  it("passes the minimal fixture", async () => {
    const buffer = await readFile(minimalFixturePath);
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    );
    const result = await validateEpubScope({
      buffer: arrayBuffer,
      filename: "minimal.epub",
      fileSize: arrayBuffer.byteLength,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.filename).toBe("minimal.epub");
      expect(result.warning).toBeUndefined();
    }
  });

  it("rejects invalid zip bytes", async () => {
    const buffer = new TextEncoder().encode("not an epub").buffer;
    const result = await validateEpubScope({
      buffer,
      filename: "bad.epub",
      fileSize: buffer.byteLength,
    });

    expect(result).toEqual({
      ok: false,
      reason: "invalidFile",
      message: messageForReason("invalidFile"),
    });
  });

  it("rejects fixed-layout OPF", async () => {
    const entries = new Map<string, Uint8Array>([
      [
        "META-INF/container.xml",
        encodeText(`<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`),
      ],
      [
        "OEBPS/content.opf",
        encodeText(`<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata>
    <meta property="rendition:layout">pre-paginated</meta>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`),
      ],
      [
        "OEBPS/chapter.xhtml",
        encodeText(
          '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>你好</p></body></html>',
        ),
      ],
    ]);

    const data = await buildEpubZip(entries);
    const buffer = data.buffer.slice(
      data.byteOffset,
      data.byteOffset + data.byteLength,
    );

    const result = await validateEpubScope({
      buffer,
      filename: "fixed.epub",
      fileSize: buffer.byteLength,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("fixedLayout");
    }
  });

  it("rejects DRM-protected archives", async () => {
    const entries = new Map<string, Uint8Array>([
      [
        "META-INF/container.xml",
        encodeText(`<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`),
      ],
      ["META-INF/encryption.xml", encodeText("<encryption/>")],
      [
        "OEBPS/content.opf",
        encodeText(`<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`),
      ],
      [
        "OEBPS/chapter.xhtml",
        encodeText(
          '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>你好</p></body></html>',
        ),
      ],
    ]);

    const data = await buildEpubZip(entries);
    const buffer = data.buffer.slice(
      data.byteOffset,
      data.byteOffset + data.byteLength,
    );

    const result = await validateEpubScope({
      buffer,
      filename: "drm.epub",
      fileSize: buffer.byteLength,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("drm");
    }
  });

  it("rejects mostly Traditional Chinese in spine sample", async () => {
    const traditionalBody = "你".repeat(90) + "國".repeat(10);
    const entries = await minimalValidEpubEntries(traditionalBody);
    const data = await buildEpubZip(entries);
    const buffer = data.buffer.slice(
      data.byteOffset,
      data.byteOffset + data.byteLength,
    );

    const result = await validateEpubScope({
      buffer,
      filename: "traditional.epub",
      fileSize: buffer.byteLength,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("traditional");
    }
  });

  it("rejects reported fileSize over 100 MB before unpacking", async () => {
    const buffer = new TextEncoder().encode("not an epub").buffer;

    const result = await validateEpubScope({
      buffer,
      filename: "huge.epub",
      fileSize: 101 * MB,
    });

    expect(result).toEqual({
      ok: false,
      reason: "tooLarge",
      message: messageForReason("tooLarge"),
    });
  });

  it("returns size warning when fileSize is over 50 MB", async () => {
    const buffer = await readFile(minimalFixturePath);
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    );

    const result = await validateEpubScope({
      buffer: arrayBuffer,
      filename: "large.epub",
      fileSize: 51 * MB,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warning).toBe(SIZE_WARNING_MESSAGE);
    }
  });
});

describe("validateEpubFile", () => {
  it("rejects reported size over 100 MB without unpacking", async () => {
    const buffer = await readFile(minimalFixturePath);
    const file = fileWithReportedSize(buffer, 101 * MB, "huge.epub");

    const result = await validateEpubFile(file);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("tooLarge");
      expect(result.message).toBe(messageForReason("tooLarge"));
    }
  });

  it("warns at 51 MB and passes scope checks", async () => {
    const buffer = await readFile(minimalFixturePath);
    const file = fileWithReportedSize(buffer, 51 * MB, "large.epub");

    const result = await validateEpubFile(file);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warning).toBe(SIZE_WARNING_MESSAGE);
      expect(result.filename).toBe("large.epub");
    }
  });

  it("throws when signal is already aborted", async () => {
    const buffer = await readFile(minimalFixturePath);
    const file = new File([buffer], "minimal.epub", {
      type: "application/epub+zip",
    });
    const controller = new AbortController();
    controller.abort();

    await expect(
      validateEpubFile(file, { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
