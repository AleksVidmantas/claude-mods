# md-tool-results

A Claude Code mod that stops raw Markdown from showing up in tool results. Results that are Markdown are drawn formatted (headings, bold, lists, tables, code), and a `⧉ copy markdown` button under each one copies the raw text.

What the model reads is never changed: the stored result stays byte for byte the same. Only your view of it is formatted.

## What gets formatted

- **MCP tool results** whose text reads as Markdown: it has a heading, or `**key:** value` lines. Plain text, JSON and logs are left as the tool draws them.
- **Shell commands that only print `.md` files**: `cat`, `head` or `tail` with flags and one or more `.md`/`.markdown` paths. Pipes, redirects, chained commands, other files and any command that wrote to stderr keep the normal output.

Collapsed rows show the first 12 lines; ctrl+o (or `verbose`) shows all.

## Requirements

- A Claude Code build with function-hook mods (developed on 2.1.330). The mod API is early access and may change between releases.

## Install

```
/plugin install md-tool-results --marketplace AleksVidmantas/claude-mods
```

or from a shell: `claude plugin install md-tool-results --marketplace AleksVidmantas/claude-mods`

## Layout

| Path | Role |
| --- | --- |
| `hooks/register.tsx` | Wiring only |
| `hooks/constants.ts` | Which tools and commands count, the Markdown signals, labels |
| `hooks/results/text.ts` | Pulls a result's text and decides whether it is Markdown |
| `hooks/render/tool-use.tsx` | Draws the formatted result and the copy button |
