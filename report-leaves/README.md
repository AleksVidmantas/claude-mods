# report-leaves

A Claude Code mod that turns Claude's substantial end-of-turn messages (its reports) into **leaves** you can hop between, so they don't get buried in a long session.

- A dim `◆ leaf N` line marks each report in the transcript.
- One row above the prompt shows a notch per report: `‹ ◇◇◆◇ › 3/7 <title>`. Click a notch to jump to that report.
- **ctrl+↑ / ctrl+↓** hop to the previous or next report. ctrl+PgUp / ctrl+PgDn can do the same; see [Keybindings](#keybindings).
- Leaves are rebuilt from the session's transcript on every start, so they survive a resume. Sessions from before the mod was installed get leaves too.
- A jump reaches any report, including ones far above that the screen has not drawn yet.

A report is a turn's final answer that is at least 700 characters long, or at least 200 characters with a markdown heading. Both thresholds are in `hooks/constants.ts`.

## Requirements

- A Claude Code build with function-hook mods (developed on 2.1.330). The mod API is early access and may change between releases.
- The fullscreen terminal UI (`"tui": "fullscreen"` in `~/.claude/settings.json`), which jumping needs.

## Install

```
/plugin install report-leaves --marketplace AleksVidmantas/claude-mods
```

or from a shell: `claude plugin install report-leaves --marketplace AleksVidmantas/claude-mods`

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
| `hooks/constants.ts` | Every threshold, glyph and key |
| `hooks/leaves/` | Report detection, transcript rebuild, navigation, the band |
| `hooks/render/assistant-message.tsx` | The `◆ leaf N` marker |
| `types/index.d.ts` | The mod's state contract |
