import type { On } from 'claude-code'

import { GLYPH_LEAF_CURRENT, LEAF_MARKER_LABEL } from '../constants'
import { leafIndexOfRow, noteLeafVisibility } from '../leaves/record'

/**
 * Marks each report in the transcript with a dim `◆ leaf N` line above it.
 *
 * The block itself is always what the chain beneath draws (`await next(e)`),
 * so another mod that redraws reply blocks keeps working under the marker.
 */
export function registerLeafMarker(on: On): void {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary === true) {
      return next(e)
    }
    const leafIndex = await leafIndexOfRow($, e.requestId)
    if (leafIndex === null) {
      return next(e)
    }
    noteLeafVisibility(e.requestId, e.props.onScreen)
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Text dimColor>
          {GLYPH_LEAF_CURRENT} {LEAF_MARKER_LABEL} {leafIndex + 1}
        </Text>
        {await next(e)}
      </Box>
    )
  })
}
