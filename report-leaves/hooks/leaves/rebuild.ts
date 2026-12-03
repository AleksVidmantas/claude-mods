import type { EngineInterface, On } from 'claude-code'

import { MAX_MARKS } from '../constants'
import { ActiveChainFilter } from './active-chain'
import { replaceReportMarkdown } from './report-text'
import { publishViewTop } from './publish'
import { replaceMarks } from './state'
import { TranscriptMarkScanner } from './transcript'
import { forEachLine, transcriptPathOf } from './transcript-file'

/** Rebuilds the marks (leaves and inputs) from the conversation's transcript: the source of truth on resume. */
export async function rebuildMarks($: EngineInterface): Promise<void> {
  const path = await transcriptPathOf($)
  if (path === null) {
    return
  }
  // Only the branch the screen shows: rows on abandoned branches cannot be jumped to.
  const chain = new ActiveChainFilter()
  await forEachLine($, path, line => chain.addLine(line))
  const scanner = new TranscriptMarkScanner()
  for (const line of chain.activeLines()) {
    scanner.addLine(line)
  }
  const { marks, reportMarkdown } = scanner.finish()
  replaceReportMarkdown(reportMarkdown)
  await replaceMarks($, marks.slice(-MAX_MARKS))
  await publishViewTop($)
  $.ui.invalidate('ui.render')
}

/** On every start (a resume, a fresh load, a reload), marks come from the transcript. */
export function registerMarkRebuild(on: On): void {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Not awaited: a long transcript must not hold up the first prompt.
    void rebuildMarks($).catch((error: unknown) => {
      $.ui.toast(`report-leaves: could not rebuild leaves: ${error instanceof Error ? error.message : String(error)}`)
    })
    return result
  })
}
