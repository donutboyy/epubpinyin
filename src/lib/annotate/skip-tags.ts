/** Elements whose subtrees are never annotated. */
export const SKIP_ANNOTATION_TAGS = new Set(["ruby", "script", "style"]);

export function shouldSkipElement(tagName: string): boolean {
  return SKIP_ANNOTATION_TAGS.has(tagName.toLowerCase());
}
