# Architecture

Perk Chess is a purely cosmetic Safari web extension for lichess.org. It never analyses a position or suggests a move. There is no framework: plain JavaScript modules draw on lichess's pages and read finished games from lichess's public API.

## The parts

```
Perk Chess.app                    safari/Perk Chess            shows whether the extension is on
└── Perk Chess Extension.appex    safari/Perk Chess Extension  required by Safari, does nothing itself
    └── web extension             src/ → build/extension       everything the player sees
        ├── background.js         forwards toolbar clicks
        └── content.js            runs on https://lichess.org/*
```

`scripts/build.mjs` bundles `src/` into `build/extension/` with esbuild. The Xcode project then copies those files into the app extension by name, so a new top-level file in `build/extension/` must also be added to the Xcode project.

The version number comes from `package.json`. The build writes it to the manifest, to `CURRENT_VERSION`, and (through `npm run app`) to the app. `MARKETING_VERSION` in the Xcode project is only used when you build from Xcode, and should match.

## Content script modules

All in `src/content_scripts/`:

| Module | Responsibility |
| --- | --- |
| `initialization.js` | Startup, the welcome modal, update handling, noticing page changes |
| `gameMonitoring.js` | Finds the player's current game, waits for it to end, decides win or loss |
| `rewardCalculation.js` | Base XP, levelling up, prestige, the Gladiator penalty |
| `perks.js` | Checks each perk against the finished game and adds up bonus XP |
| `perkConstants.js` | Perk names and descriptions, unlock order per specialization |
| `uiUpdates.js` | XP bar, modals, Preparation timer, board theme and hue |
| `storageManagement.js` | The only module that uses `browser.storage` |
| `lichessPage.js` | The only module that knows lichess's markup and URLs |

## From a win to XP

1. `init()` checks the URL on load and once a second after that, because lichess changes pages without a full load.
2. On a `/game/<id>` page, `isPlayingGame()` asks `api/users/status` whether the signed-in user is playing that game.
3. `fetchGameStream()` opens `api/stream/games` and waits for the game to finish.
4. The finished game is downloaded from `game/export` as PGN. The result and every perk are judged on that PGN, never on the board in the page.
5. `incrementHue()` adds base XP and perk bonuses. At 100 XP the player levels up; after level 15 they gain a prestige rank and start again.

## Stored state

Everything is in `browser.storage.local`:

| Key | Meaning |
| --- | --- |
| `initialized`, `version` | First-run and update detection |
| `completedBoards` | Current level, counted from 0 |
| `currentHue` | XP within the level, 0–99; also the board's hue |
| `prestige` | Times the game was completed |
| `selectedUnlockOrder`, `randomizerOrder` | Chosen specialization |
| `activePerks` | Up to two perks |
| `playingId` | Game being watched, or null |
| `winningStreak`, `playedOpenings`, `preparationStatus`, `hasPlayedBefore`, `gladiatorLossBuffer`, `allowGladiatorPerkRemoval` | Per-perk counters |

Updating to a new version clears the active perks and per-perk counters, but keeps level, XP, prestige and specialization.

## Safari specifics

- **Promises, not callbacks.** The code uses Safari's `browser.*` namespace. Nothing refers to `chrome.*`.
- **Event page.** The background page is non-persistent. Safari unloads it when idle, so it keeps no state.
- **Few permissions.** Only `storage`, plus access to lichess.org through the content script. The toolbar button sends a message instead of injecting code, so `scripting` and `activeTab` are not needed.
- **Inlined templates.** `perks.html` and `settings.html` are bundled as strings. Only images are web-accessible.
- **Early styles.** `customStyles.css` is injected at `document_start` and hides the board until ours is ready, otherwise lichess's board flashes first.
- **Clipboard.** Safari only allows a clipboard write started directly by a click. Export State therefore passes the clipboard a promise instead of awaiting storage first.
- **Vendor prefixes.** esbuild adds the `-webkit-` prefixes Safari needs, based on the `target` in `scripts/build.mjs`. Keep it in step with `strict_min_version` in the manifest.

## Living with lichess

- **Stream limit.** lichess allows only a few API streams per IP address and answers 429 beyond that. Each tab keeps at most one, closes it when the game ends or the page is hidden, and waits a full minute after a 429.
- **Markup changes.** Lookups in `lichessPage.js` return null or false when an element is missing, and callers skip that feature. The matching CSS is in the "lichess page hooks" block of `customStyles.css`.
- **Independent styling.** Colors come from our own `--hue-*` variables, and our classes start with `hue-`, so lichess's stylesheet does not affect them. The one exception is `analyse__clock`, borrowed so the Preparation timer looks like lichess's own clock.
- **Dialogs.** lichess sets `display` on every `<dialog>`, so `dialog.hue-modal` sets its own for both open and closed.
