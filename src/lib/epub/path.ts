/** Relative zip path from one file to another (POSIX-style, for EPUB hrefs). */
export function relativeZipPath(fromFile: string, toFile: string): string {
  const fromDir = fromFile.includes("/")
    ? fromFile.slice(0, fromFile.lastIndexOf("/"))
    : "";
  const toDir = toFile.includes("/")
    ? toFile.slice(0, toFile.lastIndexOf("/"))
    : "";
  const toName = toFile.includes("/")
    ? toFile.slice(toFile.lastIndexOf("/") + 1)
    : toFile;

  const fromParts = fromDir ? fromDir.split("/") : [];
  const toParts = toDir ? toDir.split("/") : [];

  let common = 0;
  while (
    common < fromParts.length &&
    common < toParts.length &&
    fromParts[common] === toParts[common]
  ) {
    common += 1;
  }

  const ups = fromParts.length - common;
  const segments = [
    ...Array.from({ length: ups }, () => ".."),
    ...toParts.slice(common),
    toName,
  ];

  return segments.join("/");
}
