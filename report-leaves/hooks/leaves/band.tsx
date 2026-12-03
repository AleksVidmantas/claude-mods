import type { On } from 'claude-code'

import {
  BAND_KEY_MARK_PREFIX,
  BAND_KEY_MODE,
  BAND_KEY_NEXT,
  BAND_KEY_PREV,
  GLYPH_NEXT,
  GLYPH_PREV,
  MODE_GLYPHS,
  NEXT_MARK_ACTION,
  NOTCH_CONNECTOR,
  PREV_MARK_ACTION,
  TOGGLE_MODE_ACTION,
} from '../constants'
import { bandModel, viewTopOf } from './band-model'
import { hopMark, jumpToMark, toggleMode } from './navigation'
import { HOP_NEWER, HOP_OLDER } from './position'
import { readMarks, readMode, readViewTop } from './state'

/**
 * One row above the prompt: the current mode's marks as a timeline of notches
 * (click one to jump to it), the hop arrows, the current mark's place and
 * title, and at the right end the mode button (🍃 leaves / ✏️ inputs), just
 * left of the engine's `[-]`.
 *
 * It reads the marks, the mode and where the viewport's top is, so it redraws
 * when a mark is recorded, the mode swaps, or the person scrolls.
 */
export function registerMarkBand(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const marks = await readMarks($)
    if (e.props.hasSurvey || marks.length === 0) {
      return next(e)
    }
    const [mode, storedTop] = await Promise.all([readMode($), readViewTop($)])
    const model = bandModel(marks, mode, viewTopOf(marks, storedTop), e.props.bodyColumns)
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="row" width={e.props.bodyColumns}>
        <Button key={BAND_KEY_PREV} plain label={GLYPH_PREV} action={PREV_MARK_ACTION} onPress={() => hopMark($, HOP_OLDER)} />
        <Text> </Text>
        {/* Notches never shrink: a squeezed row drops connectors and the timeline reads wrong. */}
        <Box flexDirection="row" flexShrink={0}>
          {model.notches.flatMap((notch, place) => [
            ...(place === 0 ? [] : [<Text key={`${BAND_KEY_MARK_PREFIX}gap-${notch.rowId}`} dimColor>{NOTCH_CONNECTOR}</Text>]),
            <Button
              key={`${BAND_KEY_MARK_PREFIX}${notch.rowId}`}
              plain
              dimColor={!notch.isCurrent}
              label={notch.glyph}
              onPress={() => jumpToMark($, notch.rowId)}
            />,
          ])}
        </Box>
        <Text> </Text>
        <Button key={BAND_KEY_NEXT} plain label={GLYPH_NEXT} action={NEXT_MARK_ACTION} onPress={() => hopMark($, HOP_NEWER)} />
        <Box flexGrow={1} flexShrink={1} minWidth={0}>
          <Text dimColor wrap="truncate-end"> {model.caption}</Text>
        </Box>
        <Button key={BAND_KEY_MODE} plain label={MODE_GLYPHS[mode]} action={TOGGLE_MODE_ACTION} onPress={() => toggleMode($)} />
        {/* A blank last: a terminal drawing the glyph narrower than laid out shifts this, not text. */}
        <Text> </Text>
      </Box>
    )
  })
}
