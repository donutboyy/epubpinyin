/** Warn and allow continue above this size. */
export const SIZE_WARN_BYTES = 50 * 1024 * 1024;

/** Hard stop above this size. */
export const SIZE_LIMIT_BYTES = 100 * 1024 * 1024;

/** Fail when traditional markers exceed this fraction of CJK characters. */
export const TRADITIONAL_THRESHOLD = 0.05;

/** Max annotatable chapters to sample for Traditional detection. */
export const TRADITIONAL_SAMPLE_MAX_CHAPTERS = 5;

/** Stop sampling after this many CJK characters. */
export const TRADITIONAL_SAMPLE_MAX_CHARS = 20_000;
