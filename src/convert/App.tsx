import { lazy, Suspense } from "react";

const ConversionTool = lazy(() =>
  import("./ConversionTool").then((module) => ({
    default: module.ConversionTool,
  })),
);

export function App() {
  return (
    <div className="convert-app">
      <header className="convert-header">
        <p className="eyebrow">
          <a href={import.meta.env.BASE_URL}>EPUB Pinyin Converter</a>
        </p>
        <h1>Convert EPUB</h1>
      </header>

      <Suspense fallback={<p className="loading">Loading conversion tool…</p>}>
        <ConversionTool />
      </Suspense>
    </div>
  );
}
