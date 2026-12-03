import type { EngineInterface } from 'claude-code'

import type { MarkKind } from '../../types'
import { indexOfRow, ordinalOf } from './position'
import type { Ordinal } from './position'
import { readMarks, visibleMarkRowIds } from './state'

/**
 * The place, among the marks of `kind`, of the mark a drawn row is (by its
 * requestId, its transcript uuid); null when the row is no mark of `kind`.
 */
export async function ordinalOfRow($: EngineInterface, requestId: string, kind: MarkKind): Promise<Ordinal | null> {
  const marks = await readMarks($)
  const index = indexOfRow(marks, requestId)
  if (index === null || marks[index]?.kind !== kind) {
    return null
  }
  return ordinalOf(marks, index)
}

/** Keeps the viewport's view of a mark's row current, from the row's `onScreen`. */
export function noteMarkVisibility(requestId: string, onScreen: unknown): void {
  if (onScreen === undefined) {
    return
  }
  if (onScreen === null) {
    visibleMarkRowIds.delete(requestId)
    return
  }
  visibleMarkRowIds.add(requestId)
}
