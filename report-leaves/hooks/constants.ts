// ── Leaves: what counts as a report ─────────────────────────────────────────

/** A turn-final answer at least this long is a report. */
export const REPORT_MIN_CHARS = 700
/** A turn-final answer with a markdown heading counts from this length. */
export const REPORT_MIN_CHARS_WITH_HEADING = 200
/** Leaves kept per session; the oldest drop first. */
export const MAX_LEAVES = 500
/** Bytes per transcript read when rebuilding leaves: the engine's 4 MiB cap. */
export const TRANSCRIPT_READ_CHUNK_BYTES = 4 * 1024 * 1024
/** Longest leaf title shown in the band. */
export const TITLE_MAX_CHARS = 48

// ── Leaves: band and keys ───────────────────────────────────────────────────

/**
 * Engine keybinding actions the band's prev/next Buttons borrow. These
 * actions only have an engine handler while the diff view is open, so in the
 * transcript the chord the person bound to them presses our Buttons instead.
 * Bound in ~/.claude/keybindings.json (ctrl+pageup / ctrl+pagedown).
 */
export const PREV_LEAF_ACTION = 'app:diffFileListUp'
export const NEXT_LEAF_ACTION = 'app:diffFileListDown'

export const BAND_KEY_PREV = 'leaf-prev'
export const BAND_KEY_NEXT = 'leaf-next'
export const BAND_KEY_LEAF_PREFIX = 'leaf-'

export const GLYPH_LEAF = '◇'
export const GLYPH_LEAF_CURRENT = '◆'
export const GLYPH_PREV = '‹'
export const GLYPH_NEXT = '›'

/** Columns the band reserves for its arrows, counter and title. */
export const BAND_RESERVED_COLUMNS = 24

/** Marker drawn above each report in the transcript. */
export const LEAF_MARKER_LABEL = 'leaf'
