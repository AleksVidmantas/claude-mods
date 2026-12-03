import type { EngineInterface, On } from 'claude-code'

import type { Leaf } from '../../types'
import { MAX_LEAVES } from '../constants'
import { isReport, makeLeaf } from './classify'
import { appendLeaf, readLeaves, setCursor, visibleLeafRequestIds } from './state'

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

/**
 * Follows main-loop rows so `turn.complete` knows the answer's row. This hook
 * sits on every stored row, so it only observes after `next` and swallows its
 * own errors: a leaf may be missed, a row is never held up.
 */
function registerAnswerRowTracker(on: On): void {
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
    return result
  }).catch(($, e, next) => next(e))
}

/** Records each main-loop turn whose final answer reads as a report. */
export function registerLeafRecorder(on: On): void {
  registerAnswerRowTracker(on)
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const rowId = answerRowId
    answerRowId = null
    const isMainLoopAnswer = e.agentId === undefined && e.reason === 'answer'
    if (!isMainLoopAnswer || rowId === null || !isReport(e.answer)) {
      return result
    }
    await appendLeaf($, makeLeaf(rowId, e.answer), MAX_LEAVES)
    // A new report means the person is back at the live end.
    await setCursor($, null)
    // The report's row was drawn before its turn ended: draw it again to mark it.
    $.ui.invalidate('ui.render')
    return result
  })
}

/** The index of the leaf a drawn row is, by its requestId (its transcript uuid). */
export async function leafIndexOfRow($: EngineInterface, requestId: string): Promise<number | null> {
  const leaves: Leaf[] = await readLeaves($)
  const index = leaves.findIndex(leaf => leaf.rowId === requestId)
  return index < 0 ? null : index
}

/** Keeps the viewport's view of a leaf row current, from the row's `onScreen`. */
export function noteLeafVisibility(requestId: string, onScreen: unknown): void {
  if (onScreen === undefined) {
    return
  }
  if (onScreen === null) {
    visibleLeafRequestIds.delete(requestId)
    return
  }
  visibleLeafRequestIds.add(requestId)
}
