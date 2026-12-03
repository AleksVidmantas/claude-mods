# forge-transcript

A Claude Code mod that makes long sessions easier to navigate, with two features.

## Leaves: hop between Claude's reports

Claude's substantial end-of-turn messages (its reports) become **leaves**:

- A dim `◆ leaf N` line marks each report in the transcript.
- One row above the prompt shows a notch per report: `‹ ◇◇◆◇ › 3/7 <title>`. Click a notch to jump to that report.
- **ctrl+↑ / ctrl+↓** hop to the previous or next report. ctrl+PgUp / ctrl+PgDn can do the same; see [Keybindings](#keybindings).
- Leaves are rebuilt from the session's transcript on every start, so they survive a resume. Sessions from before the mod was installed get leaves too.
- A jump reaches any report, including ones far above that the screen has not drawn yet.

A report is a turn's final answer that is at least 700 characters long, or at least 200 characters with a markdown heading. Both thresholds are in `hooks/constants.ts`.

## Windows paths (WSL only)

When Claude Code runs inside WSL, every line of a reply that names a Linux path gets a dim note underneath with the path's Windows form, ready to paste into Explorer:

```
Edit /home/you/project/README.md
  \\wsl.localhost\Ubuntu-24.04\home\you\project README.md
```

- The reply's own text is never changed, so raw paths and shell commands stay copyable.
- Paths that are part of a command in inline code (`` `ls /home/you` ``) get no note, and neither does anything in fenced code blocks.
- `/mnt/<drive>/…` paths are shown as `<DRIVE>:\…`.
- Outside WSL this feature does nothing.

`PATH_DISPLAY_MODE` in `hooks/constants.ts` switches between `annotate` (the default above), `windows-folder` (replaces each path inline) and `click-to-open` (experimental).

## Requirements

- A Claude Code build with function-hook mods (developed on 2.1.330). The mod API is early access and may change between releases.
- The fullscreen terminal UI (`"tui": "fullscreen"` in `~/.claude/settings.json`) for jumping between leaves.

## Install

At the prompt of a terminal session:

```
/plugin install forge-transcript --marketplace AleksVidmantas/claude-mods
```

From a shell:

```
claude plugin install forge-transcript --marketplace AleksVidmantas/claude-mods
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `AleksVidmantas/claude-mods`, then **Add plugin**.

## Keybindings

ctrl+↑ / ctrl+↓ work out of the box. To also hop with ctrl+PgUp / ctrl+PgDn, add this to `~/.claude/keybindings.json`, merging it into any `bindings` list you already have:

```json
{
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+pageup": "app:diffFileListUp",
        "ctrl+pagedown": "app:diffFileListDown"
      }
    }
  ]
}
```

Why those action names: the band's ‹ › buttons are bound to these two engine actions, which only do something while the diff view is open, so the chords reach the mod everywhere else.

## Layout

| Path | Role |
| --- | --- |
| `hooks/register.tsx` | Wiring only |
| `hooks/constants.ts` | Every threshold, glyph and mode |
| `hooks/leaves/` | Report detection, transcript rebuild, navigation, the band |
| `hooks/paths/` | Path detection and Windows conversion |
| `hooks/render/assistant-message.tsx` | Draws reply blocks |
| `types/index.d.ts` | The mod's state contract |
