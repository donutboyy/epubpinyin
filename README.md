# EPUB Pinyin Converter

Add tone-marked pinyin above each Chinese character in reflowable EPUB files. Runs entirely in your browser—files are never uploaded to a server.

**Status:** Annotates all spine body chapters (multi-chapter fixture tests).

## Development

```bash
npm install
npm run dev          # landing at /, tool at /convert.html
npm test
npm run lint
npm run format:check
npm run build
npm run check        # format + lint + test + build
```

## What it does

1. Upload a Chinese EPUB (reflowable, Simplified text).
2. The browser validates the file and adds pinyin annotations using [pinyin-pro](https://pinyin-pro.cn/en/).
3. Download `{original-name}-pinyin.epub` and open it in your e-reader.

## v1 scope

**Supported**

- Reflowable EPUBs with Simplified Chinese body text
- Tone-marked pinyin (e.g. syllables with diacritics)
- Name-aware readings and tone sandhi
- Per-chapter progress and cancel

**Not supported (yet)**

- Fixed-layout books (comics, picture books)
- DRM-protected EPUBs
- Mostly Traditional Chinese text
- Files over 100 MB (warn at 50 MB)
- Batch conversion, in-browser preview, custom word lists
- Non-UTF-8 chapter encodings (v1 assumes UTF-8; see [CONTEXT.md](CONTEXT.md))

Reader display varies by device; no compatibility guarantees in v1.

## Planned stack

- Vite, React, TypeScript
- JSZip + pinyin-pro in a Web Worker
- Static hosting (landing at `/`, tool at `/convert`)

See [docs/implementation-plan.md](docs/implementation-plan.md) for build order and testing strategy, [docs/adr/0001-initial-architecture.md](docs/adr/0001-initial-architecture.md) for architecture decisions, and [CONTEXT.md](CONTEXT.md) for product terminology.

## License

MIT
