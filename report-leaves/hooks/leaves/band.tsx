import type { On } from 'claude-code'

import type { Mark, MarkKind } from '../../types'
import {
  BAND_KEY_MARK_PREFIX,
  BAND_KEY_MODE,
  BAND_KEY_NEXT,
  BAND_KEY_PREV,
  BAND_RESERVED_COLUMNS,
  GLYPH_MARK,
  GLYPH_MARK_CURRENT,
  GLYPH_NEXT,
  GLYPH_PREV,
  MARK_NOUNS,
  MODE_GLYPHS,
  NEXT_MARK_ACTION,
  PREV_MARK_ACTION,
  TOGGLE_MODE_ACTION,
} from '../constants'
import { hopMark, jumpToMark, toggleMode } from './navigation'
import { HOP_NEWER, HOP_OLDER, anchorInKind, indexOfRow, indicesOfKind, ordinalOf } from './position'
import { readCursor, readMarks, readMode } from './state'

/** The places (in the mode's own list) whose notches fit, kept around `anchor` (else the newest). */
export function notchWindow(count: number, anchor: number | null, bodyColumns: number): number[] {
  const room = Math.max(1, bodyColumns - BAND_RESERVED_COLUMNS)
  const shown = Math.min(count, room)
  const centre = anchor ?? count - 1
  const start = Math.min(Math.max(0, centre - Math.floor(shown / 2)), count - shown)
  return Array.from({ length: shown }, (_unused, offset) => start + offset)
}

/**
 * The words after the notches: where the person is, in the mode's terms.
 * At the live end, a count and the hint; at a mark of the mode, its place and
 * title; at a mark of the other mode, that mark under its own glyph.
 */
export function captionOf(marks: readonly Mark[], mode: MarkKind, cursor: number | null): string {
  const nouns = MARK_NOUNS[mode]
  const count = indicesOfKind(marks, mode).length
  const at = cursor === null ? undefined : marks[cursor]
  const ordinal = cursor === null ? null : ordinalOf(marks, cursor)
  if (at === undefined || ordinal === null) {
    if (count === 0) {
      return `no ${nouns.many} yet`
    }
    return `${count} ${count === 1 ? nouns.one : nouns.many} · ctrl+↑ to hop back`
  }
  const place = `${ordinal.ordinal}/${ordinal.count} ${at.title}`
  return at.kind === mode ? place : `at ${MODE_GLYPHS[at.kind]} ${place}`
}

/**
 * One row above the prompt: a notch per mark of the current mode (click one
 * to jump to it), the hop arrows, where the person is, and at the right end
 * the mode button (🍃 leaves / ✎ inputs), just left of the engine's `[-]`.
 */
export function registerMarkBand(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const marks = await readMarks($)
    if (e.props.hasSurvey || marks.length === 0) {
      return next(e)
    }
    const [cursorRowId, mode] = await Promise.all([readCursor($), readMode($)])
    const cursor = indexOfRow(marks, cursorRowId)
    const { Box, Button, Text } = $.ui.resolve(e)
    const modeIndices = indicesOfKind(marks, mode)
    const notchMarks = notchWindow(modeIndices.length, anchorInKind(marks, mode, cursor), e.props.bodyColumns)
      .map(place => marks[modeIndices[place] ?? -1])
      .filter((mark): mark is Mark => mark !== undefined)

    return (
      <Box flexDirection="row" width={e.props.bodyColumns}>
        <Button key={BAND_KEY_PREV} plain label={GLYPH_PREV} action={PREV_MARK_ACTION} onPress={() => hopMark($, HOP_OLDER)} />
        <Text> </Text>
        {notchMarks.map(mark => (
          <Button
            key={`${BAND_KEY_MARK_PREFIX}${mark.rowId}`}
            plain
            label={mark.rowId === cursorRowId ? GLYPH_MARK_CURRENT : GLYPH_MARK}
            onPress={() => jumpToMark($, mark.rowId)}
          />
        ))}
        <Text> </Text>
        <Button key={BAND_KEY_NEXT} plain label={GLYPH_NEXT} action={NEXT_MARK_ACTION} onPress={() => hopMark($, HOP_NEWER)} />
        <Box flexGrow={1} flexShrink={1}>
          <Text dimColor wrap="truncate-end"> {captionOf(marks, mode, cursor)}</Text>
        </Box>
        <Text> </Text>
        <Button key={BAND_KEY_MODE} plain label={MODE_GLYPHS[mode]} action={TOGGLE_MODE_ACTION} onPress={() => toggleMode($)} />
      </Box>
    )
  })
}
