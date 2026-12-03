import type { EngineInterface } from 'claude-code'

import {
  CLIP_BIN,
  EXPLORER_BIN,
  LAUNCH_TIMEOUT_MS,
  NOTEPAD_BIN,
  NOTEPAD_EXTENSIONS,
  WSLPATH_BIN,
} from '../constants'

const HOME_PREFIX = '~/'

/** What a press on a path does, by what the path names. */
type OpenOutcome = 'notepad' | 'explorer' | 'copied' | 'missing'

/** Expands a leading `~/` against the session's HOME. */
async function expandHome($: EngineInterface, path: string): Promise<string> {
  if (!path.startsWith(HOME_PREFIX)) {
    return path
  }
  const home = await $.env.get('HOME')
  return home === undefined ? path : `${home}/${path.slice(HOME_PREFIX.length)}`
}

/** The Windows form of a WSL path, as `wslpath -w` gives it. */
async function toWindowsPath($: EngineInterface, wslPath: string): Promise<string | null> {
  const result = await $.process.run([WSLPATH_BIN, '-w', wslPath], { timeoutMs: LAUNCH_TIMEOUT_MS })
  const windowsPath = result.stdout.trim()
  return result.exitCode === 0 && windowsPath.length > 0 ? windowsPath : null
}

function opensInNotepad(path: string): boolean {
  const lower = path.toLowerCase()
  return NOTEPAD_EXTENSIONS.some(extension => lower.endsWith(extension))
}

async function launch($: EngineInterface, argv: readonly string[]): Promise<void> {
  await $.process.run(argv, { timeoutMs: LAUNCH_TIMEOUT_MS })
}

/** Copies text to the Windows clipboard through clip.exe. */
async function copyToClipboard($: EngineInterface, text: string): Promise<void> {
  await $.process.run([CLIP_BIN], { stdin: text, timeoutMs: LAUNCH_TIMEOUT_MS })
}

/**
 * Opens a pressed path on the Windows side. Markdown opens in Notepad and a
 * folder in Explorer; any other file has its Windows path copied. The Windows
 * path is copied in every case, so it can be pasted anywhere afterwards.
 */
async function openPath($: EngineInterface, rawPath: string): Promise<{ outcome: OpenOutcome; windowsPath: string }> {
  const wslPath = await expandHome($, rawPath)
  if (!(await $.fs.exists(wslPath))) {
    return { outcome: 'missing', windowsPath: wslPath }
  }
  const windowsPath = (await toWindowsPath($, wslPath)) ?? wslPath
  await copyToClipboard($, windowsPath)

  const stat = await $.fs.stat(wslPath)
  if (stat.kind === 'dir') {
    await launch($, [EXPLORER_BIN, windowsPath])
    return { outcome: 'explorer', windowsPath }
  }
  if (opensInNotepad(wslPath)) {
    await launch($, [NOTEPAD_BIN, windowsPath])
    return { outcome: 'notepad', windowsPath }
  }
  return { outcome: 'copied', windowsPath }
}

const OUTCOME_VERB: Readonly<Record<OpenOutcome, string>> = {
  notepad: 'Opened in Notepad',
  explorer: 'Opened in Explorer',
  copied: 'Copied',
  missing: 'No such path',
}

/** Handles a press on a path link and tells the person what happened. */
export async function pressPath($: EngineInterface, path: string): Promise<void> {
  try {
    const { outcome, windowsPath } = await openPath($, path)
    const copiedNote = outcome === 'missing' || outcome === 'copied' ? '' : ' (path copied)'
    $.ui.toast(`${OUTCOME_VERB[outcome]}: ${windowsPath}${copiedNote}`)
  } catch (error: unknown) {
    $.ui.toast(`Could not open ${path}: ${error instanceof Error ? error.message : String(error)}`)
  }
}
