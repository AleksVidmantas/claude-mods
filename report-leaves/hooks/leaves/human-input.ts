import {
  BLOCK_TOOL_RESULT,
  ROW_TYPE_ATTACHMENT,
  ROW_TYPE_USER,
  blocksOf,
  blocksOfContent,
  textOfBlocks,
} from './transcript-row'
import type { TranscriptRow } from './transcript-row'

// ── What the transcript file stores ─────────────────────────────────────────

/** The transcript's stamp on a row the person sent: at the terminal, or through Remote Control. */
const STORED_HUMAN_ORIGIN_KIND = 'human'
/** `promptSource` of a prompt the person typed, on rows stored before origins were stamped. */
const UNSTAMPED_HUMAN_PROMPT_SOURCES: ReadonlySet<unknown> = new Set(['typed', 'queued'])
/** The attachment a message the person sent mid-turn is stored as. */
const QUEUED_COMMAND = 'queued_command'
/** `commandMode` of a queued prompt (a notification's is `task-notification`). */
const QUEUED_PROMPT_MODE = 'prompt'

// ── What `session.append` hands a hook ──────────────────────────────────────

/** `origin.kind` of the person's own message, live: typed at the terminal, or through Remote Control. */
const LIVE_HUMAN_ORIGIN_KINDS: ReadonlySet<string> = new Set(['composer', 'bridge'])
const DOOR_PROMPT = 'prompt'
/** The door a message delivered into a running turn comes in by. */
const DOOR_DELIVERY = 'delivery'
const MESSAGE_TYPE_USER = 'user'
const MESSAGE_TYPE_ATTACHMENT = 'attachment'

/**
 * A delivered message's text is the engine's reminder around the person's
 * words: the words sit between this lead line and the trailing explanation.
 */
const DELIVERY_LEAD = 'The user sent a new message while you were working:'
const DELIVERY_TRAILER = '\n\nThis is how Claude Code surfaces'
const REMINDER_TAG = /<\/?system-reminder>/g
const TEXT_JOINER = '\n'

// ── Transcript rows ─────────────────────────────────────────────────────────

function isHumanStamp(origin: TranscriptRow['origin']): boolean {
  return typeof origin === 'object' && origin !== null && origin.kind === STORED_HUMAN_ORIGIN_KIND
}

/** A prompt the person typed, stored before rows carried an origin. */
export function isUnstampedHumanPrompt(row: TranscriptRow): boolean {
  const hasOrigin = row.origin !== undefined && row.origin !== null
  return row.type === ROW_TYPE_USER && !hasOrigin && row.isMeta !== true && UNSTAMPED_HUMAN_PROMPT_SOURCES.has(row.promptSource)
}

function textOfHumanPrompt(row: TranscriptRow): string | null {
  if (row.type !== ROW_TYPE_USER || row.isMeta === true) {
    return null
  }
  const blocks = blocksOf(row)
  if (blocks.some(block => block.type === BLOCK_TOOL_RESULT)) {
    return null
  }
  if (!isHumanStamp(row.origin) && !isUnstampedHumanPrompt(row)) {
    return null
  }
  return textOfBlocks(blocks, TEXT_JOINER)
}

function textOfHumanDelivery(row: TranscriptRow): string | null {
  const attachment = row.attachment
  if (row.type !== ROW_TYPE_ATTACHMENT || attachment?.type !== QUEUED_COMMAND || attachment.isMeta === true) {
    return null
  }
  const hasOrigin = attachment.origin !== undefined && attachment.origin !== null
  // Unstamped attachments predate origins: a queued prompt was the person's then.
  const isHuman = hasOrigin ? isHumanStamp(attachment.origin) : attachment.commandMode === QUEUED_PROMPT_MODE
  if (!isHuman) {
    return null
  }
  return textOfBlocks(blocksOfContent(attachment.prompt), TEXT_JOINER)
}

/**
 * The text of a message the person sent, or null when the row is anything
 * else: a typed (or queued) prompt, or a message typed while Claude worked
 * (a `queued_command` attachment). Task notifications, tool results, meta
 * rows, commands and every machine-made prompt are not the person's.
 */
export function humanInputTextOfRow(row: TranscriptRow): string | null {
  return textOfHumanPrompt(row) ?? textOfHumanDelivery(row)
}

// ── Live rows ───────────────────────────────────────────────────────────────

/** The fields of a `session.append` input this check reads. */
export type AppendedRow = {
  door: string
  origin: { kind: string }
  message: {
    type: string
    name?: string
    isMeta?: true
    content: readonly { type: string; text?: unknown }[]
  }
}

function textOfContent(content: AppendedRow['message']['content']): string {
  return content
    .filter(block => block.type === 'text' && typeof block.text === 'string')
    .map(block => String(block.text))
    .join(TEXT_JOINER)
}

/** The person's words inside a delivery's reminder; the whole text, unwrapped, when its framing changed. */
export function unwrapDeliveredText(rendered: string): string {
  const leadAt = rendered.indexOf(DELIVERY_LEAD)
  if (leadAt < 0) {
    return rendered.replace(REMINDER_TAG, '').trim()
  }
  const body = rendered.slice(leadAt + DELIVERY_LEAD.length)
  const trailerAt = body.indexOf(DELIVERY_TRAILER)
  return (trailerAt < 0 ? body : body.slice(0, trailerAt)).replace(REMINDER_TAG, '').trim()
}

/**
 * The text of a message the person just sent, from the row `session.append`
 * is storing, or null when it is anything else: a prompt (door `prompt`), or
 * a message delivered into the running turn (door `delivery`, a
 * `queued_command` attachment, which the engine reports under the sender's
 * origin). Callers check `agentId` themselves: only main's rows count.
 */
export function humanInputTextOfAppend(row: AppendedRow): string | null {
  if (!LIVE_HUMAN_ORIGIN_KINDS.has(row.origin.kind)) {
    return null
  }
  const { message } = row
  if (row.door === DOOR_PROMPT && message.type === MESSAGE_TYPE_USER && message.isMeta !== true) {
    return textOfContent(message.content)
  }
  if (row.door === DOOR_DELIVERY && message.type === MESSAGE_TYPE_ATTACHMENT && message.name === QUEUED_COMMAND) {
    return unwrapDeliveredText(textOfContent(message.content))
  }
  return null
}
