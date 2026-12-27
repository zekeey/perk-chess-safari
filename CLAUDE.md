# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

Perk Chess for Safari on macOS: a purely cosmetic web extension for lichess.org that adds XP, levels, perks and prestige. It must never analyse a position or suggest a move. This is a Safari-only fork of prefabcode/perk-chess; do not add Chrome or Firefox support here.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing how things fit together. It covers the modules, the path from a win to XP, the storage keys, and the Safari and lichess quirks the code works around.

## Commands

```bash
npm ci                 # install dependencies
npm run build          # bundle src/ into build/extension/
npm run app            # build, then wrap it in a Debug app with Xcode
npm run lint           # ESLint
npm test               # unit tests
npm run test:webkit    # load build/extension into WebKit and check it (macOS 15.4+)
```

## Rules

- Storage goes through `storageManagement.js`, and lichess selectors and URLs through `lichessPage.js`.
- Use `browser.*` with promises. Never `chrome.*`, never callbacks.
- Judge wins and perks on the PGN from the lichess API, not on the page's DOM.
- Use absolute `https://lichess.org/...` URLs for API calls, and keep to one game stream per tab.
- Colors come from the `--hue-*` variables. Do not use lichess's CSS variables or component classes.
- A new top-level file in `build/extension/` must also be added to `safari/Perk Chess.xcodeproj`.
- The version is set in `package.json`. Update `MARKETING_VERSION` in the Xcode project to match.
- Never change the bundle identifiers: Safari ties the player's saved progress to them.
- Keep file names under `src/` as they are upstream, so that upstream fixes can be merged.

## Workflow

Follow [CONTRIBUTING.md](CONTRIBUTING.md): branch from `master`, one topic per pull request, a test for every fix, and a line in `CHANGELOG.md` for anything a player would notice. Pull requests go to zekeey/perk-chess-safari, not to the upstream repository.

## Comments

Give each module and each non-obvious export a short doc comment. Inside functions, only explain why: a Safari or lichess quirk, or an invariant the code does not show. Do not restate what the code does.
