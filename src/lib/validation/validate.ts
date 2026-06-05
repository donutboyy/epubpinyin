import {
  findOpfPath,
  getAnnotatableSpinePaths,
  parseOpf,
  type EpubPackage,
} from "@/lib/epub/opf";
import { decodeText, readEpubEntries } from "@/lib/epub/repack";
import { hasDrmProtection } from "@/lib/validation/drm";
import { isFixedLayoutEpub } from "@/lib/validation/fixed-layout";
import { messageForReason } from "@/lib/validation/messages";
import type { ValidationReason } from "@/lib/validation/reasons";
import { collectSpineSampleText } from "@/lib/validation/sample-text";
import { checkFileSize } from "@/lib/validation/size";
import { exceedsTraditionalThreshold } from "@/lib/validation/traditional";

export interface ValidateEpubInput {
  buffer: ArrayBuffer;
  filename: string;
  /** Reported byte length (e.g. `File.size`); enforced before unpacking. */
  fileSize: number;
  signal?: AbortSignal;
}

export interface ValidateEpubFileOptions {
  signal?: AbortSignal;
}

export interface ValidationFailure {
  ok: false;
  reason: ValidationReason;
  message: string;
}

export interface ValidationSuccess {
  ok: true;
  buffer: ArrayBuffer;
  filename: string;
  warning?: string;
}

export type ValidationResult = ValidationFailure | ValidationSuccess;

function fail(reason: ValidationReason): ValidationFailure {
  return { ok: false, reason, message: messageForReason(reason) };
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Validation aborted", "AbortError");
  }
}

export async function validateEpubScope(
  input: ValidateEpubInput,
): Promise<ValidationResult> {
  throwIfAborted(input.signal);

  const sizeCheck = checkFileSize(input.fileSize);
  if (!sizeCheck.ok && sizeCheck.reason) {
    return fail(sizeCheck.reason);
  }

  let entries: Map<string, Uint8Array>;
  try {
    entries = await readEpubEntries(input.buffer);
  } catch {
    return fail("invalidFile");
  }

  throwIfAborted(input.signal);

  const containerBytes = entries.get("META-INF/container.xml");
  if (!containerBytes) {
    return fail("invalidFile");
  }

  let opfPath: string;
  try {
    opfPath = findOpfPath(decodeText(containerBytes));
  } catch {
    return fail("invalidFile");
  }

  const opfBytes = entries.get(opfPath);
  if (!opfBytes) {
    return fail("invalidFile");
  }

  const opfXml = decodeText(opfBytes);
  let pkg: EpubPackage;
  try {
    pkg = parseOpf(opfPath, opfXml);
  } catch {
    return fail("invalidFile");
  }

  throwIfAborted(input.signal);

  if (hasDrmProtection(entries)) {
    return fail("drm");
  }

  if (isFixedLayoutEpub(opfXml, pkg)) {
    return fail("fixedLayout");
  }

  const chapterPaths = getAnnotatableSpinePaths(pkg);
  if (chapterPaths.length === 0) {
    return fail("invalidFile");
  }

  const sampleText = collectSpineSampleText(pkg, entries);
  throwIfAborted(input.signal);

  if (exceedsTraditionalThreshold(sampleText)) {
    return fail("traditional");
  }

  return {
    ok: true,
    buffer: input.buffer,
    filename: input.filename,
    warning: sizeCheck.warning,
  };
}

export async function validateEpubFile(
  file: File,
  options: ValidateEpubFileOptions = {},
): Promise<ValidationResult> {
  throwIfAborted(options.signal);

  const sizeCheck = checkFileSize(file.size);
  if (!sizeCheck.ok && sizeCheck.reason) {
    return fail(sizeCheck.reason);
  }

  const buffer = await file.arrayBuffer();
  throwIfAborted(options.signal);

  return validateEpubScope({
    buffer,
    filename: file.name,
    fileSize: file.size,
    signal: options.signal,
  });
}
