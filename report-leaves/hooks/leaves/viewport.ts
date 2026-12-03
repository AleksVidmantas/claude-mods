import type { Mark } from '../../types'
import type { ExitSide, RowView, ViewportSnapshot } from './position'

function sameView(left: RowView, right: RowView): boolean {
  return left.first === right.first && left.last === right.last && left.of === right.of
}

/**
 * Which side a row left the viewport by, from its last view: its top already
 * scrolled away means it left upward; its bottom still cut off means it left
 * downward. A row wholly on screen that vanishes (a jump) says neither.
 */
function sideOfExit(lastView: RowView): ExitSide | null {
  if (lastView.first > 0) {
    return 'above'
  }
  if (lastView.last < lastView.of - 1) {
    return 'below'
  }
  return null
}

/**
 * What the viewport shows of the mark rows, followed from their `onScreen`
 * reports. Module state, not `$.state`: render hooks feed it and must not
 * write state; a reload starts it empty and the next reports refill it.
 */
class ViewportTracker {
  private readonly shown: Map<string, RowView> = new Map()
  private readonly exitSide: Map<string, ExitSide> = new Map()
  /** The mark a hop put at the top, until its start scrolls away or it leaves the viewport. */
  private jumpedRowId: string | null = null

  /** Records one mark row's `onScreen` (null: off screen). True when anything changed. */
  note(rowId: string, view: RowView | null): boolean {
    const before = this.shown.get(rowId)
    if (view === null) {
      return this.noteGone(rowId, before)
    }
    if (before !== undefined && sameView(before, view)) {
      return false
    }
    this.shown.set(rowId, view)
    this.exitSide.delete(rowId)
    this.settleJump(rowId, view)
    return true
  }

  /**
   * A hop put `marks[index]` at the top: every older mark is now above the
   * viewport and every newer one below, whatever was seen before.
   */
  noteJump(marks: readonly Mark[], index: number): void {
    const target = marks[index]
    if (target === undefined) {
      return
    }
    this.shown.clear()
    this.exitSide.clear()
    marks.forEach((mark, at) => {
      if (at !== index) {
        this.exitSide.set(mark.rowId, at < index ? 'above' : 'below')
      }
    })
    this.jumpedRowId = target.rowId
  }

  snapshot(): ViewportSnapshot {
    return { shown: this.shown, exitSide: this.exitSide, atTopRowId: this.jumpedRowId }
  }

  private noteGone(rowId: string, before: RowView | undefined): boolean {
    if (before === undefined) {
      return false
    }
    this.shown.delete(rowId)
    const side = sideOfExit(before)
    if (side === null) {
      this.exitSide.delete(rowId)
    } else {
      this.exitSide.set(rowId, side)
    }
    if (this.jumpedRowId === rowId) {
      this.jumpedRowId = null
    }
    return true
  }

  /**
   * The hopped-to row stays "at the top" until its first rows scroll away.
   * Scrolling the other way shows an older row above it, which `viewportTop`
   * notices from the shown rows.
   */
  private settleJump(rowId: string, view: RowView): void {
    if (this.jumpedRowId === rowId && view.first > 0) {
      this.jumpedRowId = null
    }
  }
}

export const viewport: ViewportTracker = new ViewportTracker()
