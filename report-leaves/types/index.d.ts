/**
 * What a mark stands for, and so which band mode steps through it:
 * `leaf`, one of Claude's end-of-turn reports; `input`, a message the person
 * sent (a prompt, or a message typed while Claude worked).
 */
export type MarkKind = 'leaf' | 'input'

/** One place in the transcript the person can hop back to. */
export type Mark = {
  kind: MarkKind
  /**
   * The transcript row uuid the mark stands at: a report's first text block,
   * or the person's message row. The mark's identity, and the `requestId` its
   * row is drawn and scrolled to under.
   */
  rowId: string
  /** Short label: a report's first heading, else the first line. */
  title: string
}

/**
 * Where the viewport's top edge is among the marks: `rowId`, the newest mark
 * starting at or above it (null: above every mark); `isAtStart`, whether that
 * mark starts exactly at the top (a hop just put it there).
 */
export type StoredViewTop = { rowId: string | null; isAtStart: boolean }

declare module 'claude-code' {
  interface PluginState {
    'report-leaves': {
      /** Every mark of the session, both kinds, in transcript order. */
      marks: Shaped<Mark[]>
      /** Where the viewport's top edge is; null until a mark row reports. */
      viewTop: Shaped<StoredViewTop | null>
      /** Which kind of mark the band steps through. */
      mode: Shaped<MarkKind>
    }
  }
}
