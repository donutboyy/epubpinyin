/**
 * Elements whose subtrees are never annotated.
 * @see CONTEXT.md — Unannotated regions
 */
export const SKIP_ANNOTATION_TAGS = new Set([
  "ruby",
  "script",
  "style",
  "code",
  "pre",
  "svg",
  "math",
]);

export function shouldSkipElement(tagName: string): boolean {
  return SKIP_ANNOTATION_TAGS.has(tagName.toLowerCase());
}
