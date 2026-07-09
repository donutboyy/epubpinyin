# EPUB Pinyin Converter

Add tone-marked pinyin above each Chinese character in reflowable EPUB files. Runs entirely in your browser—files are never uploaded to a server.

**Status:** v1 complete. Full-book conversion in a Web Worker with per-chapter progress, cancel, pre-upload scope validation, and convert UI with drag-and-drop (`convert.html`). Landing page (FAQ, privacy, GitHub links) at `/`. Deployed to [GitHub Pages](https://donutboyy.github.io/epubpinyin/).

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

## Deploy

Production deploys to **GitHub Pages** at [https://donutboyy.github.io/epubpinyin/](https://donutboyy.github.io/epubpinyin/) via `.github/workflows/deploy.yml` on pushes to `main`.

First-time setup in the GitHub repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Local production preview:

```bash
VITE_BASE_PATH=/epubpinyin/ npm run build
npx vite preview
```

## What it does

1. Upload a Chinese EPUB (reflowable, Simplified text).
2. The browser checks scope (valid EPUB, reflowable, no DRM, size, Traditional %), then annotates spine chapters in a Web Worker using [pinyin-pro](https://pinyin-pro.cn/en/), with chapter-level progress and cancel.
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

## Stack

- Vite, React, TypeScript
- JSZip + pinyin-pro in a Web Worker (conversion pipeline)
- Static hosting on GitHub Pages (landing at `/`, tool at `convert.html`)

See [docs/implementation-plan.md](docs/implementation-plan.md) for build order and testing strategy, [docs/adr/0001-initial-architecture.md](docs/adr/0001-initial-architecture.md) for architecture decisions, and [CONTEXT.md](CONTEXT.md) for product terminology.

## License

MIT
