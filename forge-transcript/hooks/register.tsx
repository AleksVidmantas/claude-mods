import type { Register } from 'claude-code'

import { registerLeafBand } from './leaves/band'
import { registerLeafRebuild } from './leaves/rebuild'
import { registerLeafRecorder } from './leaves/record'
import { registerAssistantMessage } from './render/assistant-message'

/**
 * forge-transcript: report leaves you can hop between, and WSL paths that
 * open on the Windows side. Wiring only; each feature lives in its folder.
 */
export const register: Register = on => {
  registerLeafRebuild(on)
  registerLeafRecorder(on)
  registerLeafBand(on)
  registerAssistantMessage(on)
}
