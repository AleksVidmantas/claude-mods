/**
 * The transcript file keeps every row ever written, including rows on
 * branches the conversation left behind (a rewind, an edited prompt, an
 * interrupted request retried). Claude Code shows one branch: the chain of
 * `parentUuid` links back from the newest row. Marks must come from that
 * chain alone, or a jump targets a row the screen does not hold.
 */

/** Only conversation rows carry a parent link; every other line is skipped unparsed. */
const PARENT_MARKER = '"parentUuid"'

/** The link fields of a conversation row; everything else is left to the scanner. */
type RowLinks = {
  uuid?: unknown
  parentUuid?: unknown
  /** Set where a compaction boundary cut `parentUuid`; the chain continues through it. */
  logicalParentUuid?: unknown
}

type KeptRow = { uuid: string; line: string }

function asId(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

/** Collects conversation rows, then yields the active branch's lines in file order. */
export class ActiveChainFilter {
  private readonly rows: KeptRow[] = []
  private readonly parentOf: Map<string, string | null> = new Map()

  /** Feeds one JSONL line. */
  addLine(line: string): void {
    if (!line.includes(PARENT_MARKER)) {
      return
    }
    let links: RowLinks
    try {
      links = JSON.parse(line) as RowLinks
    } catch {
      return
    }
    const uuid = asId(links.uuid)
    if (uuid === null) {
      return
    }
    this.parentOf.set(uuid, asId(links.parentUuid) ?? asId(links.logicalParentUuid))
    this.rows.push({ uuid, line })
  }

  /** The active branch's lines, oldest first: the chain back from the newest row. */
  activeLines(): string[] {
    const newest = this.rows.at(-1)
    if (newest === undefined) {
      return []
    }
    const onChain: Set<string> = new Set()
    let cursor: string | null = newest.uuid
    while (cursor !== null && !onChain.has(cursor)) {
      onChain.add(cursor)
      cursor = this.parentOf.get(cursor) ?? null
    }
    return this.rows.filter(row => onChain.has(row.uuid)).map(row => row.line)
  }
}
