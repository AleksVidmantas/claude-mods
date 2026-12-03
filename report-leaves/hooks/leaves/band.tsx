import type { On } from 'claude-code'

import type { Leaf } from '../../types'
import {
  BAND_KEY_LEAF_PREFIX,
  BAND_KEY_NEXT,
  BAND_KEY_PREV,
  BAND_RESERVED_COLUMNS,
  GLYPH_LEAF,
  GLYPH_LEAF_CURRENT,
  GLYPH_NEXT,
  GLYPH_PREV,
  NEXT_LEAF_ACTION,
  PREV_LEAF_ACTION,
} from '../constants'
import { HOP_NEWER, HOP_OLDER, hopLeaf, jumpToLeaf } from './navigation'
import { readCursor, readLeaves } from './state'

/** The leaf indices whose notches fit, kept around the cursor (else the newest). */
export function notchWindow(count: number, cursor: number | null, bodyColumns: number): number[] {
  const room = Math.max(1, bodyColumns - BAND_RESERVED_COLUMNS)
  const shown = Math.min(count, room)
  const anchor = cursor ?? count - 1
  const start = Math.min(Math.max(0, anchor - Math.floor(shown / 2)), count - shown)
  return Array.from({ length: shown }, (_unused, offset) => start + offset)
}

function captionOf(leaves: readonly Leaf[], cursor: number | null): string {
  if (cursor === null) {
    const noun = leaves.length === 1 ? 'leaf' : 'leaves'
    return `${leaves.length} ${noun} · ctrl+↑ to hop back`
  }
  return `${cursor + 1}/${leaves.length} ${leaves[cursor]?.title ?? ''}`
}

/** One row above the prompt: a notch per report, click one to jump to it. */
export function registerLeafBand(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const leaves = await readLeaves($)
    if (e.props.hasSurvey || leaves.length === 0) {
      return next(e)
    }
    const cursor = await readCursor($)
    const { Box, Button, Text } = $.ui.resolve(e)
    const notches = notchWindow(leaves.length, cursor, e.props.bodyColumns)

    return (
      <Box>
        <Button key={BAND_KEY_PREV} plain label={GLYPH_PREV} action={PREV_LEAF_ACTION} onPress={() => hopLeaf($, HOP_OLDER)} />
        <Text> </Text>
        {notches.map(index => (
          <Button
            key={`${BAND_KEY_LEAF_PREFIX}${leaves[index]?.rowId ?? index}`}
            plain
            label={index === cursor ? GLYPH_LEAF_CURRENT : GLYPH_LEAF}
            onPress={() => jumpToLeaf($, index)}
          />
        ))}
        <Text> </Text>
        <Button key={BAND_KEY_NEXT} plain label={GLYPH_NEXT} action={NEXT_LEAF_ACTION} onPress={() => hopLeaf($, HOP_NEWER)} />
        <Text dimColor wrap="truncate-end"> {captionOf(leaves, cursor)}</Text>
      </Box>
    )
  })
}
