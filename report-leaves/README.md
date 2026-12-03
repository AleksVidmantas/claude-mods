# report-leaves

A Claude Code mod that turns Claude's substantial end-of-turn messages (its reports) into **leaves**, and your own messages into **inputs**, so you can hop between them and they don't get buried in a long session.

- A dim `◆ leaf N` line marks each report in the transcript, with a `⧉ copy markdown` button that copies the whole report's raw markdown.
- One row above the prompt is a timeline of the current mode's marks: `‹ ◇─◇─◆─◇ › 3/7 <title>          🍃`. Click a notch to jump to it.
- **Two modes**, swapped by clicking the mode button at the right end of the row (just left of the `[-]`), or with ctrl+shift+i / alt+i (see [Keybindings](#keybindings)):
  - 🍃 **leaves**: Claude's reports, notches `◇` (current `◆`).
  - ✏️ **inputs**: the messages you sent, both prompts and messages you typed while Claude was working; notches `○` (current `●`).
- **ctrl+↑ / ctrl+↓** hop to the previous or next mark of the current mode. ctrl+PgUp / ctrl+PgDn can do the same.
- Marks are rebuilt from the session's transcript on every start, so they survive a resume. Sessions from before the mod was installed get them too.
- A jump reaches any mark, including ones far above that the screen has not drawn yet.

## How the band follows you

Everything is measured from the **top edge of the transcript's viewport**, as the rows report it while you scroll. There is no separate cursor that can disagree with what you see.

- **Current mark** (the filled notch, and the caption): the newest mark of the mode whose row starts at or above the viewport's top edge, the one you are reading. It follows scrolling, hops and clicks alike. With nothing reported yet (a fresh start at the bottom), it is the newest mark.
- **‹ / ctrl+↑**: the newest mark of the mode that starts above the top edge. If you have scrolled into a mark, that is its own start; if a hop just put a mark at the top, it is the one before.
- **› / ctrl+↓**: the oldest mark of the mode that starts below the top edge.
- **Swapping modes** never scrolls. The band re-reads the same viewport in the other mode: jump to your last input in ✏️ mode, swap to 🍃, press ctrl+↓, and you land on the first report after that input.

A report is a turn's final answer that is at least 700 characters long, or at least 200 characters with a markdown heading. Both thresholds are in `hooks/constants.ts`.

An input is a message you sent yourself: a prompt you typed (or queued) at the terminal or through Remote Control, or a message you typed while Claude was working. Task notifications, tool results, slash commands, and prompts sent by plugins, other sessions or schedules are not inputs.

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
| `hooks/leaves/position.ts` | The interaction model: the viewport's top among the marks, the current mark, where a hop lands (pure) |
| `hooks/leaves/viewport.ts` | Follows the mark rows' `onScreen` reports |
| `hooks/leaves/publish.ts` | Tells the band where the viewport is, after a burst of reports |
| `hooks/leaves/band-model.ts` | What the band draws, from plain data (pure) |
| `hooks/leaves/row-identity.ts` | Matches a drawn row to its transcript row |
| `hooks/leaves/human-input.ts` | What counts as a message the person sent, in the transcript and live |
| `hooks/leaves/report-text.ts` | A report's whole markdown, for the copy button |
| `hooks/render/assistant-message.tsx` | The `◆ leaf N` marker and its copy button |
| `hooks/render/user-message.tsx` | Follows where the inputs sit on screen |
| `types/index.d.ts` | The mod's state contract |
