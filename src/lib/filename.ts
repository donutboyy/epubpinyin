/**
 * Builds the annotated book download filename from the source book name.
 * @see CONTEXT.md — Output filename
 */
export function buildOutputFilename(sourceFilename: string): string {
  const trimmed = sourceFilename.trim();
  if (!trimmed) {
    return "book-pinyin.epub";
  }

  if (trimmed.toLowerCase().endsWith(".epub")) {
    const base = trimmed.slice(0, -".epub".length);
    return `${base}-pinyin.epub`;
  }

  return `${trimmed}-pinyin.epub`;
}
