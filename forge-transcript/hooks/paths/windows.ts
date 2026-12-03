import type { EngineInterface } from 'claude-code'

import { WINDOWS_DRIVE_MOUNT_ROOT, WSL_UNC_PREFIX } from '../constants'
import { collectPaths, lineSuffixOf, pathOfDisplayed, rewritePaths } from './detect'

const HOME_PREFIX = '~/'
const POSIX_SEPARATOR = '/'
const WINDOWS_SEPARATOR = '\\'
/** `/mnt/c` or `/mnt/c/...`: a Windows drive as WSL mounts it. */
const DRIVE_MOUNT = new RegExp(`^${WINDOWS_DRIVE_MOUNT_ROOT}/([a-zA-Z])(?:/(.*))?$`)
/** A last segment with an extension reads as a file when the path is not on disk. */
const HAS_EXTENSION = /\.[A-Za-z0-9]+$/

/** What a displayed path becomes: the Windows folder to paste, and the file in it. */
type WindowsLocation = {
  folder: string
  /** The file name (with any `:line`), or null when the path is a folder. */
  fileName: string | null
}

/** Session facts the conversion needs; read once, they do not change. */
type HostFacts = { home: string | null; distro: string | null }

let hostFacts: HostFacts | null = null
/** Whether each absolute path is a folder, by path; disk is asked once per path. */
const isFolderByPath: Map<string, boolean> = new Map()

async function readHostFacts($: EngineInterface): Promise<HostFacts> {
  if (hostFacts === null) {
    hostFacts = {
      home: (await $.env.get('HOME')) ?? null,
      distro: (await $.env.get('WSL_DISTRO_NAME')) ?? null,
    }
  }
  return hostFacts
}

function expandHome(path: string, home: string | null): string {
  if (home === null || !path.startsWith(HOME_PREFIX)) {
    return path
  }
  return `${home}/${path.slice(HOME_PREFIX.length)}`
}

/** The Windows spelling of an absolute WSL path; null without a distro to name. */
export function windowsPathOf(absolutePath: string, distro: string | null): string | null {
  const drive = DRIVE_MOUNT.exec(absolutePath)
  if (drive !== null) {
    const rest = (drive[2] ?? '').split(POSIX_SEPARATOR).join(WINDOWS_SEPARATOR)
    return `${(drive[1] ?? '').toUpperCase()}:${WINDOWS_SEPARATOR}${rest}`
  }
  if (distro === null) {
    return null
  }
  return `${WSL_UNC_PREFIX}${distro}${absolutePath.split(POSIX_SEPARATOR).join(WINDOWS_SEPARATOR)}`
}

async function isFolder($: EngineInterface, absolutePath: string): Promise<boolean> {
  const known = isFolderByPath.get(absolutePath)
  if (known !== undefined) {
    return known
  }
  const trimmed = absolutePath.endsWith(POSIX_SEPARATOR) ? absolutePath.slice(0, -1) : absolutePath
  const isOnDisk = await $.fs.exists(trimmed)
  const answer = isOnDisk
    ? (await $.fs.stat(trimmed)).kind === 'dir'
    : absolutePath.endsWith(POSIX_SEPARATOR) || !HAS_EXTENSION.test(trimmed)
  isFolderByPath.set(absolutePath, answer)
  return answer
}

async function locate($: EngineInterface, displayed: string, facts: HostFacts): Promise<WindowsLocation | null> {
  // Outside WSL there is no Windows side to point at (and /mnt/<x> means nothing).
  if (facts.distro === null) {
    return null
  }
  const absolute = expandHome(pathOfDisplayed(displayed), facts.home)
  if (await isFolder($, absolute)) {
    const folder = windowsPathOf(absolute.replace(/\/+$/, ''), facts.distro)
    return folder === null ? null : { folder, fileName: null }
  }
  const cut = absolute.lastIndexOf(POSIX_SEPARATOR)
  const folder = windowsPathOf(absolute.slice(0, cut), facts.distro)
  const fileName = `${absolute.slice(cut + 1)}${lineSuffixOf(displayed)}`
  return folder === null ? null : { folder, fileName }
}

function markdownOf(location: WindowsLocation): string {
  const folder = `\`${location.folder}\``
  return location.fileName === null ? folder : `${folder} \`${location.fileName}\``
}

/**
 * A reply's markdown with each path shown as the Windows folder to paste into
 * Explorer, followed by the file's name when it names a file.
 */
export async function withWindowsFolders($: EngineInterface, markdown: string): Promise<string> {
  const displayedPaths = collectPaths(markdown)
  if (displayedPaths.length === 0) {
    return markdown
  }
  const facts = await readHostFacts($)
  const located: Map<string, WindowsLocation | null> = new Map()
  for (const displayed of displayedPaths) {
    if (!located.has(displayed)) {
      located.set(displayed, await locate($, displayed, facts))
    }
  }
  return rewritePaths(markdown, displayed => {
    const location = located.get(displayed)
    return location === undefined || location === null ? null : markdownOf(location)
  })
}

/**
 * One path as plain text for a note under its line: the Windows folder, then
 * a space and the file name when the path names a file. Null when the path
 * has no Windows spelling.
 */
export async function windowsNoteOf($: EngineInterface, displayed: string): Promise<string | null> {
  const location = await locate($, displayed, await readHostFacts($))
  if (location === null) {
    return null
  }
  return location.fileName === null ? location.folder : `${location.folder} ${location.fileName}`
}
