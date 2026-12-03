import type { Leaf } from '../../types'
import { REPORT_MIN_CHARS, REPORT_MIN_CHARS_WITH_HEADING, TITLE_MAX_CHARS } from '../constants'

const HEADING_LINE = /^#{1,4}\s+(.+?)\s*#*\s*$/m
const MARKDOWN_DECORATION = /[*_`]/g

/** Whether a turn-final answer is a report worth a leaf. */
export function isReport(answer: string): boolean {
  const length = answer.trim().length
  if (length >= REPORT_MIN_CHARS) {
    return true
  }
  return length >= REPORT_MIN_CHARS_WITH_HEADING && HEADING_LINE.test(answer)
}

/** The leaf's label: its first heading, else its first non-empty line. */
export function titleOf(answer: string): string {
  const heading = HEADING_LINE.exec(answer)?.[1]
  const firstLine = answer.split('\n').find(line => line.trim().length > 0) ?? ''
  const raw = (heading ?? firstLine).replace(MARKDOWN_DECORATION, '').trim()
  if (raw.length <= TITLE_MAX_CHARS) {
    return raw
  }
  return `${raw.slice(0, TITLE_MAX_CHARS - 1)}…`
}

export function makeLeaf(rowId: string, answer: string): Leaf {
  return { rowId, title: titleOf(answer) }
}
