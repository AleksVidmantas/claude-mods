# report-leaves

A Claude Code mod that turns Claude's substantial end-of-turn messages (its reports) into **leaves**, and your own messages into **inputs**, so you can hop between them and they don't get buried in a long session.

- A dim `◆ leaf N` line marks each report in the transcript, with a `⧉ copy markdown` button that copies the whole report's raw markdown.
- One row above the prompt shows a notch per mark of the current mode: `‹ ◇◇◆◇ › 3/7 <title>          🍃`. Click a notch to jump to it.
- **Two modes**, swapped by clicking the mode button at the right end of the row (just left of the `[-]`), or with ctrl+shift+i / alt+i (see [Keybindings](#keybindings)):
  - 🍃 **leaves**: Claude's reports.
  - ✎ **inputs**: the messages you sent, both prompts and messages you typed while Claude was working.
- **ctrl+↑ / ctrl+↓** hop to the previous or next mark of the current mode. ctrl+PgUp / ctrl+PgDn can do the same.
- The position is shared across modes: it is a place in the transcript, not a place in one list. Jump to your last input in ✎ mode, swap to 🍃, press ctrl+↓, and you land on the first report after that input. Swapping modes never scrolls by itself.
- Marks are rebuilt from the session's transcript on every start, so they survive a resume. Sessions from before the mod was installed get them too.
- A jump reaches any mark, including ones far above that the screen has not drawn yet.

A report is a turn's final answer that is at least 700 characters long, or at least 200 characters with a markdown heading. Both thresholds are in `hooks/constants.ts`.

An input is a message you sent yourself: a prompt you typed (or queued) at the terminal or through Remote Control, or a message you typed while Claude was working. Task notifications, tool results, slash commands, and prompts sent by plugins, other sessions or schedules are not inputs.

When the band shows a mark of the other mode (you jumped to an input, then swapped to leaves), its caption reads `at ✎ 5/12 <title>`.

## Requirements

- A Claude Code build with function-hook mods (developed on 2.1.330). The mod API is early access and may change between releases.
- The fullscreen terminal UI (`"tui": "fullscreen"` in `~/.claude/settings.json`), which jumping needs.

## Install

```
/plugin install report-leaves --marketplace AleksVidmantas/claude-mods
```

or from a shell: `claude plugin install report-leaves --marketplace AleksVidmantas/claude-mods`

## Keybindings

ctrl+↑ / ctrl+↓ work out of the box. To also hop with ctrl+PgUp / ctrl+PgDn, and to swap modes from the keyboard, add this to `~/.claude/keybindings.json`, merging it into any `bindings` list you already have:

```json
{
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+pageup": "app:diffFileListUp",
        "ctrl+pagedown": "app:diffFileListDown",
        "ctrl+shift+i": "app:toggleDiffPreSession",
        "alt+i": "app:toggleDiffPreSession"
      }
    }
  ]
}
```

Why those action names: the band's buttons are bound to these engine actions, which only do something while the diff view is open, so the chords reach the mod everywhere else.

Why two chords for the mode swap: many terminals send ctrl+shift+i as the same byte as Tab (ctrl+i), so Claude Code only sees ctrl+shift+i where the terminal reports it apart (the kitty keyboard protocol). alt+i reaches it on every terminal. Bind either or both.

## Layout

| Path | Role |
| --- | --- |
| `hooks/register.tsx` | Wiring only |
| `hooks/constants.ts` | Every threshold, glyph and key |
| `hooks/leaves/` | Report and input detection, transcript rebuild, navigation, the band |
| `hooks/leaves/position.ts` | Where the person is among the marks, and where a hop lands (pure) |
| `hooks/leaves/human-input.ts` | What counts as a message the person sent, in the transcript and live |
| `hooks/leaves/report-text.ts` | A report's whole markdown, for the copy button |
| `hooks/render/assistant-message.tsx` | The `◆ leaf N` marker and its copy button |
| `hooks/render/user-message.tsx` | Follows which inputs the screen shows |
| `types/index.d.ts` | The mod's state contract |
