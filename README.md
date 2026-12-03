# claude-mods

Mods for [Claude Code](https://claude.com/claude-code). Each mod lives in its own folder, and this repository is a plugin marketplace, so any mod in it installs with one line.

| Mod | What it does |
| --- | --- |
| [forge-transcript](forge-transcript/) | Hop between Claude's report messages like leaves on a timeline, and see WSL paths in their Windows form. |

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

## License

MIT
