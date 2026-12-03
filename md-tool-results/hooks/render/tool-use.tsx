import type { EngineInterface, On, RenderSurface } from 'claude-code'

import { COPY_BUTTON_KEY_PREFIX, COPY_BUTTON_LABEL, LINE_BREAK, RESULT_GUTTER } from '../constants'
import { collapse, emptiedResult, markdownOfResult } from '../results/text'

/** Copies a result's raw markdown, the exact text the model read, and says so. */
async function copyRawMarkdown($: EngineInterface, text: string, surface: RenderSurface): Promise<void> {
  const copied = await $.ui.copy({ text, surface })
  const lineCount = text.split(LINE_BREAK).length
  $.ui.toast(copied.isCopied ? `Copied markdown (${lineCount} lines)` : `Could not copy: ${copied.reason}`)
}

/**
 * Draws a markdown result as formatted markdown under the call's row: an MCP
 * tool's markdown, or the output of a shell command that only prints `.md` files. The stored result, which is what the model reads, is never touched:
 * this changes the drawing alone.
 *
 * The call's header is still the engine's (`next` with the result left empty),
 * so it looks as it always does; the result is drawn beneath it.
 */
export function registerMarkdownResults(on: On): void {
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const { tool, input, output, isRunning, isErrored, isInterrupted } = e.props
    if (isRunning || isErrored || isInterrupted) {
      return next(e)
    }
    const text = markdownOfResult(tool, input, output)
    if (text === null) {
      return next(e)
    }
    const isExpanded = e.props.isExpanded !== false
    const { shown, hiddenLines } = isExpanded ? { shown: text, hiddenLines: 0 } : collapse(text)
    const { Box, Button, Markdown, Text } = $.ui.resolve(e)
    const header = await next({ ...e, props: { ...e.props, output: emptiedResult(tool, output) } })

    return (
      <Box flexDirection="column">
        {header}
        <Box flexDirection="row">
          <Text dimColor>{RESULT_GUTTER}</Text>
          <Box flexDirection="column" flexGrow={1}>
            <Markdown text={shown} />
            {hiddenLines > 0 && <Text dimColor>… +{hiddenLines} lines (ctrl+o to expand)</Text>}
            <Button
              key={`${COPY_BUTTON_KEY_PREFIX}${e.requestId}`}
              plain
              label={COPY_BUTTON_LABEL}
              onPress={press => copyRawMarkdown($, text, press.surface)}
            />
          </Box>
        </Box>
      </Box>
    )
  })
}
