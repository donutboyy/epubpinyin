import type { EpubPackage } from "@/lib/epub/opf";

/** True when OPF metadata or manifest indicates fixed-layout (pre-paginated). */
export function isFixedLayoutEpub(opfXml: string, pkg: EpubPackage): boolean {
  if (isFixedLayoutOpfXml(opfXml)) {
    return true;
  }

  for (const item of pkg.manifest.values()) {
    const properties = item.properties?.split(/\s+/) ?? [];
    if (
      properties.some(
        (p) =>
          p === "rendition:layout-pre-paginated" ||
          p.includes("layout-pre-paginated"),
      )
    ) {
      return true;
    }
  }

  return false;
}

export function isFixedLayoutOpfXml(opfXml: string): boolean {
  const xml = opfXml.toLowerCase();
  if (xml.includes("rendition:layout-pre-paginated")) {
    return true;
  }
  if (/rendition:layout["\s>][^<]*pre-paginated/.test(xml)) {
    return true;
  }
  if (
    /property=["']rendition:layout["'][^>]*content=["']pre-paginated/.test(xml)
  ) {
    return true;
  }
  if (/name=["']fixed-layout["'][^>]*content=["']true/.test(xml)) {
    return true;
  }
  return false;
}
