import type { Register } from 'claude-code'

import { registerMarkBand } from './leaves/band'
import { registerMarkRebuild } from './leaves/rebuild'
import { registerMarkRecorder } from './leaves/record'
import { registerLeafMarker } from './render/assistant-message'
import { registerInputVisibility } from './render/user-message'

/**
 * report-leaves: Claude's reports (leaves) and the person's own messages
 * (inputs) become marks you can hop between. Wiring only; each part lives in
 * its folder.
 */
export const register: Register = on => {
  registerMarkRebuild(on)
  registerMarkRecorder(on)
  registerMarkBand(on)
  registerLeafMarker(on)
  registerInputVisibility(on)
}
