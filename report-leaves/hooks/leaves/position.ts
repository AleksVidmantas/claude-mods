import type { Mark, MarkKind } from '../../types'
import { isSameRow } from './row-identity'

// Pure: where the viewport is among the marks, which mark is "current" in a
// mode, and where a hop lands. Positions are indices into all marks (both
// kinds, transcript order), so both modes read one viewport.
//
// The interaction model, in one place:
// - The viewport's position is its TOP edge: the newest mark whose row starts
//   at or above it (`ViewportTop`). It is derived from the rows' `onScreen`
//   reports, never from a stored cursor, so it follows manual scrolling.
// - A mode's CURRENT mark is the newest mark of that mode whose row starts at
//   or above the viewport top: the one being read. Swapping modes re-derives
//   it from the same viewport and never scrolls.
// - ‹ (older) goes to the newest mark of the mode whose row starts strictly
//   above the viewport top: the current mark's start when it is scrolled past,
//   else the one before it. › (newer) goes to the oldest mark of the mode whose
//   row starts below the viewport top. A notch click goes to that mark.

/** Hop direction in transcript order: older or newer. */
export type HopDirection = -1 | 1
export const HOP_OLDER: HopDirection = -1
export const HOP_NEWER: HopDirection = 1

/** Where a hop lands: a mark's index, or the edge it is already at. */
export type HopOutcome = { kind: 'land'; index: number } | { kind: 'edge'; edge: 'oldest' | 'newest' }

/** A mark's 1-based place among the marks of its own kind, and how many there are. */
export type Ordinal = { ordinal: number; count: number }

/** Which of a row's units the viewport shows, as `onScreen` reports them. */
export type RowView = { readonly first: number; readonly last: number; readonly of: number }

/** Which side of the viewport a row went to when it left it. */
export type ExitSide = 'above' | 'below'

/** What is known of the viewport, by mark rowId. */
export type ViewportSnapshot = {
  /** Mark rows the viewport shows now. */
  shown: ReadonlyMap<string, RowView>
  /** Mark rows that left the viewport, and to which side. */
  exitSide: ReadonlyMap<string, ExitSide>
  /** The mark a hop just put at the top, while the viewport has not moved since. */
  atTopRowId: string | null
}

/**
 * The viewport's top edge: `index` is the newest mark whose row starts at or
 * above it (-1: above every mark); `isAtStart` when that row starts exactly
 * at the top (a hop just put it there).
 */
export type ViewportTop = { index: number; isAtStart: boolean }

/** The index of the mark at `rowId` (exact), or null. */
export function indexOfRow(marks: readonly Mark[], rowId: string | null): number | null {
  if (rowId === null) {
    return null
  }
  const index = marks.findIndex(mark => mark.rowId === rowId)
  return index < 0 ? null : index
}

/** The index of the mark a drawn row is, by its requestId (its uuid, or one derived from it), or null. */
export function indexOfDrawnRow(marks: readonly Mark[], requestId: string): number | null {
  const exact = indexOfRow(marks, requestId)
  if (exact !== null) {
    return exact
  }
  const index = marks.findIndex(mark => isSameRow(mark.rowId, requestId))
  return index < 0 ? null : index
}

function oldestShownIndex(marks: readonly Mark[], shown: ReadonlyMap<string, RowView>): number | null {
  const index = marks.findIndex(mark => shown.has(mark.rowId))
  return index < 0 ? null : index
}

/** From the marks that left the viewport: the newest above it, else just before the oldest below it. */
function topFromExits(marks: readonly Mark[], exitSide: ReadonlyMap<string, ExitSide>): ViewportTop | null {
  let newestAbove: number | null = null
  let oldestBelow: number | null = null
  for (let index = 0; index < marks.length; index += 1) {
    const side = exitSide.get(marks[index]?.rowId ?? '')
    if (side === 'above') {
      newestAbove = index
    } else if (side === 'below' && oldestBelow === null) {
      oldestBelow = index
    }
  }
  if (newestAbove !== null) {
    return { index: newestAbove, isAtStart: false }
  }
  if (oldestBelow !== null) {
    return { index: oldestBelow - 1, isAtStart: false }
  }
  return null
}

/**
 * Where the viewport's top edge is among the marks; null when nothing is
 * known (no mark row reported yet), which reads as the live end.
 *
 * The mark a hop just put at the top wins while no older mark is on screen. Else the topmost shown mark: its
 * row straddles the top when its first rows are scrolled away (it is the top
 * mark), else it starts below the top (the mark before it is). Else, with no
 * mark on screen, the marks that left it say which side the viewport is on.
 */
export function viewportTop(marks: readonly Mark[], snapshot: ViewportSnapshot): ViewportTop | null {
  const atTop = indexOfRow(marks, snapshot.atTopRowId)
  const oldestShown = oldestShownIndex(marks, snapshot.shown)
  // An older mark on screen means the viewport moved up past the hopped-to row.
  if (atTop !== null && (oldestShown === null || oldestShown >= atTop)) {
    return { index: atTop, isAtStart: true }
  }
  if (oldestShown !== null) {
    const view = snapshot.shown.get(marks[oldestShown]?.rowId ?? '')
    const straddlesTop = view !== undefined && view.first > 0
    return { index: straddlesTop ? oldestShown : oldestShown - 1, isAtStart: false }
  }
  return topFromExits(marks, snapshot.exitSide)
}

/** The newest mark of `kind` at or before `index`, or null. */
function newestOfKindUpTo(marks: readonly Mark[], kind: MarkKind, index: number): number | null {
  for (let at = Math.min(index, marks.length - 1); at >= 0; at -= 1) {
    if (marks[at]?.kind === kind) {
      return at
    }
  }
  return null
}

/** The oldest mark of `kind` after `index`, or null. */
function oldestOfKindAfter(marks: readonly Mark[], kind: MarkKind, index: number): number | null {
  for (let at = Math.max(index + 1, 0); at < marks.length; at += 1) {
    if (marks[at]?.kind === kind) {
      return at
    }
  }
  return null
}

/**
 * Mode `kind`'s current mark: the newest of `kind` whose row starts at or
 * above the viewport top. At the live end (`top` null), the newest of `kind`.
 */
export function currentOfKind(marks: readonly Mark[], kind: MarkKind, top: ViewportTop | null): number | null {
  return newestOfKindUpTo(marks, kind, top === null ? marks.length - 1 : top.index)
}

/** Where one hop of mode `kind` lands from the viewport top. */
export function hopTarget(
  marks: readonly Mark[],
  kind: MarkKind,
  top: ViewportTop | null,
  direction: HopDirection,
): HopOutcome {
  if (direction === HOP_NEWER) {
    const target = top === null ? null : oldestOfKindAfter(marks, kind, top.index)
    return target === null ? { kind: 'edge', edge: 'newest' } : { kind: 'land', index: target }
  }
  // A mark starting exactly at the top is where the person is: older is before it.
  const upTo = top === null ? marks.length - 1 : top.isAtStart ? top.index - 1 : top.index
  const target = newestOfKindUpTo(marks, kind, upTo)
  return target === null ? { kind: 'edge', edge: 'oldest' } : { kind: 'land', index: target }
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
