# wsl-paths

A Claude Code mod for running Claude Code inside WSL. Under every line of a reply that names a Linux path, it adds a dim note with the path's Windows form, ready to paste into Explorer:

```
Edit /home/you/project/README.md
  \\wsl.localhost\Ubuntu-24.04\home\you\project README.md
```

- The reply's own text is never changed, so raw paths and shell commands stay copyable.
- Paths that are part of a command in inline code (`` `ls /home/you` ``) get no note, and neither does anything in fenced code blocks.
- Long Windows paths sit on their own line, so they never break up a sentence. In a list they're indented under the item; in a table they wait until the table ends.
- `/mnt/<drive>/…` paths are shown as `<DRIVE>:\…`.
- Outside WSL the mod does nothing.

`PATH_DISPLAY_MODE` in `hooks/constants.ts` switches between `annotate` (the default above), `windows-folder` (replaces each path inline with its Windows form) and `click-to-open` (experimental).

Works alongside [report-leaves](../report-leaves/) in either order.

## Requirements

- A Claude Code build with function-hook mods (developed on 2.1.330). The mod API is early access and may change between releases.
- Claude Code running inside WSL.

## Install

```
/plugin install wsl-paths --marketplace AleksVidmantas/claude-mods
```

or from a shell: `claude plugin install wsl-paths --marketplace AleksVidmantas/claude-mods`

## Layout

| Path | Role |
| --- | --- |
| `hooks/register.tsx` | Wiring only |
| `hooks/constants.ts` | Display mode, path roots, Windows binaries |
| `hooks/paths/` | Path detection, Windows conversion, note layout |
| `hooks/render/assistant-message.tsx` | Draws reply blocks that name paths |
