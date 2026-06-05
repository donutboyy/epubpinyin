/**
 * Installs DOM APIs for environments without native DOMParser (Web Workers).
 * No-op when globals are already present (main thread, Vitest happy-dom).
 */
import {
  DOMParser as LinkedomDOMParser,
  Document,
  DocumentFragment,
  Element,
  Node as LinkedomNode,
  Text,
} from "linkedom/worker";

const DOCUMENT_NODE = 9;

class WorkerXMLSerializer {
  serializeToString(node: globalThis.Node): string {
    if (node.nodeType === DOCUMENT_NODE) {
      const document = node as unknown as Document & {
        toString(): string;
        documentElement: Element | null;
      };
      if (typeof document.toString === "function") {
        return document.toString();
      }
      return document.documentElement?.outerHTML ?? "";
    }

    const element = node as unknown as Element;
    if (typeof element.outerHTML === "string") {
      return element.outerHTML;
    }

    return node.textContent ?? "";
  }
}

let installed = false;

export function installWorkerDom(): void {
  if (installed) {
    return;
  }

  if (typeof globalThis.DOMParser === "undefined") {
    globalThis.DOMParser =
      LinkedomDOMParser as unknown as typeof globalThis.DOMParser;
  }

  if (typeof globalThis.XMLSerializer === "undefined") {
    globalThis.XMLSerializer =
      WorkerXMLSerializer as unknown as typeof globalThis.XMLSerializer;
  }

  if (typeof globalThis.Node === "undefined") {
    globalThis.Node = LinkedomNode as unknown as typeof globalThis.Node;
  }

  if (typeof globalThis.Document === "undefined") {
    globalThis.Document = Document as unknown as typeof globalThis.Document;
  }

  if (typeof globalThis.DocumentFragment === "undefined") {
    globalThis.DocumentFragment =
      DocumentFragment as unknown as typeof globalThis.DocumentFragment;
  }

  if (typeof globalThis.Element === "undefined") {
    globalThis.Element = Element as unknown as typeof globalThis.Element;
  }

  if (typeof globalThis.Text === "undefined") {
    globalThis.Text = Text as unknown as typeof globalThis.Text;
  }

  installed = true;
}

/** Reset install guard for tests that simulate a worker global scope. */
export function resetWorkerDomInstallForTests(): void {
  installed = false;
}
