import type { Register } from 'claude-code'

import { registerMarkdownResults } from './render/tool-use'

/** md-tool-results: MCP results that are markdown, drawn formatted. Wiring only. */
export const register: Register = on => {
  registerMarkdownResults(on)
}
