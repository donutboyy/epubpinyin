/** Serializes a DOM document while preserving the original XML declaration. */
export function serializeXmlDocument(
  originalXml: string,
  document: Document,
): string {
  const prolog =
    originalXml.match(/^<\?xml[^?]*\?>\s*/)?.[0] ??
    '<?xml version="1.0" encoding="UTF-8"?>\n';

  let serialized = new XMLSerializer().serializeToString(document);
  serialized = serialized.replace(/^<\?xml[^?]*\?>\s*/i, "");

  return prolog + serialized;
}

/** Preserves XML prolog and DOCTYPE from the source XHTML envelope. */
export function preserveXhtmlEnvelope(
  originalHtml: string,
  serializedHtml: string,
): string {
  const prolog = originalHtml.match(/^<\?xml[^?]*\?>\s*/)?.[0] ?? "";
  const doctype = originalHtml.match(/<!DOCTYPE[^>]*>\s*/i)?.[0] ?? "";

  const body = serializedHtml
    .replace(/^<\?xml[^?]*\?>\s*/i, "")
    .replace(/<!DOCTYPE[^>]*>\s*/i, "");

  return prolog + doctype + body;
}
