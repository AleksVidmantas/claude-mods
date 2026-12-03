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
 * Each mode's glyph, drawn as the band's mode button. 🍃 is a default-emoji
 * code point, two columns on every terminal. The input glyph is ✎ (U+270E),
 * one column everywhere: ✏️ is U+270F plus VS16, which some terminals draw in
 * one column and others in two, so the band's right end would jitter or smear.
 */
export const MODE_GLYPHS: Readonly<Record<MarkKind, string>> = {
  leaf: '🍃',
  input: '✎',
}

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

export const GLYPH_MARK = '◇'
export const GLYPH_MARK_CURRENT = '◆'
export const GLYPH_PREV = '‹'
export const GLYPH_NEXT = '›'

/** Columns the band reserves for its arrows, counter, title and mode button. */
export const BAND_RESERVED_COLUMNS = 28

// ── Transcript marker ───────────────────────────────────────────────────────

/** Marker drawn above each report in the transcript. */
export const LEAF_MARKER_LABEL = 'leaf'
export const COPY_BUTTON_LABEL = '⧉ copy markdown'
export const COPY_BUTTON_KEY_PREFIX = 'copy-md-'
export const LINE_BREAK = '\n'
