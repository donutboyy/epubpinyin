export interface ManifestItem {
  id: string;
  href: string;
  mediaType: string;
}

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

    manifest.set(id, { id, href, mediaType });
  }

  return manifest;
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

export function getSpineChapterPath(
  pkg: EpubPackage,
  spineIndex = 0,
): string | null {
  const idref = pkg.spine[spineIndex];
  if (!idref) {
    return null;
  }

  const item = pkg.manifest.get(idref);
  if (!item) {
    return null;
  }

  return resolvePath(pkg.opfDir, item.href);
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
