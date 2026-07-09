import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const landingPath = join(process.cwd(), "index.html");
const convertPath = join(process.cwd(), "convert/index.html");
const distLandingPath = join(process.cwd(), "dist/index.html");

async function readDistLandingIfFresh(): Promise<string | null> {
  try {
    const [sourceStat, distStat] = await Promise.all([
      stat(landingPath),
      stat(distLandingPath),
    ]);
    if (distStat.mtimeMs < sourceStat.mtimeMs) {
      return null;
    }
    return readFile(distLandingPath, "utf8");
  } catch {
    return null;
  }
}

async function readDistLandingForBuildCheck(): Promise<string> {
  const html = await readDistLandingIfFresh();
  if (html) {
    return html;
  }

  throw new Error(
    "dist/index.html is missing or older than index.html. Run npm run build before this test.",
  );
}

describe("landing page content", () => {
  it("includes how it works, FAQ, privacy, and convert link", async () => {
    const html = await readFile(landingPath, "utf8");

    expect(html).toContain('id="how-it-works"');
    expect(html).toContain('id="faq"');
    expect(html).toContain('id="privacy"');
    expect(html).toContain('href="convert/"');
    expect(html).toContain("Open conversion tool");
  });

  it("links to the GitHub repository and issue tracker", async () => {
    const html = await readFile(landingPath, "utf8");

    expect(html).toContain("https://github.com/donutboyy/epubpinyin");
    expect(html).toContain("https://github.com/donutboyy/epubpinyin/issues");
    expect(html).toContain("Report an issue");
  });

  it("includes canonical and Open Graph meta tags", async () => {
    const html = await readFile(landingPath, "utf8");

    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:description"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain("og-image.png");
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain("summary_large_image");
    expect(html).toContain('rel="icon"');
    expect(html).toContain('class="skip-link"');
    expect(html).toContain('id="main"');
  });

  it("documents key v1 scope limits in the FAQ", async () => {
    const html = await readFile(landingPath, "utf8");

    expect(html).toContain("Fixed-layout");
    expect(html).toContain("DRM");
    expect(html).toContain("100&nbsp;MB");
    expect(html).toContain("50&nbsp;MB");
    expect(html).toContain("Traditional Chinese");
    expect(html).toContain("Local conversion");
    expect(html).toContain("community-tested list");
  });
});

describe("landing build output", () => {
  it("preserves key routes and strings in dist after build", async () => {
    const html = await readDistLandingForBuildCheck();

    expect(html).toContain('id="faq"');
    expect(html).toContain("EPUB Pinyin Converter");
    expect(html).toContain('href="convert/"');
    expect(html).toContain("https://github.com/donutboyy/epubpinyin/issues");
  });

  it("includes a meta description on the convert page", async () => {
    const html = await readFile(convertPath, "utf8");
    expect(html).toContain('name="description"');
    expect(html).toContain("Runs locally in your browser");
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="robots"');
    expect(html).toContain("noindex");
  });
});
