import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const distDir = join(process.cwd(), "dist");

async function readBuiltIfSourceFresh(
  sourceRelativePath: string,
  builtRelativePath: string,
): Promise<string | null> {
  const sourcePath = join(process.cwd(), sourceRelativePath);
  const builtPath = join(distDir, builtRelativePath);

  try {
    const [sourceStat, builtStat] = await Promise.all([
      stat(sourcePath),
      stat(builtPath),
    ]);
    if (builtStat.mtimeMs < sourceStat.mtimeMs) {
      return null;
    }
    return readFile(builtPath, "utf8");
  } catch {
    return null;
  }
}

async function requireFreshBuild(
  sourceRelativePath: string,
  builtRelativePath: string,
): Promise<string> {
  const contents = await readBuiltIfSourceFresh(
    sourceRelativePath,
    builtRelativePath,
  );
  if (contents) {
    return contents;
  }

  throw new Error(
    `dist/${builtRelativePath} is missing or older than ${sourceRelativePath}. Run npm run build before this test.`,
  );
}

describe("production build output", () => {
  it("copies SEO files into dist", async () => {
    const [robots, sitemap] = await Promise.all([
      requireFreshBuild("public/robots.txt", "robots.txt"),
      requireFreshBuild("public/sitemap.xml", "sitemap.xml"),
    ]);

    expect(robots).toContain("Sitemap:");
    expect(sitemap).toContain("<urlset");
  });

  it("copies social preview image into dist", async () => {
    await requireFreshBuild("public/og-image.png", "og-image.png");
  });

  it("keeps the landing page static and the convert route on a separate bundle", async () => {
    const [landingHtml, convertHtml, assetNames] = await Promise.all([
      requireFreshBuild("index.html", "index.html"),
      requireFreshBuild("convert/index.html", "convert/index.html"),
      readdir(join(distDir, "assets")),
    ]);

    expect(landingHtml).toContain("EPUB Pinyin Converter");
    expect(landingHtml).not.toContain("ConversionTool");

    const convertScriptMatch = convertHtml.match(/src="([^"]+\.js)"/);
    expect(convertScriptMatch).not.toBeNull();

    const convertEntry = convertScriptMatch![1].split("/").pop()!;
    expect(assetNames).toContain(convertEntry);

    const workerChunks = assetNames.filter((name) => name.includes("worker"));
    expect(workerChunks.length).toBeGreaterThan(0);

    const lazyChunks = assetNames.filter(
      (name) => name.includes("ConversionTool") || name.includes("conversion"),
    );
    expect(lazyChunks.length).toBeGreaterThan(0);
  });
});
