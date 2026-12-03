# claude-mods

Mods for [Claude Code](https://claude.com/claude-code). Each mod is a self-contained folder with its own version, README and changelog, and installs on its own: this repository is a plugin marketplace, so any mod in it installs with one line.

| Mod | What it does |
| --- | --- |
| [report-leaves](report-leaves/) | Hop between Claude's reports, or your own messages, like leaves on a timeline. |
| [wsl-paths](wsl-paths/) | Under each line of a reply that names a WSL path, a dim note with its Windows form. |
| [md-tool-results](md-tool-results/) | Tool results that are Markdown drawn formatted, with a button to copy the raw text. |

## Install a mod

At the prompt of a terminal session:

```
/plugin install <mod> --marketplace AleksVidmantas/claude-mods
```

From a shell:

```
claude plugin install <mod> --marketplace AleksVidmantas/claude-mods
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `AleksVidmantas/claude-mods`, then **Add plugin**.

Each mod's README lists its requirements. These mods use Claude Code's function-hook mod API, which is early access and may change between releases.

## Versions

Each mod is versioned on its own (`version` in its `.claude-plugin/plugin.json`, history in its `CHANGELOG.md`). Releases are tagged per mod, as `<mod>/v<version>`, and `git log -- <mod>/` shows one mod's history.

## License

MIT
