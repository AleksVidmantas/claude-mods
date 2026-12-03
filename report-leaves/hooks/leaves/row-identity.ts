/**
 * How the engine names a drawn row. A message whose blocks it holds together
 * (a reply streamed this session as thinking + text, a prompt with an image)
 * is drawn block by block, each block under a DERIVED id: the row uuid's first
 * 24 characters, then the block's index as 12 hex digits, so the same length
 * as a uuid. Its own scroll lookup matches a uuid to such an id by that
 * prefix, which is why a hop reached such a row while its marker, matched by
 * exact id, was not drawn.
 */
const DERIVED_ID_PREFIX_CHARS = 24

/** Whether a drawn row's requestId names the transcript row `rowId` (exactly, or derived from it). */
export function isSameRow(rowId: string, requestId: string): boolean {
  if (requestId === rowId) {
    return true
  }
  return (
    requestId.length === rowId.length &&
    rowId.length > DERIVED_ID_PREFIX_CHARS &&
    requestId.slice(0, DERIVED_ID_PREFIX_CHARS) === rowId.slice(0, DERIVED_ID_PREFIX_CHARS)
  )
}
