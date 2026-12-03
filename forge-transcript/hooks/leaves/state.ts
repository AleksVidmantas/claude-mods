import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Leaf } from '../../types'

// The plugin name is spelled out in each atom reference, not taken from
// PLUGIN_NAME: the engine's state scan accepts string literals only there.

/**
 * Every report of this session, oldest first. Change the shape tag when
 * Leaf's fields change: it declines what an earlier version stored.
 */
const leavesAtom = atom({ plugin: 'forge-transcript', key: 'leaves' } as const, [] as Leaf[], {
  shape: 'leaves-2',
})

/** Index of the leaf the person last hopped to; null when following the live end. */
const cursorAtom = atom({ plugin: 'forge-transcript', key: 'cursor' } as const, null as number | null)

/**
 * Which bound leaves the transcript viewport shows now, by requestId. Kept in
 * the module, not `$.state`: render hooks observe it and must not write state.
 * A reload starts it empty, which only costs the first hop its start point.
 */
export const visibleLeafRequestIds: Set<string> = new Set()

// ── Accessors: every read and write of this mod's `$.state` goes through here,
// since the engine's state scan wants each atom used in the file declaring it.

export function readLeaves($: EngineInterface): Promise<Leaf[]> {
  return read($, leavesAtom)
}

/** Replaces every leaf at once: a rebuild from the transcript. */
export async function replaceLeaves($: EngineInterface, leaves: Leaf[]): Promise<void> {
  await update($, leavesAtom, () => leaves)
}

/** Appends a leaf, keeping at most `limit` (the oldest drop first). */
export async function appendLeaf($: EngineInterface, leaf: Leaf, limit: number): Promise<void> {
  await update($, leavesAtom, leaves => [...leaves, leaf].slice(-limit))
}

export function readCursor($: EngineInterface): Promise<number | null> {
  return read($, cursorAtom)
}

export async function setCursor($: EngineInterface, cursor: number | null): Promise<void> {
  await update($, cursorAtom, () => cursor)
}
