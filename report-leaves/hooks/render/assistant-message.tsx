import type { EngineInterface, On, RenderSurface } from 'claude-code'

import { COPY_BUTTON_KEY_PREFIX, COPY_BUTTON_LABEL, GLYPH_LEAF_MARKER, LEAF_MARKER_LABEL, LINE_BREAK } from '../constants'
import { reportMarkdownOf } from '../leaves/report-text'
import { markOfDrawnRow, noteMarkView } from '../leaves/rows'

function lineCountOf(text: string): number {
  return text.split(LINE_BREAK).length
}

/**
 * Copies a report's raw markdown, the whole answer, and says so. When the
 * answer cannot be found (not kept, not in the transcript), it copies the
 * block the button sits on and says that it did.
 */
async function copyReportMarkdown(
  $: EngineInterface,
  rowId: string,
  leafNumber: number,
  blockText: string,
  surface: RenderSurface,
): Promise<void> {
  const whole = await reportMarkdownOf($, rowId)
  const text = whole ?? blockText
  const copied = await $.ui.copy({ text, surface })
  if (!copied.isCopied) {
    $.ui.toast(`Could not copy leaf ${leafNumber}: ${copied.reason}`)
    return
  }
  const what = whole === null ? 'this block only (the whole report was not found)' : 'markdown'
  $.ui.toast(`Copied leaf ${leafNumber} ${what} (${lineCountOf(text)} lines)`)
}

/**
 * Marks each report in the transcript with a dim `◆ leaf N` line above it,
 * and a `⧉ copy markdown` button on that line.
 *
 * A row is matched to its leaf by its transcript uuid, or by the id the
 * engine derives from it when it draws a message block by block (a reply
 * streamed this session as thinking + text): see `row-identity.ts`.
 *
 * The block itself is always what the chain beneath draws (`await next(e)`),
 * so another mod that redraws reply blocks keeps working under the marker.
 */
export function registerLeafMarker(on: On): void {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary === true) {
      return next(e)
    }
    const drawn = await markOfDrawnRow($, e.requestId, 'leaf')
    if (drawn === null) {
      return next(e)
    }
    const { mark, place } = drawn
    noteMarkView($, mark.rowId, e.props.onScreen)
    const { Box, Button, Text } = $.ui.resolve(e)
    const blockText = e.props.text
    return (
      <Box flexDirection="column">
        <Box flexDirection="row">
          <Text dimColor>
            {GLYPH_LEAF_MARKER} {LEAF_MARKER_LABEL} {place.ordinal}{' '}
          </Text>
          <Button
            key={`${COPY_BUTTON_KEY_PREFIX}${mark.rowId}`}
            plain
            dimColor
            label={COPY_BUTTON_LABEL}
            onPress={press => copyReportMarkdown($, mark.rowId, place.ordinal, blockText, press.surface)}
          />
        </Box>
        {await next(e)}
      </Box>
    )
  })
}
