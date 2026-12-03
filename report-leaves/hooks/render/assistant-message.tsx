import type { EngineInterface, On, RenderSurface } from 'claude-code'

import { COPY_BUTTON_KEY_PREFIX, COPY_BUTTON_LABEL, GLYPH_MARK_CURRENT, LEAF_MARKER_LABEL, LINE_BREAK } from '../constants'
import { reportMarkdownOf } from '../leaves/report-text'
import { noteMarkVisibility, ordinalOfRow } from '../leaves/rows'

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
 * The block itself is always what the chain beneath draws (`await next(e)`),
 * so another mod that redraws reply blocks keeps working under the marker.
 */
export function registerLeafMarker(on: On): void {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary === true) {
      return next(e)
    }
    const place = await ordinalOfRow($, e.requestId, 'leaf')
    if (place === null) {
      return next(e)
    }
    noteMarkVisibility(e.requestId, e.props.onScreen)
    const { Box, Button, Text } = $.ui.resolve(e)
    const { requestId } = e
    const blockText = e.props.text
    return (
      <Box flexDirection="column">
        <Box flexDirection="row">
          <Text dimColor>
            {GLYPH_MARK_CURRENT} {LEAF_MARKER_LABEL} {place.ordinal}{' '}
          </Text>
          <Button
            key={`${COPY_BUTTON_KEY_PREFIX}${requestId}`}
            plain
            dimColor
            label={COPY_BUTTON_LABEL}
            onPress={press => copyReportMarkdown($, requestId, place.ordinal, blockText, press.surface)}
          />
        </Box>
        {await next(e)}
      </Box>
    )
  })
}
