# ADR 0001: Initial architecture and project decisions

## Status

Accepted

## Context

Greenfield project: **EPUB Pinyin Converter** (`epubpinyin`), a website that adds tone-marked pinyin above Simplified Chinese in reflowable EPUBs. All conversion runs in the browser; no backend in v1. Product terms and scope boundaries live in [CONTEXT.md](../../CONTEXT.md).

This ADR records technical and distribution decisions made before any implementation.

---

## 1. Frontend stack and hosting

### Context

We need a website (not a native app), fast iteration, SEO for discovery, and no server runtime for conversion.

Alternatives considered: Next.js static export (heavier for a client-only tool), vanilla Vite without React (less structure for progress UI and later features).

### Decision

- **Build:** Vite + React + TypeScript
- **Deploy:** Static files only (no server runtime in v1)
- **Routes:** Static landing at `/` (crawlable HTML, meta, FAQ, privacy, GitHub link); tool at `/convert` (React SPA with lazy-loaded conversion bundle)
- **SEO:** `sitemap.xml`, `robots.txt`, and static or pre-rendered landing content—not client-only meta tags on the tool route
- **Display name:** EPUB Pinyin Converter; repository identifier `epubpinyin`

### Consequences

- Conversion logic lives in client modules and Web Workers; React handles UI state only.
- No Next.js API routes, SSR, or server actions in v1.
- Heavy dependencies (pinyin-pro, JSZip) lazy-load on `/convert`.
- Additional marketing routes can stay Vite MPA/SSG without migrating to Next.

---

## 2. Web Worker for conversion

### Context

Large source books can take tens of seconds to convert (unzip, parse XHTML, annotate, rezip). v1 requires per-chapter progress and cancel. Main-thread conversion risks UI freezes and unreliable cancel.

### Decision

Run the conversion pipeline in a **Web Worker**. Scope validation may run on the main thread before the worker starts; chapter processing, pinyin annotation, and EPUB repackaging run in the worker. The main thread handles upload UI, progress, and cancel via `postMessage`.

### Consequences

- Worker bundle includes JSZip, pinyin-pro, and DOM parsing (Vite worker entry).
- Cancel is cooperative: the worker checks a flag between chapters.
- Errors must propagate clearly from worker to UI.

---

## 3. Open-source license

### Context

Client-only tool where users may want to verify files stay local. pinyin-pro uses MIT.

Alternatives: AGPL (stronger copyleft for network services), private source.

### Decision

Publish the repository under the **MIT License**, public on GitHub (or equivalent). Landing page links to source and issue reporting.

### Consequences

- Others may fork and host variants; acceptable for a privacy-focused client-side tool.
- Dependency licenses remain compatible with MIT distribution.

---

## 4. Pinyin engine

### Decision

Use **pinyin-pro** for segmentation and readings (`pinyin()` with `type: "all"`), emitting minimal `<ruby>字<rt>zì</rt></ruby>` markup without library wrapper spans. Enable name-aware conversion and tone sandhi; tone-marked pinyin only in v1.

### Consequences

- Annotated books include injected ruby CSS (see CONTEXT.md: annotation styling).
- Skip existing ruby and standard unannotated regions per product glossary.

---

## Related documents

- [CONTEXT.md](../../CONTEXT.md) — product glossary and v1 scope boundaries
