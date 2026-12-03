import type { Mark } from '../../types'
import { INPUT_TITLE_WITHOUT_TEXT, REPORT_MIN_CHARS, REPORT_MIN_CHARS_WITH_HEADING, TITLE_MAX_CHARS } from '../constants'

const HEADING_LINE = /^#{1,4}\s+(.+?)\s*#*\s*$/m
const MARKDOWN_DECORATION = /[*_`]/g
/** A line that is one markup tag and nothing else (`<pasted_content id="...">`): no title. */
const TAG_ONLY_LINE = /^<[^>]+>$/
const WHITESPACE_RUN = /\s+/g

/** Whether a turn-final answer is a report worth a leaf. */
export function isReport(answer: string): boolean {
  const length = answer.trim().length
  if (length >= REPORT_MIN_CHARS) {
    return true
  }
  return length >= REPORT_MIN_CHARS_WITH_HEADING && HEADING_LINE.test(answer)
}

function truncateTitle(raw: string): string {
  if (raw.length <= TITLE_MAX_CHARS) {
    return raw
  }
  return `${raw.slice(0, TITLE_MAX_CHARS - 1)}…`
}

function nonEmptyLines(text: string): string[] {
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
}

/** A report's label: its first heading, else its first non-empty line. */
export function titleOfReport(answer: string): string {
  const heading = HEADING_LINE.exec(answer)?.[1]
  const firstLine = nonEmptyLines(answer)[0] ?? ''
  return truncateTitle((heading ?? firstLine).replace(MARKDOWN_DECORATION, '').trim())
}

/** An input's label: its first line of words, skipping lines that are a lone tag. */
export function titleOfInput(text: string): string {
  const lines = nonEmptyLines(text)
  const firstLine = lines.find(line => !TAG_ONLY_LINE.test(line)) ?? lines[0]
  if (firstLine === undefined) {
    return INPUT_TITLE_WITHOUT_TEXT
  }
  return truncateTitle(firstLine.replace(WHITESPACE_RUN, ' '))
}

export function makeReportMark(rowId: string, answer: string): Mark {
  return { kind: 'leaf', rowId, title: titleOfReport(answer) }
}

export function makeInputMark(rowId: string, text: string): Mark {
  return { kind: 'input', rowId, title: titleOfInput(text) }
}
