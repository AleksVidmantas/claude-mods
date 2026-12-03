/** One end-of-turn report the person can hop back to. */
export type Leaf = {
  /**
   * The transcript row uuid of the answer's first text block: the leaf's
   * identity, and the `requestId` its row is drawn and scrolled to under.
   */
  rowId: string
  /** Short label: the first heading, else the first line. */
  title: string
}

declare module 'claude-code' {
  interface PluginState {
    'forge-transcript': {
      leaves: Shaped<Leaf[]>
      cursor: number | null
    }
  }
}
