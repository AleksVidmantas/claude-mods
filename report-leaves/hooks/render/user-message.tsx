import type { On } from 'claude-code'

import { markOfDrawnRow, noteMarkView } from '../leaves/rows'

/**
 * Follows where the person's messages (input marks) sit in the viewport, so
 * the band's current notch and the hops follow scrolling. It draws nothing of
 * its own: the row is always what the chain beneath draws.
 *
 * A message typed while Claude worked is drawn under its attachment row's
 * uuid, which is the uuid its mark stands at, as a typed prompt's is; a prompt
 * with an image is drawn block by block under ids derived from its uuid.
 */
export function registerInputVisibility(on: On): void {
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const drawn = await markOfDrawnRow($, e.requestId, 'input')
    if (drawn !== null) {
      noteMarkView($, drawn.mark.rowId, e.props.onScreen)
    }
    return next(e)
  })
}
