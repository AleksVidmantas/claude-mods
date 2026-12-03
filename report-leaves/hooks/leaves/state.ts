import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Mark, MarkKind } from '../../types'
import { DEFAULT_MODE } from '../constants'

// The plugin name is spelled out in each atom reference, not taken from
// PLUGIN_NAME: the engine's state scan accepts string literals only there.
// Change an atom's shape tag when its stored value's shape changes: the tag
// declines what an earlier version stored.

/** Every mark of this session, both kinds, in transcript order. */
const marksAtom = atom({ plugin: 'report-leaves', key: 'marks' } as const, [] as Mark[], {
  shape: 'marks-1',
})

/**
 * The rowId of the mark the person last hopped to, of either kind: a position
 * in transcript order, so a hop in the other mode goes on from it. Null when
 * following the live end.
 */
const cursorAtom = atom({ plugin: 'report-leaves', key: 'cursor' } as const, null as string | null, {
  shape: 'cursor-2',
})

/** Which kind of mark the band steps through. */
const modeAtom = atom({ plugin: 'report-leaves', key: 'mode' } as const, DEFAULT_MODE, {
  shape: 'mode-1',
})

/**
 * Which marks' rows the transcript viewport shows now, by requestId. Kept in
 * the module, not `$.state`: render hooks observe it and must not write state.
 * A reload starts it empty, which only costs the first hop its start point.
 */
export const visibleMarkRowIds: Set<string> = new Set()

// ── Accessors: every read and write of this mod's `$.state` goes through here,
// since the engine's state scan wants each atom used in the file declaring it.

export function readMarks($: EngineInterface): Promise<Mark[]> {
  return read($, marksAtom)
}

/** Replaces every mark at once: a rebuild from the transcript. */
export async function replaceMarks($: EngineInterface, marks: Mark[]): Promise<void> {
  await update($, marksAtom, () => marks)
}

/** Appends a mark, keeping at most `limit` (the oldest drop first). */
export async function appendMark($: EngineInterface, mark: Mark, limit: number): Promise<void> {
  await update($, marksAtom, marks => [...marks, mark].slice(-limit))
}

export function readCursor($: EngineInterface): Promise<string | null> {
  return read($, cursorAtom)
}

export async function setCursor($: EngineInterface, rowId: string | null): Promise<void> {
  await update($, cursorAtom, () => rowId)
}

export function readMode($: EngineInterface): Promise<MarkKind> {
  return read($, modeAtom)
}

/** Applies `change` to the mode, read and written in one step. */
export async function updateMode($: EngineInterface, change: (mode: MarkKind) => MarkKind): Promise<MarkKind> {
  return update($, modeAtom, change)
}
