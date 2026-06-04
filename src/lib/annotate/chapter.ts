import { preserveXhtmlEnvelope } from "@/lib/xml/serialize";

import { buildAnnotatedSegmentHtml } from "./segment-html";
import { shouldSkipElement } from "./skip-tags";

const CHINESE_RE = /\p{Script=Han}/u;

function containsChinese(text: string): boolean {
  return CHINESE_RE.test(text);
}

function annotateTextSegment(
  document: Document,
  text: string,
): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const wrapper = document.createElement("div");
  wrapper.innerHTML = buildAnnotatedSegmentHtml(text);

  while (wrapper.firstChild) {
    fragment.appendChild(wrapper.firstChild);
  }

  return fragment;
}

function annotateTextNode(textNode: Text): void {
  const text = textNode.textContent ?? "";
  if (!containsChinese(text)) {
    return;
  }

  const parent = textNode.parentNode;
  if (!parent) {
    return;
  }

  const document = textNode.ownerDocument;
  const fragment = annotateTextSegment(document, text);
  parent.replaceChild(fragment, textNode);
}

function walk(node: Node): void {
  if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as Element;
    if (shouldSkipElement(element.tagName)) {
      return;
    }
  }

  const children = Array.from(node.childNodes);
  for (const child of children) {
    if (child.nodeType === Node.TEXT_NODE) {
      annotateTextNode(child as Text);
      continue;
    }

    walk(child);
  }
}

/**
 * Adds minimal ruby pronunciation markup to plain Chinese text in an XHTML chapter.
 * Skips existing ruby, script, style, code, pre, svg, and math subtrees; attribute
 * values (e.g. image alt text) are never annotated.
 */
export function annotateChapterHtml(chapterHtml: string): string {
  const document = new DOMParser().parseFromString(
    chapterHtml,
    "application/xhtml+xml",
  );

  const parserError = document.querySelector("parsererror");
  if (parserError) {
    throw new Error("Chapter XHTML is not well-formed");
  }

  const body = document.querySelector("body");
  if (!body) {
    throw new Error("Chapter XHTML has no body element");
  }

  walk(body);

  const serialized = new XMLSerializer().serializeToString(document);
  return preserveXhtmlEnvelope(chapterHtml, serialized);
}
