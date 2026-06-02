import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildMinimalEpub } from "../test/helpers/minimal-epub";
import { buildMultiChapterEpub } from "../test/helpers/multi-chapter-epub";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(__dirname, "../test/fixtures");

await mkdir(fixturesDir, { recursive: true });

const minimal = await buildMinimalEpub();
const minimalPath = join(fixturesDir, "minimal.epub");
await writeFile(minimalPath, minimal);
console.log(`Wrote ${minimalPath} (${minimal.byteLength} bytes)`);

const multi = await buildMultiChapterEpub();
const multiPath = join(fixturesDir, "multi-chapter.epub");
await writeFile(multiPath, multi);
console.log(`Wrote ${multiPath} (${multi.byteLength} bytes)`);
