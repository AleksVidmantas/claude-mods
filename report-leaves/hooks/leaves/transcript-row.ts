/** The fields of a transcript block the scans read; everything else is ignored. */
export type TranscriptBlock = { type?: string; text?: string }

/** A row's provenance stamp, as the transcript stores it (`{ kind: 'human' }`). */
export type TranscriptOrigin = { kind?: unknown }

/** The fields of a `queued_command` attachment the scans read. */
export type TranscriptAttachment = {
  type?: string
  origin?: TranscriptOrigin | null
  commandMode?: unknown
  isMeta?: boolean
  prompt?: string | TranscriptBlock[]
}

/** The fields of a transcript row the scans read; everything else is ignored. */
export type TranscriptRow = {
  type?: string
  uuid?: string
  isSidechain?: boolean
  isMeta?: boolean
  /** Present on rows that open a turn: a typed prompt, a task notification... */
  origin?: TranscriptOrigin | null
  /** How a prompt was entered (`typed`, `queued`, `system`); older rows carry it without an origin. */
  promptSource?: unknown
  message?: { id?: string; content?: string | TranscriptBlock[] }
  attachment?: TranscriptAttachment
}

export const ROW_TYPE_USER = 'user'
export const ROW_TYPE_ASSISTANT = 'assistant'
export const ROW_TYPE_ATTACHMENT = 'attachment'
export const BLOCK_TEXT = 'text'
export const BLOCK_TOOL_USE = 'tool_use'
export const BLOCK_TOOL_RESULT = 'tool_result'

/** Parses one JSONL line; null when it is blank or not JSON. */
export function parseRow(line: string): TranscriptRow | null {
  try {
    return JSON.parse(line) as TranscriptRow
  } catch {
    return null
  }
}

/** A message's content as blocks: a bare string is one text block. */
export function blocksOfContent(content: string | TranscriptBlock[] | undefined): TranscriptBlock[] {
  if (typeof content === 'string') {
    return [{ type: BLOCK_TEXT, text: content }]
  }
  return Array.isArray(content) ? content : []
}

export function blocksOf(row: TranscriptRow): TranscriptBlock[] {
  return blocksOfContent(row.message?.content)
}

/** The text blocks of `blocks`, joined by `joiner`. */
export function textOfBlocks(blocks: readonly TranscriptBlock[], joiner: string): string {
  return blocks
    .filter(block => block.type === BLOCK_TEXT && typeof block.text === 'string')
    .map(block => block.text ?? '')
    .join(joiner)
}
