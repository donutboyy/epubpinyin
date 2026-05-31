import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildMinimalEpub } from "../test/helpers/minimal-epub";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturePath = join(__dirname, "../test/fixtures/minimal.epub");

const data = await buildMinimalEpub();
await mkdir(dirname(fixturePath), { recursive: true });
await writeFile(fixturePath, data);
console.log(`Wrote ${fixturePath} (${data.byteLength} bytes)`);
