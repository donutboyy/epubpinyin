import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { SITE_OG_IMAGE_URL, SITE_URL } from "@/site";

const publicDir = join(process.cwd(), "public");

describe("sitemap.xml", () => {
  it("lists the landing page at the canonical site URL", async () => {
    const xml = await readFile(join(publicDir, "sitemap.xml"), "utf8");

    expect(xml).toContain("<urlset");
    expect(xml).toContain(`<loc>${SITE_URL}</loc>`);
    expect(xml).not.toContain("convert.html");
  });
});

describe("robots.txt", () => {
  it("allows crawlers and points to the sitemap", async () => {
    const robots = await readFile(join(publicDir, "robots.txt"), "utf8");

    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain(`Sitemap: ${SITE_URL}sitemap.xml`);
  });
});

describe("site constants", () => {
  it("exposes the social preview image at the domain root", () => {
    expect(SITE_OG_IMAGE_URL).toBe("https://epubpinyin.com/og-image.png");
  });
});
