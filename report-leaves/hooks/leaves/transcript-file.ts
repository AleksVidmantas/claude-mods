import type { EngineInterface } from 'claude-code'

import { TRANSCRIPT_READ_CHUNK_BYTES } from '../constants'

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

/** The session's transcript file, or null when there is none yet. */
export async function transcriptPathOf($: EngineInterface): Promise<string | null> {
  const { transcriptPath } = await $.session.info()
  if (transcriptPath.length === 0 || !(await $.fs.exists(transcriptPath))) {
    return null
  }
  return transcriptPath
}

/**
 * Streams a JSONL file through `onLine` in byte ranges. Each range is decoded
 * only up to its last line break; the bytes after it carry into the next range,
 * so no character or line is ever cut.
 */
export async function forEachLine($: EngineInterface, path: string, onLine: (line: string) => void): Promise<void> {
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
