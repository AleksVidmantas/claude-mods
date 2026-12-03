import type { Mark, MarkKind } from '../../types'

// Pure: where the person is among the marks, and where a hop lands. The
// position is an index into all marks (both kinds, transcript order), so a hop
// in one mode goes on from a mark of the other.

/** Hop direction in transcript order: older or newer. */
export type HopDirection = -1 | 1
export const HOP_OLDER: HopDirection = -1
export const HOP_NEWER: HopDirection = 1

/** Where a hop lands: a mark's index, or the edge it is already at. */
export type HopOutcome = { kind: 'land'; index: number } | { kind: 'edge'; edge: 'oldest' | 'newest' }

/** A mark's 1-based place among the marks of its own kind, and how many there are. */
export type Ordinal = { ordinal: number; count: number }

/** The index of the mark at `rowId`, or null. */
export function indexOfRow(marks: readonly Mark[], rowId: string | null): number | null {
  if (rowId === null) {
    return null
  }
  const index = marks.findIndex(mark => mark.rowId === rowId)
  return index < 0 ? null : index
}

function newestShownIndex(marks: readonly Mark[], shown: ReadonlySet<string>, kind: MarkKind | null): number | null {
  for (let index = marks.length - 1; index >= 0; index -= 1) {
    const mark = marks[index]
    if (mark !== undefined && shown.has(mark.rowId) && (kind === null || mark.kind === kind)) {
      return index
    }
  }
  return null
}

/**
 * The mark the person is "at", for a hop in mode `kind`: the last hopped-to
 * while it is shown; else the newest shown mark of `kind`; else the newest
 * shown mark of either kind; else the last hopped-to; null at the live end.
 */
export function resolvePosition(
  marks: readonly Mark[],
  kind: MarkKind,
  cursorRowId: string | null,
  shown: ReadonlySet<string>,
): number | null {
  const cursor = indexOfRow(marks, cursorRowId)
  if (cursor !== null && cursorRowId !== null && shown.has(cursorRowId)) {
    return cursor
  }
  return newestShownIndex(marks, shown, kind) ?? newestShownIndex(marks, shown, null) ?? cursor
}

/** The nearest mark of `kind` strictly past `from` in `direction`, or null. */
function nextOfKind(marks: readonly Mark[], kind: MarkKind, from: number, direction: HopDirection): number | null {
  for (let index = from + direction; index >= 0 && index < marks.length; index += direction) {
    if (marks[index]?.kind === kind) {
      return index
    }
  }
  return null
}

/**
 * Where one hop of mode `kind` lands from `position`. At the live end
 * (`position` null) an older hop lands on the newest mark of `kind`.
 */
export function hopTarget(
  marks: readonly Mark[],
  kind: MarkKind,
  position: number | null,
  direction: HopDirection,
): HopOutcome {
  if (position === null) {
    if (direction === HOP_NEWER) {
      return { kind: 'edge', edge: 'newest' }
    }
    const newest = nextOfKind(marks, kind, marks.length, HOP_OLDER)
    return newest === null ? { kind: 'edge', edge: 'oldest' } : { kind: 'land', index: newest }
  }
  const target = nextOfKind(marks, kind, position, direction)
  if (target !== null) {
    return { kind: 'land', index: target }
  }
  return { kind: 'edge', edge: direction === HOP_NEWER ? 'newest' : 'oldest' }
}

/** The indices of every mark of `kind`, oldest first. */
export function indicesOfKind(marks: readonly Mark[], kind: MarkKind): number[] {
  const indices: number[] = []
  marks.forEach((mark, index) => {
    if (mark.kind === kind) {
      indices.push(index)
    }
  })
  return indices
}

/** The 1-based place of mark `index` among the marks of its own kind. */
export function ordinalOf(marks: readonly Mark[], index: number): Ordinal | null {
  const mark = marks[index]
  if (mark === undefined) {
    return null
  }
  const sameKind = indicesOfKind(marks, mark.kind)
  return { ordinal: sameKind.indexOf(index) + 1, count: sameKind.length }
}

/**
 * Which of mode `kind`'s marks the band centres on, as a place in that kind's
 * list: the cursor when it is of `kind`; else the last of `kind` before it;
 * null (the newest) at the live end or with none before it.
 */
export function anchorInKind(marks: readonly Mark[], kind: MarkKind, cursor: number | null): number | null {
  if (cursor === null) {
    return null
  }
  const before = indicesOfKind(marks, kind).filter(markIndex => markIndex <= cursor)
  return before.length === 0 ? null : before.length - 1
}
