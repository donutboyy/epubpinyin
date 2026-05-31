import { serializeXmlDocument } from "@/lib/xml/serialize";

export interface ManifestEntry {
  id: string;
  href: string;
  mediaType: string;
  properties?: string;
}

function manifestHasItem(
  document: Document,
  id: string,
  href: string,
): boolean {
  for (const item of document.querySelectorAll("manifest > item")) {
    if (item.getAttribute("id") === id || item.getAttribute("href") === href) {
      return true;
    }
  }

  return false;
}

/** Adds a manifest item to the OPF when it is not already declared. */
export function registerManifestItem(
  opfXml: string,
  entry: ManifestEntry,
): string {
  const document = new DOMParser().parseFromString(opfXml, "application/xml");
  const parserError = document.querySelector("parsererror");
  if (parserError) {
    throw new Error("Invalid OPF while registering manifest item");
  }

  if (manifestHasItem(document, entry.id, entry.href)) {
    return opfXml;
  }

  const manifest = document.querySelector("manifest");
  if (!manifest) {
    throw new Error("OPF has no manifest element");
  }

  const item = document.createElement("item");
  item.setAttribute("id", entry.id);
  item.setAttribute("href", entry.href);
  item.setAttribute("media-type", entry.mediaType);
  if (entry.properties) {
    item.setAttribute("properties", entry.properties);
  }

  manifest.appendChild(item);

  return serializeXmlDocument(opfXml, document);
}
