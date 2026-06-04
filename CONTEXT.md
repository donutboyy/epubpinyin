# Context

Glossary for the EPUB pinyin conversion product.

## Terms

### Source book

The EPUB file the user uploads. It contains Chinese text to be annotated.

### Annotated book

The EPUB file the product produces: same structure as the source book, with pronunciation shown above each Chinese character.

### Supported book

A **source book** that is reflowable (text reflows to screen size; body text is HTML in the spine). Picture books, comics, and other fixed-layout books are out of scope for the first version.

### Local conversion

The annotated book is produced entirely on the user's device. The source book is not transmitted to or stored on any server.

### Supported text

Body text written in Simplified Chinese. Traditional Chinese books and text are out of scope for the first version.

### Scope validation

Checks run on the main thread before the conversion worker starts. If the source book or its text is out of scope, conversion does not run and the user sees one specific reason (for example: fixed-layout, DRM, traditional text, or invalid file).

Validation unpacks the EPUB once; a successful upload unpacks it again in the worker (known v1 cost for large files).

**DRM** is inferred from `META-INF/encryption.xml` or structured encryption markers in `META-INF/rights.xml` (not from casual prose such as “not encrypted”).

**Traditional text** is detected heuristically: a sample of spine body text is scanned, and characters that match a static list of common Traditional forms are counted. Conversion is allowed when those markers make up at most 5% of Chinese characters in the sample; above that threshold, validation fails. Books using Traditional forms outside the list may pass incorrectly; Simplified books with many marker characters (names, mixed editions) may fail incorrectly.

### Size limits

Before conversion, the product checks source book file size. Above 50 MB the user sees a warning but may continue; above 100 MB conversion does not start. Limits may be revised if implementation allows larger in-browser processing.

### Pronunciation format

The reading shown above each character. The first version uses tone-marked pinyin only (syllables with diacritics). Tone numbers and toneless spellings are out of scope for the first version.

### Existing annotation

Pronunciation markup already present in the source book (`ruby` and related tags). The first version leaves these regions unchanged and only adds new annotations to plain Chinese text elsewhere.

### Name-aware conversion

Conversion applies name-aware pronunciation rules for surnames and name-like readings (in addition to standard segmentation and tone sandhi). Users cannot supply a custom word list in the first version.

### Conversion progress

During local conversion, the user sees progress at chapter granularity (for example, “Chapter 12 of 48”) and can cancel an in-flight conversion.

### Chapter preview

Rendering a sample chapter in the browser before download. Out of scope for the first version; planned for a later release.

### Batch conversion

Converting multiple source books in one session without repeating the full upload flow for each file. Out of scope for the first version; planned for a later release.

### Unannotated regions

Parts of a chapter that receive no new pronunciation markup: existing annotation, scripts, styles, code blocks (`code`, `pre`), and embedded graphics or formulas (`svg`, `math`). Body prose outside these regions is annotated.

**Alt text and attributes:** Only text nodes under `body` are candidates for new ruby. Attribute values (including `alt` on images, `title`, `aria-label`, and similar) are left unchanged even when they contain Chinese.

### Spine chapters

Conversion walks the OPF spine in order and annotates each manifest item that is an XHTML body document (`application/xhtml+xml` or `text/html`), skipping navigation documents (`properties` includes `nav`), images, and other non-text spine entries. The same chapter file is annotated at most once even if the spine lists it multiple times. Auxiliary spine entries marked `linear="no"` are still annotated in v1 if they are XHTML body documents.

### Text encoding

Chapter and package XML are read and written as UTF-8. Source books that declare another encoding in the XML prolog are not transcoded in v1.

### Annotation styling

The annotated book includes a dedicated stylesheet so pronunciation text appears smaller and readable above each character. The first version adds this stylesheet without merging into the publisher's existing styles.

### Output filename

The annotated book downloads with the source book's basename plus a `-pinyin` suffix before the `.epub` extension (for example, `novel-pinyin.epub`). The user does not rename the file in the product UI in the first version.

### Reader compatibility

The product does not guarantee display on any specific e-reader or app. Annotated books target standard reflowable EPUB readers; results may vary by device. A tested reader list may be added later with community help.

### Product site

The public website includes a landing page (how it works, link to the conversion tool), an FAQ covering scope and limits, a privacy statement describing local conversion, a link to the open-source repository, and a way to report issues.

### Product name

The public display name is **EPUB Pinyin Converter**. The repository and package identifier is **epubpinyin**.
