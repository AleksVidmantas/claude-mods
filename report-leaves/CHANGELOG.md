# Changelog

## 0.2.2 (2026-12-02)

- Marks come only from the conversation branch the screen shows (the `parentUuid` chain back from the newest row). Messages on abandoned branches (a rewind, a retried request) were listed but could not be jumped to ("nothing under that request") and confused the position.
- The notch row no longer shrinks under a long caption: squeezed connectors made notches look merged.

## 0.2.1 (2026-12-02)

- The band follows the viewport: the current notch and the caption track scrolling, not only hops. ‹ › hop relative to the viewport's top edge; the stored cursor is gone, so nothing can disagree with what is on screen. The rules are in the README ("How the band follows you").
- Each mode has its own notches (🍃 `◇ ◆`, ✏️ `○ ●`), joined as a timeline; the current one is drawn bright, the rest dim. A swap now visibly swaps the timeline.
- Inputs mode glyph is ✏️.
- Fixed: a report written this session with thinking before its text got no `◆ leaf N` marker. The engine draws such a reply block by block under ids derived from the row uuid; markers now match those ids as the engine's own scroll lookup does.

## 0.2.0 (2026-12-02)

- Two band modes: 🍃 leaves (Claude's reports, as before) and ✎ inputs (your own messages: typed or queued prompts, and messages typed while Claude worked). Swap with the mode button at the right end of the band, or ctrl+shift+i / alt+i once bound.
- The hop position is shared across modes: it is a place in the transcript, so a hop in one mode goes on from a mark of the other. Swapping modes never scrolls.
- `⧉ copy markdown` button on each `◆ leaf N` marker: copies the whole report's raw markdown.
- Transcripts from before rows carried an `origin` now open a turn at each typed prompt, so their reports are found too.
- State moved to new keys (`marks`, `cursor` as a row id, `mode`); leaves stored by 0.1.0 are rebuilt from the transcript at the next start.

## 0.1.0 (2026-12-02)

- First release.
