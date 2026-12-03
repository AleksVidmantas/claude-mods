import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Mark, MarkKind, StoredViewTop } from '../../types'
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
 * Where the viewport's top edge is, as the band last heard it: the rowId of
 * the newest mark starting at or above it (null: above every mark) and
 * whether that mark starts exactly there. Null when nothing is known yet.
 * Written from a timer after rows report `onScreen`, read by the band, so the
 * band follows scrolling; hops read the live tracker instead.
 */
const viewTopAtom = atom({ plugin: 'report-leaves', key: 'viewTop' } as const, null as StoredViewTop | null, {
  shape: 'view-top-1',
})

/** Which kind of mark the band steps through. */
const modeAtom = atom({ plugin: 'report-leaves', key: 'mode' } as const, DEFAULT_MODE, {
  shape: 'mode-1',
})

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

export function readViewTop($: EngineInterface): Promise<StoredViewTop | null> {
  return read($, viewTopAtom)
}

export async function setViewTop($: EngineInterface, top: StoredViewTop | null): Promise<void> {
  await update($, viewTopAtom, () => top)
}

export function readMode($: EngineInterface): Promise<MarkKind> {
  return read($, modeAtom)
}

/** Applies `change` to the mode, read and written in one step. */
export async function updateMode($: EngineInterface, change: (mode: MarkKind) => MarkKind): Promise<MarkKind> {
  return update($, modeAtom, change)
}
