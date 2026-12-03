# Changelog

## 0.2.0 (2026-12-02)

- Two band modes: 🍃 leaves (Claude's reports, as before) and ✎ inputs (your own messages: typed or queued prompts, and messages typed while Claude worked). Swap with the mode button at the right end of the band, or ctrl+shift+i / alt+i once bound.
- The hop position is shared across modes: it is a place in the transcript, so a hop in one mode goes on from a mark of the other. Swapping modes never scrolls.
- `⧉ copy markdown` button on each `◆ leaf N` marker: copies the whole report's raw markdown.
- Transcripts from before rows carried an `origin` now open a turn at each typed prompt, so their reports are found too.
- State moved to new keys (`marks`, `cursor` as a row id, `mode`); leaves stored by 0.1.0 are rebuilt from the transcript at the next start.

## 0.1.0 (2026-12-02)

- First release.
