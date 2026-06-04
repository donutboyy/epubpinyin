/** True when the EPUB archive indicates encryption / DRM. */
export function hasDrmProtection(entries: Map<string, Uint8Array>): boolean {
  if (entries.has("META-INF/encryption.xml")) {
    return true;
  }

  const rights = entries.get("META-INF/rights.xml");
  if (rights && rightsXmlIndicatesEncryption(rights)) {
    return true;
  }

  return false;
}

/** True when rights.xml contains structured encryption/DRM markers (not plain prose). */
export function rightsXmlIndicatesEncryption(bytes: Uint8Array): boolean {
  const text = new TextDecoder("utf-8").decode(bytes);

  if (/<(?:[\w.-]+:)?encrypted\b/i.test(text)) {
    return true;
  }

  if (/<encryption(?:\s|>)/i.test(text)) {
    return true;
  }

  if (/\bencrypted\s*=\s*["'](?:true|yes|1)["']/i.test(text)) {
    return true;
  }

  return false;
}
