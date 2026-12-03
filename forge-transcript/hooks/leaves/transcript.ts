import type { Leaf } from '../../types'
import { isReport, makeLeaf } from './classify'

/** Only these rows matter; others are skipped before parsing (some are huge). */
const ROW_MARKERS: readonly string[] = ['"type":"user"', '"type":"assistant"']
const INTERRUPT_MARKER = '[Request interrupted'
const ROW_TYPE_USER = 'user'
const ROW_TYPE_ASSISTANT = 'assistant'
const BLOCK_TEXT = 'text'
const BLOCK_TOOL_USE = 'tool_use'
const BLOCK_TOOL_RESULT = 'tool_result'
const TEXT_JOINER = '\n\n'

/** The fields of a transcript row this scan reads; everything else is ignored. */
type TranscriptBlock = { type?: string; text?: string }
type TranscriptRow = {
  type?: string
  uuid?: string
  isSidechain?: boolean
  /** Present on rows that open a turn: a typed prompt, a task notification... */
  origin?: unknown
  message?: { id?: string; content?: string | TranscriptBlock[] }
}

function parseRow(line: string): TranscriptRow | null {
  if (!ROW_MARKERS.some(marker => line.includes(marker))) {
    return null
  }
  try {
    return JSON.parse(line) as TranscriptRow
  } catch {
    return null
  }
}

function blocksOf(row: TranscriptRow): TranscriptBlock[] {
  const content = row.message?.content
  if (typeof content === 'string') {
    return [{ type: BLOCK_TEXT, text: content }]
  }
  return Array.isArray(content) ? content : []
}

/**
 * Replays a main-conversation transcript turn by turn and keeps each turn's
 * final answer that reads as a report, as `turn.complete` would have.
 *
 * A turn opens at a row with an `origin`; its answer is the text of the last
 * assistant message after its last tool call. An interrupted turn has none.
 */
export class TranscriptLeafScanner {
  private readonly leaves: Leaf[] = []
  private answerParts: string[] = []
  private answerMessageId: string | null = null
  private answerRowId: string | null = null

  /** Feeds one JSONL line. */
  addLine(line: string): void {
    const row = parseRow(line)
    if (row === null || row.isSidechain === true) {
      return
    }
    if (row.type === ROW_TYPE_USER) {
      this.addUserRow(row)
      return
    }
    if (row.type === ROW_TYPE_ASSISTANT) {
      this.addAssistantRow(row)
    }
  }

  /** Closes the last turn and returns every leaf found, oldest first. */
  finish(): Leaf[] {
    this.closeTurn()
    return this.leaves
  }

  private addUserRow(row: TranscriptRow): void {
    const blocks = blocksOf(row)
    if (row.origin !== undefined && row.origin !== null) {
      this.closeTurn()
      return
    }
    const isInterrupt = blocks.some(block => block.type === BLOCK_TEXT && (block.text ?? '').startsWith(INTERRUPT_MARKER))
    const isToolResult = blocks.some(block => block.type === BLOCK_TOOL_RESULT)
    if (isInterrupt || isToolResult) {
      this.resetAnswer()
    }
  }

  private addAssistantRow(row: TranscriptRow): void {
    for (const block of blocksOf(row)) {
      if (block.type === BLOCK_TOOL_USE) {
        this.resetAnswer()
      } else if (block.type === BLOCK_TEXT && (block.text ?? '').trim().length > 0) {
        this.addAnswerText(row, block.text ?? '')
      }
    }
  }

  /** Text blocks of one message join; a later message's text replaces them. */
  private addAnswerText(row: TranscriptRow, text: string): void {
    const messageId = row.message?.id ?? row.uuid ?? null
    if (messageId === null || messageId !== this.answerMessageId) {
      this.answerParts = []
      this.answerMessageId = messageId
      this.answerRowId = row.uuid ?? messageId
    }
    this.answerParts.push(text)
  }

  private resetAnswer(): void {
    this.answerParts = []
    this.answerMessageId = null
    this.answerRowId = null
  }

  private closeTurn(): void {
    const answer = this.answerParts.join(TEXT_JOINER)
    if (this.answerRowId !== null && isReport(answer)) {
      this.leaves.push(makeLeaf(this.answerRowId, answer))
    }
    this.resetAnswer()
  }
}
