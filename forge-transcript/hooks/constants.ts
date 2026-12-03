/** Plugin identity: the key of this mod's `$.state` contract. */
export const PLUGIN_NAME = 'forge-transcript'

// ── Leaves: what counts as a report ─────────────────────────────────────────

/** A turn-final answer at least this long is a report. */
export const REPORT_MIN_CHARS = 700
/** A turn-final answer with a markdown heading counts from this length. */
export const REPORT_MIN_CHARS_WITH_HEADING = 200
/** Leaves kept per session; the oldest drop first. */
export const MAX_LEAVES = 500
/** Bytes per transcript read when rebuilding leaves: the engine's 4 MiB cap. */
export const TRANSCRIPT_READ_CHUNK_BYTES = 4 * 1024 * 1024
/** Longest leaf title shown in the band. */
export const TITLE_MAX_CHARS = 48

// ── Leaves: band and keys ───────────────────────────────────────────────────

/**
 * Engine keybinding actions the band's prev/next Buttons borrow. These
 * actions only have an engine handler while the diff view is open, so in the
 * transcript the chord the person bound to them presses our Buttons instead.
 * Bound in ~/.claude/keybindings.json (ctrl+pageup / ctrl+pagedown).
 */
export const PREV_LEAF_ACTION = 'app:diffFileListUp'
export const NEXT_LEAF_ACTION = 'app:diffFileListDown'

export const BAND_KEY_PREV = 'leaf-prev'
export const BAND_KEY_NEXT = 'leaf-next'
export const BAND_KEY_LEAF_PREFIX = 'leaf-'

export const GLYPH_LEAF = '◇'
export const GLYPH_LEAF_CURRENT = '◆'
export const GLYPH_PREV = '‹'
export const GLYPH_NEXT = '›'

/** Columns the band reserves for its arrows, counter and title. */
export const BAND_RESERVED_COLUMNS = 24

// ── Paths: detection and opening ────────────────────────────────────────────

/**
 * How paths in replies are drawn.
 * - `annotate`: the reply is drawn exactly as written; under each line that
 *   names a path, a dim note gives its Windows form (`<folder> <file>`).
 * - `windows-folder`: each path shows as the Windows folder to paste into
 *   Explorer (`\\wsl.localhost\<distro>\...` or `C:\...`), then the file name.
 * - `click-to-open`: paths become links; a click opens .md in Notepad, a folder
 *   in Explorer. Parked: the terminal answers some clicks with "This link type
 *   is currently not supported".
 */
export type PathDisplayMode = 'annotate' | 'windows-folder' | 'click-to-open'
export const PATH_DISPLAY_MODE: PathDisplayMode = 'annotate'

/** Where WSL mounts Windows drives, and the UNC root Windows reaches WSL by. */
export const WINDOWS_DRIVE_MOUNT_ROOT = '/mnt'
export const WSL_UNC_PREFIX = '\\\\wsl.localhost\\'

/** Top-level directories whose absolute paths are made clickable. */
export const PATH_ROOTS: readonly string[] = [
  'home', 'mnt', 'tmp', 'etc', 'usr', 'opt', 'var', 'root', 'srv', 'run', 'snap',
]

/** Extensions opened in Notepad (Windows 11 Notepad renders markdown). */
export const NOTEPAD_EXTENSIONS: readonly string[] = ['.md', '.markdown']

export const WSLPATH_BIN = 'wslpath'
export const NOTEPAD_BIN = '/mnt/c/Windows/System32/notepad.exe'
export const EXPLORER_BIN = '/mnt/c/Windows/explorer.exe'
export const CLIP_BIN = '/mnt/c/Windows/System32/clip.exe'

/** Windows GUI launchers return at once; this bounds a hung interop call. */
export const LAUNCH_TIMEOUT_MS = 10_000

export const FILE_URL_SCHEME = 'file://'
/** The engine's caps on a Markdown's pressable links. */
export const MAX_PRESSABLE_LINKS = 256
export const MAX_HREF_CHARS = 2048
export const MARKDOWN_KEY_PREFIX = 'paths-'

/** Assistant text bullet, as the engine draws the first block of a reply. */
export const REPLY_BULLET = '● '
export const REPLY_INDENT = '  '
