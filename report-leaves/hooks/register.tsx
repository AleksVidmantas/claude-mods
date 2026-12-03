import type { Register } from 'claude-code'

import { registerLeafBand } from './leaves/band'
import { registerLeafRebuild } from './leaves/rebuild'
import { registerLeafRecorder } from './leaves/record'
import { registerLeafMarker } from './render/assistant-message'

/**
 * report-leaves: Claude's reports become leaves you can hop between.
 * Wiring only; each part lives in its folder.
 */
export const register: Register = on => {
  registerLeafRebuild(on)
  registerLeafRecorder(on)
  registerLeafBand(on)
  registerLeafMarker(on)
}
