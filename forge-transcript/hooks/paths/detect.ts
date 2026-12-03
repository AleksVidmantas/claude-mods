import { FILE_URL_SCHEME, MAX_HREF_CHARS, MAX_PRESSABLE_LINKS, PATH_ROOTS } from '../constants'

/** A reply's markdown with its paths turned into links, and those links' targets. */
export type LinkedText = {
  text: string
  hrefs: readonly string[]
}

/**
 * Draws one found path as markdown. `displayed` is the path as written (any
 * `:line` suffix kept); `isCodeSpan` is true when it stood alone in backticks.
 * Null leaves the original text in place.
 */
export type PathRenderer = (displayed: string, isCodeSpan: boolean) => string | null

const ROOT_ALTERNATION = PATH_ROOTS.join('|')
const FENCE_LINE = /^\s*(```|~~~)/
/** Spans left alone: inline code, existing links, autolinks, URLs. */
const PROTECTED_SPAN = /(`[^`\n]+`|!?\[[^\]\n]*\]\([^)\n]*\)|<[a-z]+:[^>\n]*>|\b[a-z][a-z0-9+.-]*:\/\/\S+)/gi
/** A bare absolute or home-relative path outside code. */
const BARE_PATH = new RegExp(
  `(?<![\\w.~/\\\\-])((?:~|/(?:${ROOT_ALTERNATION}))(?:/[^\\s\`'"<>()\\[\\]{}|,;*]+)+)`,
  'g',
)
/** An inline code span whose whole content is one path (spaces allowed). */
const CODE_PATH = new RegExp(`^(?:~|/(?:${ROOT_ALTERNATION}))(?:/[^\`\\n<>|*]*)+$`)
const TRAILING_PUNCTUATION = /[.,:;!?]+$/
/** `file:line` or `file:line:col`, as replies cite code. */
const LINE_SUFFIX = /:\d+(?::\d+)?$/
const CODE_SPAN = /^`([^`\n]+)`$/

/** The filesystem path a displayed path names: its `:line` suffix dropped. */
export function pathOfDisplayed(displayed: string): string {
  return displayed.replace(LINE_SUFFIX, '')
}

/** The `:line` or `:line:col` suffix a displayed path carries, else "". */
export function lineSuffixOf(displayed: string): string {
  return LINE_SUFFIX.exec(displayed)?.[0] ?? ''
}

/** A path as a `file:` link target; `~` stays literal and is expanded on press. */
export function hrefOfPath(path: string): string {
  return `${FILE_URL_SCHEME}${encodeURI(path)}`
}

/** The path a pressed `file:` link names. */
export function pathOfHref(href: string): string | null {
  if (!href.startsWith(FILE_URL_SCHEME)) {
    return null
  }
  return decodeURI(href.slice(FILE_URL_SCHEME.length))
}

/** Walks a reply's prose (never fenced code) and hands each path to a renderer. */
class PathRewriter {
  constructor(private readonly render: PathRenderer) {}

  rewriteMarkdown(markdown: string): string {
    let isInFence = false
    const lines = markdown.split('\n').map(line => {
      if (FENCE_LINE.test(line)) {
        isInFence = !isInFence
        return line
      }
      return isInFence ? line : this.rewriteLine(line)
    })
    return lines.join('\n')
  }

  /** Protected spans are kept, unless one is a code span holding only a path. */
  private rewriteLine(line: string): string {
    return line
      .split(PROTECTED_SPAN)
      .map((piece, index) => {
        const isProtectedSpan = index % 2 === 1
        return isProtectedSpan ? this.rewriteCodeSpan(piece) : this.rewriteBarePaths(piece)
      })
      .join('')
  }

  private rewriteCodeSpan(span: string): string {
    const content = CODE_SPAN.exec(span)?.[1]
    if (content === undefined || !CODE_PATH.test(content)) {
      return span
    }
    return this.render(content, true) ?? span
  }

  private rewriteBarePaths(prose: string): string {
    return prose.replace(BARE_PATH, (match: string) => {
      const displayed = match.replace(TRAILING_PUNCTUATION, '')
      const trailing = match.slice(displayed.length)
      if (displayed.length <= 1) {
        return match
      }
      const rendered = this.render(displayed, false)
      return rendered === null ? match : `${rendered}${trailing}`
    })
  }
}

/** One source line of a reply, with the paths it names (none inside fenced code). */
export type LinePaths = {
  text: string
  paths: readonly string[]
  isInFence: boolean
}

/** Splits a reply into lines and lists each line's paths, in order, once each. */
export function pathsPerLine(markdown: string): LinePaths[] {
  let isInFence = false
  return markdown.split('\n').map(text => {
    if (FENCE_LINE.test(text)) {
      isInFence = !isInFence
      return { text, paths: [], isInFence: true }
    }
    if (isInFence) {
      return { text, paths: [], isInFence: true }
    }
    const found: string[] = []
    rewritePaths(text, displayed => {
      if (!found.includes(displayed)) {
        found.push(displayed)
      }
      return null
    })
    return { text, paths: found, isInFence: false }
  })
}

/** Rewrites every path in a reply's markdown through `render`. */
export function rewritePaths(markdown: string, render: PathRenderer): string {
  return new PathRewriter(render).rewriteMarkdown(markdown)
}

/** Every path a reply's markdown names, as displayed, in order of appearance. */
export function collectPaths(markdown: string): string[] {
  const found: string[] = []
  rewritePaths(markdown, displayed => {
    found.push(displayed)
    return null
  })
  return found
}

/** Turns every path in a reply's markdown into a pressable `file:` link. */
export function linkPaths(markdown: string): LinkedText {
  const hrefs: Set<string> = new Set()
  const text = rewritePaths(markdown, (displayed, isCodeSpan) => {
    const href = hrefOfPath(pathOfDisplayed(displayed))
    const isOverCap = href.length > MAX_HREF_CHARS || (hrefs.size >= MAX_PRESSABLE_LINKS && !hrefs.has(href))
    if (isOverCap) {
      return null
    }
    hrefs.add(href)
    const label = isCodeSpan ? `\`${displayed}\`` : displayed
    return `[${label}](${href})`
  })
  return { text, hrefs: [...hrefs] }
}
