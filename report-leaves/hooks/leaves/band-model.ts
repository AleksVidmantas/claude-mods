import type { Mark, MarkKind, StoredViewTop } from '../../types'
import { BAND_RESERVED_COLUMNS, MARK_NOUNS, NOTCH_COLUMNS, NOTCH_GLYPHS } from '../constants'
import { currentOfKind, indexOfRow, indicesOfKind, ordinalOf } from './position'
import type { ViewportTop } from './position'

/** One notch of the band's timeline. */
export type BandNotch = { rowId: string; glyph: string; isCurrent: boolean }

/** What the band draws, decided from plain data alone. */
export type BandModel = { notches: BandNotch[]; caption: string }

/** The viewport top as stored, read against today's marks; null when unknown or its mark is gone. */
export function viewTopOf(marks: readonly Mark[], stored: StoredViewTop | null): ViewportTop | null {
  if (stored === null) {
    return null
  }
  if (stored.rowId === null) {
    return { index: -1, isAtStart: false }
  }
  const index = indexOfRow(marks, stored.rowId)
  return index === null ? null : { index, isAtStart: stored.isAtStart }
}

/** The places (in the mode's own list) whose notches fit, kept around `centre` (else the newest). */
export function notchWindow(count: number, centre: number | null, bodyColumns: number): number[] {
  const room = Math.max(1, Math.floor((bodyColumns - BAND_RESERVED_COLUMNS) / NOTCH_COLUMNS))
  const shown = Math.min(count, room)
  const anchor = centre ?? count - 1
  const start = Math.min(Math.max(0, anchor - Math.floor(shown / 2)), count - shown)
  return Array.from({ length: shown }, (_unused, offset) => start + offset)
}

function captionOf(marks: readonly Mark[], mode: MarkKind, current: number | null, count: number): string {
  const nouns = MARK_NOUNS[mode]
  if (count === 0) {
    return `no ${nouns.many} yet`
  }
  const mark = current === null ? undefined : marks[current]
  const ordinal = current === null ? null : ordinalOf(marks, current)
  if (mark === undefined || ordinal === null) {
    return `above ${nouns.one} 1 of ${count}`
  }
  return `${ordinal.ordinal}/${ordinal.count} ${mark.title}`
}

/**
 * The band for mode `mode`: only that mode's marks as notches, the current
 * one (the newest starting at or above the viewport top) drawn filled, and a
 * caption naming it. `top` null (nothing reported yet) reads as the live end.
 */
export function bandModel(marks: readonly Mark[], mode: MarkKind, top: ViewportTop | null, bodyColumns: number): BandModel {
  const modeIndices = indicesOfKind(marks, mode)
  const current = currentOfKind(marks, mode, top)
  const currentPlace = current === null ? null : modeIndices.indexOf(current)
  const glyphs = NOTCH_GLYPHS[mode]
  const notches = notchWindow(modeIndices.length, currentPlace, bodyColumns).flatMap(place => {
    const index = modeIndices[place]
    const mark = index === undefined ? undefined : marks[index]
    if (index === undefined || mark === undefined) {
      return []
    }
    const isCurrent = index === current
    return [{ rowId: mark.rowId, glyph: isCurrent ? glyphs.current : glyphs.mark, isCurrent }]
  })
  return { notches, caption: captionOf(marks, mode, current, modeIndices.length) }
}
