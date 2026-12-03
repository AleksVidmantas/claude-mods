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

/** Top-level directories whose absolute paths are recognised. */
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

/**
 * Indent of a reply's text after the engine's bullet (`● `): segments this mod
 * draws itself line up under the engine's own drawing.
 */
export const REPLY_TEXT_INDENT = 2
/** Assistant text bullet, as the engine draws it (click-to-open draws its own). */
export const REPLY_BULLET = '● '
export const REPLY_INDENT = '  '
