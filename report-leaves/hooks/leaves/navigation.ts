import type { EngineInterface } from 'claude-code'

import type { Mark, MarkKind } from '../../types'
import { MARK_NOUNS } from '../constants'
import { hopTarget, indexOfRow, ordinalOf, viewportTop } from './position'
import type { HopDirection } from './position'
import { publishViewTop } from './publish'
import { readMarks, readMode, updateMode } from './state'
import { viewport } from './viewport'

/** "leaf 3", "input 12": a mark as the person counts it. */
function nameOf(marks: readonly Mark[], index: number): string {
  const mark = marks[index]
  const ordinal = ordinalOf(marks, index)
  if (mark === undefined || ordinal === null) {
    return 'mark'
  }
  return `${MARK_NOUNS[mark.kind].one} ${ordinal.ordinal}`
}

/** Scrolls the transcript so the mark at `rowId` opens at the top of the window. */
export async function jumpToMark($: EngineInterface, rowId: string): Promise<void> {
  const marks = await readMarks($)
  const index = indexOfRow(marks, rowId)
  if (index === null) {
    return
  }
  // A row's requestId is its transcript uuid, so a row never drawn is still addressable.
  const result = await $.ui.scroll({ to: { requestId: rowId }, block: 'start' })
  if (result.deny !== undefined) {
    $.ui.toast(`Could not jump to ${nameOf(marks, index)}: ${result.deny}`)
    return
  }
  viewport.noteJump(marks, index)
  await publishViewTop($)
}

/**
 * One hop older or newer among the current mode's marks, from the viewport's
 * top edge as the rows last reported it (see `position.ts` for the rules).
 */
export async function hopMark($: EngineInterface, direction: HopDirection): Promise<void> {
  const [marks, mode] = await Promise.all([readMarks($), readMode($)])
  const nouns = MARK_NOUNS[mode]
  if (!marks.some(mark => mark.kind === mode)) {
    $.ui.toast(`No ${nouns.many} yet.`)
    return
  }
  const outcome = hopTarget(marks, mode, viewportTop(marks, viewport.snapshot()), direction)
  if (outcome.kind === 'edge') {
    $.ui.toast(`Already at the ${outcome.edge} ${nouns.one}.`)
    return
  }
  const target = marks[outcome.index]
  if (target !== undefined) {
    await jumpToMark($, target.rowId)
  }
}

function otherMode(mode: MarkKind): MarkKind {
  return mode === 'leaf' ? 'input' : 'leaf'
}

/** Swaps the band's mode. It never scrolls: the band re-reads the same viewport in the other mode. */
export async function toggleMode($: EngineInterface): Promise<void> {
  await updateMode($, otherMode)
}
