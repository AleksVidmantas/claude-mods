import type { EngineInterface } from 'claude-code'

import { MAX_REPORT_MARKDOWN_ENTRIES } from '../constants'
import { ANSWER_TEXT_JOINER } from './transcript'
import { forEachLine, transcriptPathOf } from './transcript-file'
import { BLOCK_TEXT, ROW_TYPE_ASSISTANT, blocksOf, parseRow } from './transcript-row'
import type { TranscriptRow } from './transcript-row'

/**
 * Each report's whole markdown by its rowId, for the copy button: filled by
 * the rebuild and by each report recorded live. Kept in the module, not
 * `$.state`: it is large, only a press reads it, and a hot reload that empties
 * it costs one transcript read per copy (`reportMarkdownOf` refills it).
 */
const markdownByRowId: Map<string, string> = new Map()

function dropOldest(): void {
  while (markdownByRowId.size > MAX_REPORT_MARKDOWN_ENTRIES) {
    const oldest = markdownByRowId.keys().next()
    if (oldest.done === true) {
      return
    }
    markdownByRowId.delete(oldest.value)
  }
}

/** Replaces every kept report's markdown: a rebuild from the transcript. */
export function replaceReportMarkdown(entries: ReadonlyMap<string, string>): void {
  markdownByRowId.clear()
  entries.forEach((markdown, rowId) => markdownByRowId.set(rowId, markdown))
  dropOldest()
}

/** Keeps one report's markdown (the oldest drop past the cap). */
export function rememberReportMarkdown(rowId: string, markdown: string): void {
  markdownByRowId.delete(rowId)
  markdownByRowId.set(rowId, markdown)
  dropOldest()
}

/**
 * Collects one answer's text from the transcript: the text blocks of the
 * assistant message whose first text block is row `rowId`, joined as the
 * rebuild joins them. Only lines naming the row or its message are parsed.
 */
class AnswerTextCollector {
  private readonly rowId: string
  private messageId: string | null = null
  private readonly parts: string[] = []

  constructor(rowId: string) {
    this.rowId = rowId
  }

  addLine(line: string): void {
    const marker = this.messageId ?? this.rowId
    if (!line.includes(marker)) {
      return
    }
    const row = parseRow(line)
    if (row === null || row.type !== ROW_TYPE_ASSISTANT || row.isSidechain === true) {
      return
    }
    if (this.messageId === null && row.uuid === this.rowId) {
      this.messageId = row.message?.id ?? null
      this.addTextOf(row)
      return
    }
    if (this.messageId !== null && row.message?.id === this.messageId) {
      this.addTextOf(row)
    }
  }

  text(): string | null {
    return this.parts.length === 0 ? null : this.parts.join(ANSWER_TEXT_JOINER)
  }

  private addTextOf(row: TranscriptRow): void {
    for (const block of blocksOf(row)) {
      if (block.type === BLOCK_TEXT && (block.text ?? '').trim().length > 0) {
        this.parts.push(block.text ?? '')
      }
    }
  }
}

/** A report's whole markdown: kept, else read from the transcript (and kept); null when not found. */
export async function reportMarkdownOf($: EngineInterface, rowId: string): Promise<string | null> {
  const kept = markdownByRowId.get(rowId)
  if (kept !== undefined) {
    return kept
  }
  const path = await transcriptPathOf($)
  if (path === null) {
    return null
  }
  const collector = new AnswerTextCollector(rowId)
  await forEachLine($, path, line => collector.addLine(line))
  const text = collector.text()
  if (text !== null) {
    rememberReportMarkdown(rowId, text)
  }
  return text
}
