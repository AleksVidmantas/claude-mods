import type { EngineInterface } from 'claude-code'

import { pathsPerLine } from './detect'
import type { LinePaths } from './detect'
import { windowsNoteOf } from './windows'

/** A run of the reply's own markdown, drawn as written. */
export type MarkdownSegment = { kind: 'markdown'; text: string }
/** Dim lines under a source line: each path it names, in its Windows form. */
export type NoteSegment = { kind: 'note'; indent: number; notes: readonly string[] }
export type AnnotatedSegment = MarkdownSegment | NoteSegment

const LINE_JOINER = '\n'
/** A table row: notes wait until the table ends so its rows stay together. */
const TABLE_ROW = /^\s*\|/
/** Leading space and any list marker, so a note lines up under the item's text. */
const LINE_LEAD = /^(\s*)((?:[-*+]|\d+[.)])\s+)?/

function indentOf(line: string): number {
  return LINE_LEAD.exec(line)?.[0].length ?? 0
}

/** Builds the reply as segments; the reply's own text is never changed. */
class SegmentBuilder {
  private readonly segments: AnnotatedSegment[] = []
  private markdownLines: string[] = []
  private pendingNotes: string[] = []
  private pendingIndent = 0

  addLine(line: LinePaths, notes: readonly string[]): void {
    const isTableRow = TABLE_ROW.test(line.text)
    // Notes held for a table go right after it, before the next line.
    if (!isTableRow) {
      this.flushNotes()
    }
    this.markdownLines.push(line.text)
    if (notes.length > 0 && this.pendingNotes.length === 0) {
      this.pendingIndent = indentOf(line.text)
    }
    this.pendingNotes.push(...notes.filter(note => !this.pendingNotes.includes(note)))
    if (!isTableRow) {
      this.flushNotes()
    }
  }

  finish(): AnnotatedSegment[] {
    this.flushNotes()
    this.flushMarkdown()
    return this.segments
  }

  private flushNotes(): void {
    if (this.pendingNotes.length === 0) {
      return
    }
    this.flushMarkdown()
    this.segments.push({ kind: 'note', indent: this.pendingIndent, notes: this.pendingNotes })
    this.pendingNotes = []
  }

  private flushMarkdown(): void {
    if (this.markdownLines.length === 0) {
      return
    }
    this.segments.push({ kind: 'markdown', text: this.markdownLines.join(LINE_JOINER) })
    this.markdownLines = []
  }
}

/**
 * The reply split so each line that names a path is followed by a note with
 * its Windows form. Null when no line names a path: the engine draws as usual.
 */
export async function annotateWithWindowsPaths(
  $: EngineInterface,
  markdown: string,
): Promise<AnnotatedSegment[] | null> {
  const lines = pathsPerLine(markdown)
  if (lines.every(line => line.paths.length === 0)) {
    return null
  }
  const builder = new SegmentBuilder()
  for (const line of lines) {
    const notes: string[] = []
    for (const displayed of line.paths) {
      const note = await windowsNoteOf($, displayed)
      if (note !== null) {
        notes.push(note)
      }
    }
    builder.addLine(line, notes)
  }
  return builder.finish()
}
