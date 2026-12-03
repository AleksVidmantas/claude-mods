import type { EngineInterface } from 'claude-code'

import type { Leaf } from '../../types'
import { readCursor, readLeaves, setCursor, visibleLeafRequestIds } from './state'

/** Hop direction through the leaves, as an index step: older or newer. */
export type HopDirection = -1 | 1
export const HOP_OLDER: HopDirection = -1
export const HOP_NEWER: HopDirection = 1

/** The leaf the person is "at": the last hopped-to while shown, else the newest shown. */
function currentIndex(leaves: readonly Leaf[], cursor: number | null): number | null {
  const isShown = (index: number): boolean => {
    const rowId = leaves[index]?.rowId
    return rowId !== undefined && visibleLeafRequestIds.has(rowId)
  }
  if (cursor !== null && isShown(cursor)) {
    return cursor
  }
  for (let index = leaves.length - 1; index >= 0; index -= 1) {
    if (isShown(index)) {
      return index
    }
  }
  return cursor
}

/** Scrolls the transcript so leaf `index` opens at the top of the window. */
export async function jumpToLeaf($: EngineInterface, index: number): Promise<void> {
  const leaves = await readLeaves($)
  const leaf = leaves[index]
  if (leaf === undefined) {
    return
  }
  // A row's requestId is its transcript uuid, so a row never drawn is still addressable.
  const result = await $.ui.scroll({ to: { requestId: leaf.rowId }, block: 'start' })
  if (result.deny !== undefined) {
    $.ui.toast(`Could not jump to leaf ${index + 1}: ${result.deny}`)
    return
  }
  await setCursor($, index)
}

/** One hop older or newer from where the person is. */
export async function hopLeaf($: EngineInterface, direction: HopDirection): Promise<void> {
  const leaves = await readLeaves($)
  if (leaves.length === 0) {
    $.ui.toast('No leaves yet.')
    return
  }
  const current = currentIndex(leaves, await readCursor($))
  // Not at any leaf means following the live end: older lands on the newest.
  const isAtLiveEnd = current === null
  if (isAtLiveEnd && direction === HOP_NEWER) {
    $.ui.toast('Already at the newest leaf.')
    return
  }
  const target = isAtLiveEnd ? leaves.length - 1 : current + direction
  if (target >= leaves.length) {
    $.ui.toast('Already at the newest leaf.')
    return
  }
  if (target < 0) {
    $.ui.toast('Already at the oldest leaf.')
    return
  }
  await jumpToLeaf($, target)
}
