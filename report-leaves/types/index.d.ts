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

declare module 'claude-code' {
  interface PluginState {
    'report-leaves': {
      /** Every mark of the session, both kinds, in transcript order. */
      marks: Shaped<Mark[]>
      /** The rowId of the mark last hopped to; null when following the live end. */
      cursor: Shaped<string | null>
      /** Which kind of mark the band steps through. */
      mode: Shaped<MarkKind>
    }
  }
}
