import type { On } from 'claude-code'

import {
  GLYPH_LEAF_CURRENT,
  MARKDOWN_KEY_PREFIX,
  PATH_DISPLAY_MODE,
  REPLY_BULLET,
  REPLY_INDENT,
} from '../constants'
import { leafIndexOfRow, noteLeafVisibility } from '../leaves/record'
import { annotateWithWindowsPaths } from '../paths/annotate'
import { linkPaths, pathOfHref } from '../paths/detect'
import { pressPath } from '../paths/open'
import { withWindowsFolders } from '../paths/windows'

/**
 * Draws assistant reply blocks: paths are shown per PATH_DISPLAY_MODE, and a
 * block that opens a report gets a one-line leaf marker. Blocks with neither
 * are left to the engine untouched.
 */
export function registerAssistantMessage(on: On): void {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const isSummary = e.props.isSummary === true
    const leafIndex = isSummary ? null : await leafIndexOfRow($, e.requestId)
    if (leafIndex !== null) {
      noteLeafVisibility(e.requestId, e.props.onScreen)
    }
    const { Box, Markdown, Text } = $.ui.resolve(e)

    /** The block itself: the engine's drawing, over rewritten text where paths need it. */
    const drawBody = async (): Promise<ReturnType<typeof next>> => {
      if (isSummary) {
        return next(e)
      }
      if (PATH_DISPLAY_MODE === 'annotate') {
        const segments = await annotateWithWindowsPaths($, e.props.text)
        if (segments === null) {
          return next(e)
        }
        return (
          <Box flexDirection="row">
            <Text>{e.props.isFirstOfReply ? REPLY_BULLET : REPLY_INDENT}</Text>
            <Box flexDirection="column" flexGrow={1}>
              {segments.map(segment =>
                segment.kind === 'markdown' ? (
                  <Markdown text={segment.text} />
                ) : (
                  <Box flexDirection="column" paddingLeft={segment.indent}>
                    {segment.notes.map(note => (
                      <Text dimColor>{note}</Text>
                    ))}
                  </Box>
                ),
              )}
            </Box>
          </Box>
        )
      }
      if (PATH_DISPLAY_MODE === 'windows-folder') {
        const text = await withWindowsFolders($, e.props.text)
        return text === e.props.text ? next(e) : next({ ...e, props: { ...e.props, text } })
      }
      const linked = linkPaths(e.props.text)
      if (linked.hrefs.length === 0) {
        return next(e)
      }
      return (
        <Box flexDirection="row">
          <Text>{e.props.isFirstOfReply ? REPLY_BULLET : REPLY_INDENT}</Text>
          <Box flexDirection="column" flexGrow={1}>
            <Markdown
              key={`${MARKDOWN_KEY_PREFIX}${e.requestId}`}
              text={linked.text}
              pressableLinks={linked.hrefs}
              onLinkPress={link => {
                const path = pathOfHref(link.href)
                return path === null ? undefined : pressPath($, path)
              }}
            />
          </Box>
        </Box>
      )
    }

    const body = await drawBody()
    if (leafIndex === null) {
      return body
    }
    return (
      <Box flexDirection="column">
        <Text dimColor>
          {GLYPH_LEAF_CURRENT} leaf {leafIndex + 1}
        </Text>
        {body}
      </Box>
    )
  })
}
