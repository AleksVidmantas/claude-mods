import type { Register } from 'claude-code'

import { registerPathRendering } from './render/assistant-message'

/**
 * wsl-paths: under each line of a reply that names a WSL path, a dim note
 * with its Windows form. Wiring only; each part lives in its folder.
 */
export const register: Register = on => {
  registerPathRendering(on)
}
