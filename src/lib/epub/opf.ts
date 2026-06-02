export interface ManifestItem {
  id: string;
  href: string;
  mediaType: string;
  properties?: string;
}

const ANNOTATABLE_MEDIA_TYPES = new Set(["application/xhtml+xml", "text/html"]);

export interface EpubPackage {
  opfPath: string;
  opfDir: string;
  manifest: Map<string, ManifestItem>;
  spine: string[];
}

function resolvePath(baseDir: string, href: string): string {
  const baseParts = baseDir ? baseDir.split("/").filter(Boolean) : [];
  const hrefParts = href.split("/").filter(Boolean);

  for (const part of hrefParts) {
    if (part === "..") {
      baseParts.pop();
    } else if (part !== ".") {
      baseParts.push(part);
    }
  }

  return baseParts.join("/");
}

function parseManifest(document: Document): Map<string, ManifestItem> {
  const manifest = new Map<string, ManifestItem>();

  for (const item of document.querySelectorAll("manifest > item")) {
    const id = item.getAttribute("id");
    const href = item.getAttribute("href");
    const mediaType =
      item.getAttribute("media-type") ?? item.getAttribute("mediaType");

    if (!id || !href || !mediaType) {
      continue;
    }

    manifest.set(id, {
      id,
      href,
      mediaType,
      properties: item.getAttribute("properties") ?? undefined,
    });
  }

  return manifest;
}

function resolveManifestPath(pkg: EpubPackage, item: ManifestItem): string {
  return resolvePath(pkg.opfDir, item.href);
}

/** True when a manifest item is an XHTML body document safe to annotate. */
export function isAnnotatableSpineItem(item: ManifestItem): boolean {
  if (!ANNOTATABLE_MEDIA_TYPES.has(item.mediaType)) {
    return false;
  }

  const properties = item.properties?.split(/\s+/) ?? [];
  if (properties.includes("nav")) {
    return false;
  }

  return true;
}

/**
 * Spine-ordered zip paths for chapters that should receive pinyin annotation.
 * Skips nav documents, NCX, images, and other non-body manifest items.
 */
export function getAnnotatableSpinePaths(pkg: EpubPackage): string[] {
  const paths: string[] = [];
  const seen = new Set<string>();

  for (const idref of pkg.spine) {
    const item = pkg.manifest.get(idref);
    if (!item) {
      throw new Error(`Spine references missing manifest item: ${idref}`);
    }
    if (!isAnnotatableSpineItem(item)) {
      continue;
    }

    const path = resolveManifestPath(pkg, item);
    if (seen.has(path)) {
      continue;
    }
    seen.add(path);
    paths.push(path);
  }

  return paths;
}

function parseSpine(document: Document): string[] {
  const spine: string[] = [];

  for (const itemref of document.querySelectorAll("spine > itemref")) {
    const idref = itemref.getAttribute("idref");
    if (idref) {
      spine.push(idref);
    }
  }

  return spine;
}

export function parseOpf(opfPath: string, opfXml: string): EpubPackage {
  const document = new DOMParser().parseFromString(opfXml, "application/xml");
  const parserError = document.querySelector("parsererror");
  if (parserError) {
    throw new Error(`Invalid OPF at ${opfPath}`);
  }

  const opfDir = opfPath.includes("/")
    ? opfPath.slice(0, opfPath.lastIndexOf("/"))
    : "";

  return {
    opfPath,
    opfDir,
    manifest: parseManifest(document),
    spine: parseSpine(document),
  };
}

export function findOpfPath(containerXml: string): string {
  const document = new DOMParser().parseFromString(
    containerXml,
    "application/xml",
  );
  const rootfile = document.querySelector("rootfile");
  const fullPath = rootfile?.getAttribute("full-path");

  if (!fullPath) {
    throw new Error("container.xml has no rootfile full-path");
  }

  return fullPath;
}
