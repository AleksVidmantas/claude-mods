import type { EngineInterface, On } from 'claude-code'

import { MAX_MARKS } from '../constants'
import { isReport, makeInputMark, makeReportMark } from './classify'
import { humanInputTextOfAppend } from './human-input'
import type { AppendedRow } from './human-input'
import { rememberReportMarkdown } from './report-text'
import { appendMark, setCursor } from './state'

const BLOCK_TEXT = 'text'
const BLOCK_TOOL_USE = 'tool_use'
const DOOR_RESPONSE = 'response'
/** Doors whose rows mean the answer is still to come: tool output, or new input. */
const ANSWER_RESET_DOORS: ReadonlySet<string> = new Set(['tool-result', 'prompt', 'command', 'delivery'])

/**
 * The first text row of the main loop's latest answer, followed live through
 * `session.append`: a tool call or tool result means the answer is still to
 * come, so it clears; the first text after that is where the answer begins.
 */
let answerRowId: string | null = null

/** Updates `answerRowId` from one stored row. Pure bookkeeping; never throws. */
function trackAnswerRow(door: string, uuid: string, content: unknown): void {
  if (ANSWER_RESET_DOORS.has(door)) {
    answerRowId = null
    return
  }
  // Attachments, notices and hook context can land after the answer: ignore them.
  if (door !== DOOR_RESPONSE || !Array.isArray(content)) {
    return
  }
  const blocks = content as readonly { type?: unknown; text?: unknown }[]
  if (blocks.some(block => block.type === BLOCK_TOOL_USE)) {
    answerRowId = null
    return
  }
  const hasText = blocks.some(
    block => block.type === BLOCK_TEXT && typeof block.text === 'string' && block.text.trim().length > 0,
  )
  if (hasText && answerRowId === null) {
    answerRowId = uuid
  }
}

/** Records a message the person just sent as an input mark; they are at the live end again. */
async function recordInputIfHuman($: EngineInterface, row: AppendedRow, uuid: string): Promise<void> {
  const text = humanInputTextOfAppend(row)
  if (text === null) {
    return
  }
  await appendMark($, makeInputMark(uuid, text), MAX_MARKS)
  await setCursor($, null)
}

/**
 * Follows main-loop rows: where the answer begins, so `turn.complete` knows
 * the report's row, and each message the person sends. This hook sits on every
 * stored row, so it only observes after `next` and swallows its own errors: a
 * mark may be missed, a row is never held up.
 */
function registerRowFollower(on: On): void {
  on('session.append', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) {
      return result
    }
    try {
      trackAnswerRow(e.door, e.uuid, e.message.content)
    } catch {
      answerRowId = null
    }
    // Not awaited: the row's dispatch does not wait on the mod's state write.
    void recordInputIfHuman($, e, e.uuid).catch(() => undefined)
    return result
  }).catch(($, e, next) => next(e))
}

/** Records each main-loop turn whose final answer reads as a report, and each message the person sends. */
export function registerMarkRecorder(on: On): void {
  registerRowFollower(on)
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const rowId = answerRowId
    answerRowId = null
    const isMainLoopAnswer = e.agentId === undefined && e.reason === 'answer'
    if (!isMainLoopAnswer || rowId === null || !isReport(e.answer)) {
      return result
    }
    rememberReportMarkdown(rowId, e.answer)
    await appendMark($, makeReportMark(rowId, e.answer), MAX_MARKS)
    // A new report means the person is back at the live end.
    await setCursor($, null)
    // The report's row was drawn before its turn ended: draw it again to mark it.
    $.ui.invalidate('ui.render')
    return result
  })
}
