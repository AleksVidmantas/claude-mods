import type { EngineInterface, On } from 'claude-code'

import { MAX_LEAVES, TRANSCRIPT_READ_CHUNK_BYTES } from '../constants'
import { replaceLeaves, setCursor } from './state'
import { TranscriptLeafScanner } from './transcript'

const LINE_BREAK = '\n'
/** UTF-8 never uses this byte inside a multi-byte character, so cutting after it is safe. */
const LINE_BREAK_BYTE = 0x0a

function bytesOfBase64(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function concatBytes(head: Uint8Array, tail: Uint8Array): Uint8Array {
  const joined = new Uint8Array(head.length + tail.length)
  joined.set(head, 0)
  joined.set(tail, head.length)
  return joined
}

/**
 * Streams a JSONL file through `onLine` in byte ranges. Each range is decoded
 * only up to its last line break; the bytes after it carry into the next range,
 * so no character or line is ever cut.
 */
async function forEachLine($: EngineInterface, path: string, onLine: (line: string) => void): Promise<void> {
  const { size } = await $.fs.stat(path)
  const decoder = new TextDecoder()
  let carry: Uint8Array = new Uint8Array(0)
  for (let offset = 0; offset < size; offset += TRANSCRIPT_READ_CHUNK_BYTES) {
    const { base64 } = await $.fs.read(path, { as: 'bytes', offset, length: TRANSCRIPT_READ_CHUNK_BYTES })
    const bytes = concatBytes(carry, bytesOfBase64(base64))
    const cut = bytes.lastIndexOf(LINE_BREAK_BYTE) + 1
    decoder.decode(bytes.subarray(0, cut)).split(LINE_BREAK).forEach(onLine)
    carry = bytes.slice(cut)
  }
  onLine(decoder.decode(carry))
}

/** Rebuilds the leaves from the conversation's transcript: the source of truth on resume. */
export async function rebuildLeaves($: EngineInterface): Promise<void> {
  const { transcriptPath } = await $.session.info()
  if (transcriptPath.length === 0 || !(await $.fs.exists(transcriptPath))) {
    return
  }
  const scanner = new TranscriptLeafScanner()
  await forEachLine($, transcriptPath, line => scanner.addLine(line))
  await replaceLeaves($, scanner.finish().slice(-MAX_LEAVES))
  await setCursor($, null)
  $.ui.invalidate('ui.render')
}

/** On every start (a resume, a fresh load, a reload), leaves come from the transcript. */
export function registerLeafRebuild(on: On): void {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Not awaited: a long transcript must not hold up the first prompt.
    void rebuildLeaves($).catch((error: unknown) => {
      $.ui.toast(`forge-transcript: could not rebuild leaves: ${error instanceof Error ? error.message : String(error)}`)
    })
    return result
  })
}
