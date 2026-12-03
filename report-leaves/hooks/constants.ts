import type { MarkKind } from '../types'

// ── Leaves: what counts as a report ─────────────────────────────────────────

/** A turn-final answer at least this long is a report. */
export const REPORT_MIN_CHARS = 700
/** A turn-final answer with a markdown heading counts from this length. */
export const REPORT_MIN_CHARS_WITH_HEADING = 200

// ── Marks: what the band keeps ──────────────────────────────────────────────

/** Marks (leaves and inputs together) kept per session; the oldest drop first. */
export const MAX_MARKS = 1000
/** Reports whose markdown is kept in memory for the copy button; the oldest drop first. */
export const MAX_REPORT_MARKDOWN_ENTRIES = 500
/** Bytes per transcript read: the engine's 4 MiB cap. */
export const TRANSCRIPT_READ_CHUNK_BYTES = 4 * 1024 * 1024
/** Longest mark title shown in the band. */
export const TITLE_MAX_CHARS = 48
/** The title of an input with no text (an image alone). */
export const INPUT_TITLE_WITHOUT_TEXT = '(no text)'

// ── Band: modes ─────────────────────────────────────────────────────────────

/** The band's mode on a session's first draw. */
export const DEFAULT_MODE: MarkKind = 'leaf'

/**
 * Each mode's glyph, drawn as the band's mode button. A mod cannot set how
 * wide a terminal draws a glyph; it only picks glyphs and lays out around
 * them. 🍃 is a default-emoji code point, two columns everywhere. ✏️ is U+270F
 * plus VS16: Claude Code lays it out as two columns and current Windows
 * Terminal draws it in two, but a terminal that draws it in one would shift
 * what follows it on the row by a column. The band ends the row with a blank
 * after the button so that shift lands on a blank, not on text.
 */
export const MODE_GLYPHS: Readonly<Record<MarkKind, string>> = {
  leaf: '🍃',
  input: '✏️',
}

/** Each mode's notch glyphs, so a mode swap visibly swaps the timeline. */
export const NOTCH_GLYPHS: Readonly<Record<MarkKind, { readonly mark: string; readonly current: string }>> = {
  leaf: { mark: '◇', current: '◆' },
  input: { mark: '○', current: '●' },
}

/** Drawn dim between two notches, so they read as one timeline. */
export const NOTCH_CONNECTOR = '─'

/** Each kind's noun, singular and plural, for the caption and toasts. */
export const MARK_NOUNS: Readonly<Record<MarkKind, { readonly one: string; readonly many: string }>> = {
  leaf: { one: 'leaf', many: 'leaves' },
  input: { one: 'input', many: 'inputs' },
}

// ── Band: keys and actions ──────────────────────────────────────────────────

/**
 * Engine keybinding actions the band's Buttons borrow. These actions only
 * have an engine handler while the diff view is open, so in the transcript
 * the chord the person bound to them presses our Buttons instead.
 * Bound in ~/.claude/keybindings.json; see the README's Keybindings section.
 */
export const PREV_MARK_ACTION = 'app:diffFileListUp'
export const NEXT_MARK_ACTION = 'app:diffFileListDown'
export const TOGGLE_MODE_ACTION = 'app:toggleDiffPreSession'

export const BAND_KEY_PREV = 'mark-prev'
export const BAND_KEY_NEXT = 'mark-next'
export const BAND_KEY_MODE = 'mode-toggle'
export const BAND_KEY_MARK_PREFIX = 'mark-'

/** The glyph of the `◆ leaf N` marker above each report. */
export const GLYPH_LEAF_MARKER = '◆'
export const GLYPH_PREV = '‹'
export const GLYPH_NEXT = '›'

/** Columns the band reserves for its arrows, caption and mode button. */
export const BAND_RESERVED_COLUMNS = 30
/** Columns one notch takes: its glyph and the connector before it. */
export const NOTCH_COLUMNS = 2

// ── Viewport ────────────────────────────────────────────────────────────────

/** How long after rows report a scroll the band is told: one redraw per burst of reports. */
export const VIEWPORT_SETTLE_MS = 120
/** A publish still waiting after this many settle times was never run (a refused timer). */
export const PENDING_PUBLISH_STALE_FACTOR = 20

// ── Transcript marker ───────────────────────────────────────────────────────

/** Marker drawn above each report in the transcript. */
export const LEAF_MARKER_LABEL = 'leaf'
export const COPY_BUTTON_LABEL = '⧉ copy markdown'
export const COPY_BUTTON_KEY_PREFIX = 'copy-md-'
export const LINE_BREAK = '\n'
