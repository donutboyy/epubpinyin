# Implementation plan

Build order for v1 of **EPUB Pinyin Converter**, aligned with [CONTEXT.md](../CONTEXT.md) and [ADR 0001](adr/0001-initial-architecture.md).

Tests use **Vitest** (same toolchain as Vite). Prefer **unit tests** for pure logic; add **fixture EPUBs** only where integration adds real signal. Skip UI snapshot tests and full browser E2E in v1—they are brittle for little gain on a client-only tool.

## Current progress

| Phase                        | Status   | Notes                                                                        |
| ---------------------------- | -------- | ---------------------------------------------------------------------------- |
| 0 Scaffold                   | **Done** | Vite + React, `/` and `/convert`, Vitest smoke                               |
| 1 Spike                      | **Done** | Single-chapter pipeline, fixtures, annotation tests                          |
| 2 Full book                  | **Done** | All spine chapters, multi-chapter integration tests                          |
| 3 Worker + progress + cancel | **Done** | `epub.worker.ts`, protocol, `/convert` progress UI                           |
| 4 Scope validation           | **Done** | Pre-worker gate; all rejection reasons tested; rights.xml heuristic hardened |
| 5 Annotation correctness     | **Done** | Extended skip regions, idempotence, name/sandhi spot tests, alt-text policy  |
| 6 Convert UI                 | **Done** | DnD + file picker; reducer tests; validation UI message contract             |
| 7 Landing + trust content    | **Done** | FAQ, privacy, GitHub/issues links, landing content test                      |
| 8 SEO + deploy               | **Done** | robots.txt, sitemap, meta, GitHub Pages deploy workflow                      |

---

## Phase 0 — Scaffold

**Status: done.**

**Goal:** Runnable dev environment, two routes, empty shells.

1. Vite + React + TypeScript; strict TS, basic lint if desired.
2. Multi-page layout: static `/` (landing HTML) and `/convert` (React entry).
3. Lazy-load conversion route (worker + `JSZip` + `pinyin-pro` not loaded on `/`).
4. MIT license file; `dev`, `build`, `preview` scripts.

### Tests

| What                                      | Type  | Why                                           |
| ----------------------------------------- | ----- | --------------------------------------------- |
| Vitest + `@vitest/coverage-v8` (optional) | Setup | One command runs all tests in CI later        |
| Smoke: import app modules without throw   | Unit  | Catches broken path aliases / TS config early |

**Done when:** `npm run dev` serves both routes; `npm test` passes (even if only smoke).

---

## Phase 1 — Core pipeline spike

**Status: done.**

**Goal:** One annotated chapter → downloadable EPUB. Main thread is fine for the spike; worker comes in Phase 3.

| Step | What                                                                                   |
| ---- | -------------------------------------------------------------------------------------- |
| 1.1  | Unzip EPUB with JSZip                                                                  |
| 1.2  | Parse OPF + spine                                                                      |
| 1.3  | Read one spine XHTML chapter                                                           |
| 1.4  | Annotate with pinyin-pro `pinyin()` + minimal `<ruby>` (tone marks, name mode, sandhi) |
| 1.5  | Skip existing `<ruby>`, `<script>`, `<style>`                                          |
| 1.6  | Inject dedicated ruby CSS                                                              |
| 1.7  | Write chapter back + rezip                                                             |
| 1.8  | Download `{basename}-pinyin.epub`                                                      |

Keep a small hand-made **test EPUB** (1 chapter, Simplified prose) under `test/fixtures/`.

### Tests

| What                                                   | Type        | Why                                  |
| ------------------------------------------------------ | ----------- | ------------------------------------ |
| Output filename: `novel.epub` → `novel-pinyin.epub`    | Unit        | Product rule; trivial to break       |
| Annotate plain Chinese → minimal `<ruby>` with `<rt>`  | Unit        | Core output shape; no wrapper spans  |
| Existing `<ruby>` left unchanged                       | Unit        | `Existing annotation` in CONTEXT     |
| `<script>` / `<style>` content unchanged               | Unit        | `Unannotated regions`                |
| Injected CSS present in output zip                     | Integration | Fixture in → zip out; one happy path |
| Repacked EPUB has valid `mimetype` first, uncompressed | Integration | Common EPUB packaging mistake        |

**Done when:** Manual e-reader check on fixture + `npm test` covers annotation and one end-to-end zip assertion.

(Spine loop, worker, and basic convert UI landed in Phases 2–3; validation remains Phase 4.)

---

## Phase 2 — Full book conversion

**Status: done.**

**Goal:** All spine text documents; assets copied unchanged.

2.1 Loop spine in order; annotate each XHTML body document.  
2.2 Copy images, fonts, NCX/nav unchanged.  
2.3 Register injected CSS in OPF manifest.  
2.4 Preserve container structure (`META-INF/container.xml`, etc.).

### Tests

| What                                         | Type               | Why                                  |
| -------------------------------------------- | ------------------ | ------------------------------------ |
| Spine order preserved in output              | Integration        | Multi-chapter fixture (2–3 chapters) |
| Non-spine assets byte-identical              | Integration        | Catches accidental re-encode         |
| OPF lists injected stylesheet                | Unit / integration | Reader must find CSS                 |
| Unlisted spine items skipped (e.g. nav-only) | Unit               | OPF parsing edge cases               |

**Done when:** Full fixture book converts; tests assert chapter count and manifest entry.

---

## Phase 3 — Web Worker + progress + cancel

**Status: done.**

**Goal:** Responsive UI; chapter-granularity progress; cooperative cancel.

3.1 Move pipeline into Vite worker entry.  
3.2 `postMessage` protocol: `progress`, `complete`, `error`, `cancelled`.  
3.3 Progress payload: chapter index + total.  
3.4 Cancel flag checked between pipeline steps (after unzip, between chapters, before repack).  
3.5 Main thread: upload, progress, cancel, download.

### Tests

| What                                                       | Type        | Why                                               |
| ---------------------------------------------------------- | ----------- | ------------------------------------------------- |
| Message types and payload shapes                           | Unit        | `worker-protocol.test.ts`                         |
| Outbound dispatch (`progress`, `complete`, `cancelled`, …) | Unit        | `worker-message-handler.test.ts`                  |
| Cancel after chapter _N_ / before repack → no full result  | Integration | `convert-progress.test.ts` on `convertEpub` hooks |
| Progress events count matches spine length                 | Integration | `convert-progress.test.ts`                        |

Extract protocol types and handlers into testable modules (don't test `postMessage` wiring only through React). Real `Worker` wiring is thin; hooks + dispatcher are the tested contract.

**Done when:** UI responsive on large book; protocol tests pass without a browser.

---

## Phase 4 — Scope validation

**Status: done.**

**Goal:** Hard stop before worker with **one specific reason** per failure.

Run on main thread before worker starts:

| Check                            | Result                |
| -------------------------------- | --------------------- |
| Invalid / not EPUB               | Hard stop             |
| Fixed-layout                     | Hard stop             |
| DRM / encryption                 | Hard stop             |
| File size > 100 MB               | Hard stop             |
| File size > 50 MB                | Warning, may continue |
| Traditional > 5% in spine sample | Hard stop             |

### Tests

| What                                                   | Type        | Why                             |
| ------------------------------------------------------ | ----------- | ------------------------------- |
| Each rejection reason maps to exactly one user message | Unit        | Product requirement             |
| Size: 49 MB ok, 51 MB warn, 101 MB stop                | Unit        | Boundary table                  |
| Traditional detection at 5% threshold                  | Unit        | Pure function on sample strings |
| Fixed-layout OPF/metadata detection                    | Unit        | Small XML snippets as fixtures  |
| Valid fixture passes validation                        | Integration | Happy path gate                 |
| Traditional over 5% in spine sample                    | Unit        | `validateEpubScope` inline EPUB |
| File size > 100 MB                                     | Unit        | `validateEpubFile` (size only)  |
| Benign vs structured `rights.xml`                      | Unit        | Avoid DRM false positives       |

Build **minimal invalid fixtures** (or inline OPF/XML strings) rather than large binary EPUBs where possible.

**Known v1 cost:** validation and conversion each call `readEpubEntries` on success (main thread + worker). Revisit if large-book UX needs it.

**Done when:** Every out-of-scope case has a test; in-scope fixture reaches conversion. _(Met in `validation.test.ts`: invalid, fixed-layout, DRM, traditional, `tooLarge` via `validateEpubFile`, minimal happy path.)_

---

## Phase 5 — Annotation correctness

**Status: done.**

**Goal:** Safe markup; expanded skip regions; no double-wrap.

5.1 Extend skips: `code`, `pre`, `svg`, `math`; decide alt-text policy and document it.  
5.2 Prefer structured DOM walk over whole-file regex.  
5.3 Verify no double ruby.  
5.4 Spot-check name + sandhi (document expected readings in test names).

### Tests

| What                                             | Type | Why                                         |
| ------------------------------------------------ | ---- | ------------------------------------------- |
| Each unannotated tag type preserves inner text   | Unit | Table-driven HTML snippets                  |
| Mixed paragraph: prose annotated, code block not | Unit | Realistic chapter fragment                  |
| No nested / duplicate `<ruby>` on re-run         | Unit | Idempotence-ish guard                       |
| Output XHTML well-formed (parseable DOM)         | Unit | `DOMParser` + `parseFromString` error check |
| Name/sandhi spot cases (few)                     | Unit | Lock expected pinyin-pro behavior           |

**Skip:** exhaustive polyphone corpus; pinyin-pro owns that.

**Done when:** Skip table fully covered; no parser errors on fixture chapters.

---

## Phase 6 — Convert UI

**Status: done.** Drag-and-drop, file picker, full state flow, size warning, error panel, download; `conversion-ui-state` reducer + UI message tests.

**Goal:** Usable `/convert` page.

6.1 Drag-and-drop + file picker.  
6.2 States: idle → validating → converting → done / error / cancelled.  
6.3 Size warning (50 MB).  
6.4 Single-reason error panel.  
6.5 Download on success.

### Tests

| What                                   | Type | Why                                        |
| -------------------------------------- | ---- | ------------------------------------------ |
| State reducer / hook transitions       | Unit | idle → error, converting → cancelled, etc. |
| Validation errors surface correct copy | Unit | Wire validation module to UI messages      |

**Skip in v1:** Playwright/Cypress E2E, React component snapshots, file-input automation in CI.

**Done when:** State logic tested; manual QA on upload flow.

---

## Phase 7 — Landing + trust content

**Status: done.** FAQ (scope and limits), privacy, GitHub + issues links, in-page nav; `landing.test.ts`.

**Goal:** Static product site per CONTEXT (`Product site`).

- How it works, FAQ, privacy, GitHub/issues link, link to `/convert`.

### Tests

| What                                                 | Type        | Why                             |
| ---------------------------------------------------- | ----------- | ------------------------------- |
| Optional: build output contains key strings / routes | Build check | Cheap regression on static HTML |

**Skip:** visual regression, SEO scoring tools in CI.

**Done when:** Content complete; build succeeds.

---

## Phase 8 — SEO + deploy

**Status: done.** `public/robots.txt`, `public/sitemap.xml`, landing OG/canonical meta, favicon, GitHub Pages deploy workflow (`.github/workflows/deploy.yml`), build-output smoke tests.

8.1 `robots.txt`, `sitemap.xml`.  
8.2 Landing meta title/description (static, not client-only on `/convert`).  
8.3 Static host deploy.  
8.4 Smoke production build + lazy chunks.

### Tests

| What                                           | Type | Why                              |
| ---------------------------------------------- | ---- | -------------------------------- |
| `npm run build` in CI                          | CI   | Catches deploy breakages         |
| `npm test` in CI                               | CI   | Full unit/integration suite      |
| Sitemap lists `/` (and `/convert` if included) | Unit | Trivial parser on generated file |

**Done when:** CI green on push; production preview works.

---

## Test layout (suggested)

```
test/
  fixtures/
    minimal.epub          # 1 chapter, Simplified
    multi-chapter.epub    # 2–3 chapters + image
  unit/
    filename.test.ts
    validation.test.ts          # Phase 4
    conversion-ui-state.test.ts # Phase 6
    validation-ui.test.ts       # Phase 6
    epub-file.test.ts           # Phase 6
    landing.test.ts             # Phase 7
    annotate.test.ts
    worker-protocol.test.ts
    worker-message-handler.test.ts
    convert-epub.test.ts
    opf.test.ts
    path.test.ts
  integration/
    convert-epub.test.ts
    convert-progress.test.ts
```

- **Unit tests:** fast, no I/O or tiny strings/XML only.
- **Integration tests:** read fixture EPUBs from disk; keep fixtures **small** (< 50 KB).
- **Manual only:** e-reader display, reader compatibility matrix.

---

## Suggested PR sequence

1. Scaffold + Vitest smoke
2. Spike + annotation unit tests + one integration test
3. Full spine + multi-chapter integration tests
4. Worker + protocol tests
5. Validation unit/integration tests
6. Convert UI state tests + manual QA
7. Landing + CI (build + test)

---

## Out of v1 (no tests planned yet)

Chapter preview, batch conversion, Traditional Chinese, fixed-layout, custom word lists, tone-number output, e-reader compatibility list, browser E2E.

---

## Dependency graph

```mermaid
flowchart TD
  A[Phase 0: Scaffold + Vitest] --> B[Phase 1: Spike + core tests]
  B --> C[Phase 2: Full book + integration tests]
  C --> D[Phase 3: Worker + protocol tests]
  D --> E[Phase 4: Validation tests]
  B --> F[Phase 5: Annotation edge tests]
  F --> C
  D --> G[Phase 6: UI state tests]
  E --> G
  G --> H[Phase 7–8: Landing + CI]
```

**Critical path:** spike → full book → worker → validation → UI → deploy. Tests land **in the same PR as the behavior they cover**, not in a separate hardening pass.
