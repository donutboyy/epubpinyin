export const RUBY_CSS_FILENAME = "epubpinyin-ruby.css";
export const RUBY_CSS_ID = "epubpinyin-ruby";

export const RUBY_CSS = `/* EPUB Pinyin Converter — ruby pronunciation styling */
ruby rt {
  font-size: 0.55em;
  font-weight: normal;
  line-height: 1;
  text-align: center;
  letter-spacing: 0;
}
`;

export function rubyCssZipPath(opfDir: string): string {
  return opfDir ? `${opfDir}/${RUBY_CSS_FILENAME}` : RUBY_CSS_FILENAME;
}

export function rubyCssLinkTag(): string {
  return `<link rel="stylesheet" type="text/css" href="${RUBY_CSS_FILENAME}"/>`;
}

/** Inserts the ruby stylesheet link into chapter head if missing. */
export function injectRubyCssLink(chapterHtml: string): string {
  if (chapterHtml.includes(RUBY_CSS_FILENAME)) {
    return chapterHtml;
  }

  const link = rubyCssLinkTag();
  const headClose = chapterHtml.match(/<\/head>/i);
  if (headClose && headClose.index !== undefined) {
    return (
      chapterHtml.slice(0, headClose.index) +
      `  ${link}\n` +
      chapterHtml.slice(headClose.index)
    );
  }

  const htmlOpen = chapterHtml.match(/<html[^>]*>/i);
  if (htmlOpen && htmlOpen.index !== undefined) {
    const insertAt = htmlOpen.index + htmlOpen[0].length;
    return (
      chapterHtml.slice(0, insertAt) +
      `\n<head>\n  ${link}\n</head>` +
      chapterHtml.slice(insertAt)
    );
  }

  return chapterHtml;
}
