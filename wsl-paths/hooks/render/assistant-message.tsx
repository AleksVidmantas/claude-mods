import type { On } from 'claude-code'

import { MARKDOWN_KEY_PREFIX, PATH_DISPLAY_MODE, REPLY_BULLET, REPLY_INDENT, REPLY_TEXT_INDENT } from '../constants'
import { annotateWithWindowsPaths } from '../paths/annotate'
import { linkPaths, pathOfHref } from '../paths/detect'
import { pressPath } from '../paths/open'
import { withWindowsFolders } from '../paths/windows'

/**
 * Draws reply blocks that name paths, per PATH_DISPLAY_MODE; every other
 * block is left to the chain beneath untouched.
 *
 * In `annotate` mode the block's first run of markdown is still drawn by the
 * chain beneath (`next` with that run as its text): the engine draws its own
 * bullet, and another mod beneath (a marker above the block) keeps working.
 * Only the runs after it, and the notes, are drawn here.
 */
export function registerPathRendering(on: On): void {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary === true) {
      return next(e)
    }
    const { Box, Markdown, Text } = $.ui.resolve(e)

    if (PATH_DISPLAY_MODE === 'windows-folder') {
      const text = await withWindowsFolders($, e.props.text)
      return text === e.props.text ? next(e) : next({ ...e, props: { ...e.props, text } })
    }

    if (PATH_DISPLAY_MODE === 'annotate') {
      const segments = await annotateWithWindowsPaths($, e.props.text)
      const head = segments?.[0]
      if (segments === null || head === undefined || head.kind !== 'markdown') {
        return next(e)
      }
      const headDrawing = await next({ ...e, props: { ...e.props, text: head.text } })
      return (
        <Box flexDirection="column">
          {headDrawing}
          <Box flexDirection="column" paddingLeft={REPLY_TEXT_INDENT}>
            {segments.slice(1).map(segment =>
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

    // click-to-open: experimental; draws the whole block itself.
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
  })
}
