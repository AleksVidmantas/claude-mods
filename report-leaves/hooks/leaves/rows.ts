import type { EngineInterface } from 'claude-code'

import type { Mark, MarkKind } from '../../types'
import { indexOfDrawnRow, ordinalOf } from './position'
import type { Ordinal, RowView } from './position'
import { schedulePublish } from './publish'
import { readMarks } from './state'
import { viewport } from './viewport'

/** A drawn row that is a mark: the mark, and its place among its kind. */
export type DrawnMark = { mark: Mark; place: Ordinal }

/**
 * The mark of `kind` a drawn row is, by its requestId (its transcript uuid,
 * or the id the engine derives from it for one block of a multi-block
 * message); null when the row is no mark of `kind`.
 */
export async function markOfDrawnRow($: EngineInterface, requestId: string, kind: MarkKind): Promise<DrawnMark | null> {
  const marks = await readMarks($)
  const index = indexOfDrawnRow(marks, requestId)
  const mark = index === null ? undefined : marks[index]
  if (index === null || mark === undefined || mark.kind !== kind) {
    return null
  }
  const place = ordinalOf(marks, index)
  return place === null ? null : { mark, place }
}

/**
 * Feeds a mark row's `onScreen` to the viewport tracker, under the mark's own
 * rowId; when it moved, asks for the band to be told (never written here: this
 * runs while the row is drawn). `undefined` means the surface does not say.
 */
export function noteMarkView($: EngineInterface, rowId: string, onScreen: RowView | null | undefined): void {
  if (onScreen === undefined) {
    return
  }
  if (viewport.note(rowId, onScreen)) {
    schedulePublish($)
  }
}
