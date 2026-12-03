/** MCP tools whose results may be drawn as markdown, by name prefix. */
export const TOOL_NAME_PREFIXES: readonly string[] = ['mcp__']

/**
 * A result is drawn as markdown only when one of its lines reads as markdown
 * structure: a heading, or a `**key:** value` line. Plain text, JSON and
 * logs stay as the tool's own renderer draws them.
 */
export const MARKDOWN_SIGNALS: readonly RegExp[] = [/^#{1,6}\s+\S/m, /^\*\*[^*\n]+:\*\*/m]

/** Lines shown while a row is collapsed (ctrl+o, or `verbose`, shows all). */
export const COLLAPSED_MAX_LINES = 12

/** The engine's result gutter (`  ⎿  `), drawn beside the result. */
export const RESULT_GUTTER = '  ⎿  '

/** What the engine's own result line is given, so only the call header is drawn there. */
export const ENGINE_OUTPUT_PLACEHOLDER = ''

export const LINE_BREAK = '\n'

/** The shell tool whose output may be drawn as markdown. */
export const SHELL_TOOL = 'Bash'
/**
 * A shell command that only prints markdown files: `cat`, `head` or `tail`,
 * any flags, then one or more `.md`/`.markdown` paths (quoted or bare), and
 * nothing else (no pipes, redirects or chained commands).
 */
export const MARKDOWN_PRINT_COMMAND =
  /^\s*(?:cat|head|tail)(?:\s+-[\w-]+(?:\s+\d+)?)*(?:\s+(?:"[^"\n]+\.(?:md|markdown)"|'[^'\n]+\.(?:md|markdown)'|[^\s|;&<>'"`$()]+\.(?:md|markdown)))+\s*$/

/** The button under a formatted result that copies its raw markdown. */
export const COPY_BUTTON_LABEL = '⧉ copy markdown'
export const COPY_BUTTON_KEY_PREFIX = 'copy-md-'
