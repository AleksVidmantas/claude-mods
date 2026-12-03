import type { EngineInterface, Timer } from 'claude-code'

import type { Mark, StoredViewTop } from '../../types'
import { PENDING_PUBLISH_STALE_FACTOR, VIEWPORT_SETTLE_MS } from '../constants'
import { viewportTop } from './position'
import type { ViewportTop } from './position'
import { readMarks, readViewTop, setViewTop } from './state'
import { viewport } from './viewport'

/** The one publish waiting to run, so a burst of row reports asks for one, and when it was asked. */
let pendingPublish: { timer: Timer; askedAt: number } | null = null

function storedOf(marks: readonly Mark[], top: ViewportTop | null): StoredViewTop | null {
  if (top === null) {
    return null
  }
  return { rowId: marks[top.index]?.rowId ?? null, isAtStart: top.isAtStart }
}

function sameStored(left: StoredViewTop | null, right: StoredViewTop | null): boolean {
  if (left === null || right === null) {
    return left === right
  }
  return left.rowId === right.rowId && left.isAtStart === right.isAtStart
}

/** Writes where the viewport's top is, when it moved: the band, which reads it, redraws. */
export async function publishViewTop($: EngineInterface): Promise<void> {
  const marks = await readMarks($)
  const next = storedOf(marks, viewportTop(marks, viewport.snapshot()))
  if (!sameStored(await readViewTop($), next)) {
    await setViewTop($, next)
  }
}

/**
 * Asks for one publish shortly, from a render hook that saw a row move: rows
 * report in bursts while the person scrolls, so one timer covers the burst.
 * Nothing is written during the render itself; the timer writes after it, as
 * a Button's handler would.
 */
export function schedulePublish($: EngineInterface): void {
  const now = Date.now()
  // A timer the engine refused never runs: past its time by far, it no longer blocks a new one.
  if (pendingPublish !== null && now - pendingPublish.askedAt < VIEWPORT_SETTLE_MS * PENDING_PUBLISH_STALE_FACTOR) {
    return
  }
  pendingPublish?.timer.cancel()
  const timer = $.clock.after(VIEWPORT_SETTLE_MS, () => {
    pendingPublish = null
    void publishViewTop($).catch(() => undefined)
  })
  pendingPublish = { timer, askedAt: now }
}
