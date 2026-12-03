import {
  COLLAPSED_MAX_LINES,
  ENGINE_OUTPUT_PLACEHOLDER,
  LINE_BREAK,
  MARKDOWN_PRINT_COMMAND,
  MARKDOWN_SIGNALS,
  SHELL_TOOL,
  TOOL_NAME_PREFIXES,
} from '../constants'

const BLOCK_TEXT = 'text'

/** Whether an MCP tool's results may be drawn as markdown. */
function isCandidateMcpTool(tool: string): boolean {
  return TOOL_NAME_PREFIXES.some(prefix => tool.startsWith(prefix))
}

/**
 * The text an MCP result carries: a string as is, or the text blocks of a
 * content array joined. Null for anything else (images, structured records).
 */
function resultText(output: unknown): string | null {
  if (typeof output === 'string') {
    return output
  }
  if (!Array.isArray(output)) {
    return null
  }
  const texts: string[] = []
  for (const block of output as readonly unknown[]) {
    const typed = block as { type?: unknown; text?: unknown } | null
    if (typed === null || typed.type !== BLOCK_TEXT || typeof typed.text !== 'string') {
      return null
    }
    texts.push(typed.text)
  }
  return texts.length === 0 ? null : texts.join(LINE_BREAK)
}

function looksLikeMarkdown(text: string): boolean {
  return MARKDOWN_SIGNALS.some(signal => signal.test(text))
}

/** What a collapsed row shows: the first lines, and how many are held back. */
export function collapse(text: string): { shown: string; hiddenLines: number } {
  const lines = text.split(LINE_BREAK)
  if (lines.length <= COLLAPSED_MAX_LINES) {
    return { shown: text, hiddenLines: 0 }
  }
  return { shown: lines.slice(0, COLLAPSED_MAX_LINES).join(LINE_BREAK), hiddenLines: lines.length - COLLAPSED_MAX_LINES }
}

/** A shell call's markdown: the stdout of a command that only prints `.md` files. */
function shellMarkdown(input: unknown, output: unknown): string | null {
  const command = (input as { command?: unknown } | null)?.command
  if (typeof command !== 'string' || !MARKDOWN_PRINT_COMMAND.test(command)) {
    return null
  }
  const result = output as { stdout?: unknown; stderr?: unknown; interrupted?: unknown } | null
  const isClean = result !== null && result.interrupted !== true && (result.stderr ?? '') === ''
  if (!isClean || typeof result.stdout !== 'string' || result.stdout.trim().length === 0) {
    return null
  }
  return result.stdout
}

/** An MCP call's markdown: text that reads as markdown. */
function mcpMarkdown(output: unknown): string | null {
  const text = resultText(output)
  return text !== null && looksLikeMarkdown(text) ? text : null
}

/** The markdown a finished call's result should be drawn as, or null to leave it alone. */
export function markdownOfResult(tool: string, input: unknown, output: unknown): string | null {
  if (tool === SHELL_TOOL) {
    return shellMarkdown(input, output)
  }
  return isCandidateMcpTool(tool) ? mcpMarkdown(output) : null
}

/**
 * The result handed to the engine's own row so it draws the call's header
 * and no result of its own: the tool's output shape, emptied.
 */
export function emptiedResult(tool: string, output: unknown): unknown {
  if (tool === SHELL_TOOL && typeof output === 'object' && output !== null) {
    return { ...output, stdout: '', stderr: '' }
  }
  return ENGINE_OUTPUT_PLACEHOLDER
}
