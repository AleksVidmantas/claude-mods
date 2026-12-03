import type { On } from 'claude-code'

import { noteMarkVisibility, ordinalOfRow } from '../leaves/rows'

/**
 * Follows which of the person's messages (input marks) the viewport shows, so
 * a hop starts from what is on screen. It draws nothing of its own: the row is
 * always what the chain beneath draws.
 *
 * A message typed while Claude worked is drawn under its attachment row's
 * uuid, which is the uuid its mark stands at, as a typed prompt's is.
 */
export function registerInputVisibility(on: On): void {
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if ((await ordinalOfRow($, e.requestId, 'input')) !== null) {
      noteMarkVisibility(e.requestId, e.props.onScreen)
    }
    return next(e)
  })
}
