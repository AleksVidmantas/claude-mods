import type { Mark } from '../../types'
import { isReport, makeInputMark, makeReportMark } from './classify'
import { humanInputTextOfRow, isUnstampedHumanPrompt } from './human-input'
import {
  BLOCK_TEXT,
  BLOCK_TOOL_RESULT,
  BLOCK_TOOL_USE,
  ROW_TYPE_ASSISTANT,
  ROW_TYPE_ATTACHMENT,
  ROW_TYPE_USER,
  blocksOf,
  parseRow,
} from './transcript-row'
import type { TranscriptRow } from './transcript-row'

/** Rows of these types matter; others are skipped before parsing (some are huge). */
const MESSAGE_ROW_MARKERS: readonly string[] = ['"type":"user"', '"type":"assistant"']
/** Attachments matter only as `queued_command` (a message sent mid-turn); the rest can be huge. */
const ATTACHMENT_ROW_MARKER = '"type":"attachment"'
const QUEUED_COMMAND_MARKER = '"queued_command"'
const INTERRUPT_MARKER = '[Request interrupted'
/** How the text blocks of one answer message join: as `turn.complete` joins them. */
export const ANSWER_TEXT_JOINER = '\n\n'

/** What a scan found: every mark in transcript order, and each report's markdown by rowId. */
export type TranscriptScan = {
  marks: Mark[]
  reportMarkdown: Map<string, string>
}

/** A mark and the line it stands at, so marks found late (a report closes at the next turn) sort into place. */
type PlacedMark = { mark: Mark; line: number }

function isWorthParsing(line: string): boolean {
  if (MESSAGE_ROW_MARKERS.some(marker => line.includes(marker))) {
    return true
  }
  return line.includes(ATTACHMENT_ROW_MARKER) && line.includes(QUEUED_COMMAND_MARKER)
}

function opensTurn(row: TranscriptRow): boolean {
  const hasOrigin = row.origin !== undefined && row.origin !== null
  return hasOrigin || isUnstampedHumanPrompt(row)
}

/**
 * Replays a main-conversation transcript and finds its marks, as live
 * recording would have: each turn's final answer that reads as a report (a
 * leaf), and each message the person sent (an input).
 *
 * A turn opens at a row with an `origin` (or an unstamped typed prompt); its
 * answer is the text of the last assistant message after its last tool call.
 * An interrupted turn has none.
 */
export class TranscriptMarkScanner {
  private readonly placed: PlacedMark[] = []
  private readonly reportMarkdown: Map<string, string> = new Map()
  private lineIndex = 0
  private answerParts: string[] = []
  private answerMessageId: string | null = null
  private answerRowId: string | null = null
  private answerLine = 0

  /** Feeds one JSONL line. */
  addLine(line: string): void {
    const lineIndex = this.lineIndex
    this.lineIndex += 1
    if (!isWorthParsing(line)) {
      return
    }
    const row = parseRow(line)
    if (row === null || row.isSidechain === true) {
      return
    }
    if (row.type === ROW_TYPE_USER) {
      this.addUserRow(row, lineIndex)
    } else if (row.type === ROW_TYPE_ASSISTANT) {
      this.addAssistantRow(row, lineIndex)
    } else if (row.type === ROW_TYPE_ATTACHMENT) {
      this.addInputIfHuman(row, lineIndex)
    }
  }

  /** Closes the last turn and returns every mark found, in transcript order. */
  finish(): TranscriptScan {
    this.closeTurn()
    // Array sort is stable: marks of one line keep the order they were found in.
    const marks = [...this.placed].sort((left, right) => left.line - right.line).map(entry => entry.mark)
    return { marks, reportMarkdown: this.reportMarkdown }
  }

  private addInputIfHuman(row: TranscriptRow, lineIndex: number): void {
    const text = humanInputTextOfRow(row)
    if (text !== null && row.uuid !== undefined) {
      this.placed.push({ mark: makeInputMark(row.uuid, text), line: lineIndex })
    }
  }

  private addUserRow(row: TranscriptRow, lineIndex: number): void {
    if (opensTurn(row)) {
      this.closeTurn()
      this.addInputIfHuman(row, lineIndex)
      return
    }
    const blocks = blocksOf(row)
    const isInterrupt = blocks.some(block => block.type === BLOCK_TEXT && (block.text ?? '').startsWith(INTERRUPT_MARKER))
    const isToolResult = blocks.some(block => block.type === BLOCK_TOOL_RESULT)
    if (isInterrupt || isToolResult) {
      this.resetAnswer()
    }
  }

  private addAssistantRow(row: TranscriptRow, lineIndex: number): void {
    for (const block of blocksOf(row)) {
      if (block.type === BLOCK_TOOL_USE) {
        this.resetAnswer()
      } else if (block.type === BLOCK_TEXT && (block.text ?? '').trim().length > 0) {
        this.addAnswerText(row, block.text ?? '', lineIndex)
      }
    }
  }

  /** Text blocks of one message join; a later message's text replaces them. */
  private addAnswerText(row: TranscriptRow, text: string, lineIndex: number): void {
    const messageId = row.message?.id ?? row.uuid ?? null
    if (messageId === null || messageId !== this.answerMessageId) {
      this.answerParts = []
      this.answerMessageId = messageId
      this.answerRowId = row.uuid ?? messageId
      this.answerLine = lineIndex
    }
    this.answerParts.push(text)
  }

  private resetAnswer(): void {
    this.answerParts = []
    this.answerMessageId = null
    this.answerRowId = null
  }

  private closeTurn(): void {
    const answer = this.answerParts.join(ANSWER_TEXT_JOINER)
    if (this.answerRowId !== null && isReport(answer)) {
      this.placed.push({ mark: makeReportMark(this.answerRowId, answer), line: this.answerLine })
      this.reportMarkdown.set(this.answerRowId, answer)
    }
    this.resetAnswer()
  }
}
