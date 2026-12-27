# Contributing

Thank you for helping. The [README](README.md#development) covers setup and commands, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the code.

## What belongs here

This repository is the Safari version of [prefabcode/perk-chess](https://github.com/prefabcode/perk-chess). Safari fixes and features belong here. New perks and rule changes are better proposed there first, so that every browser gets them.

Perk Chess is cosmetic. Changes that analyse positions, suggest moves or help during a game in any other way will not be accepted.

## Making a change

1. Branch from `master`. Name it after the kind of change: `feature/…`, `bugfix/…` or `chore/…`.
2. Keep it to one topic. Two unrelated fixes are two pull requests.
3. Add a test. A bug fix needs one that fails without the fix.
4. Run the checks:

   ```bash
   npm run lint
   npm test
   npm run build && npm run test:webkit
   ```

5. Try it in Safari if it changes something you can see.
6. Add a line under "Unreleased" in [CHANGELOG.md](CHANGELOG.md) if players will notice it.
7. Open a pull request against `master` of this repository. GitHub suggests the original repository by default, so check the base.

CI runs the same checks and builds the app. Merge once it passes.

Write commit messages in the imperative ("Fix the XP bar on narrow windows"), and explain why in the body when it is not obvious.

## Which test goes where

| Test | For |
| --- | --- |
| `tests/unit/` | Scoring, perks, storage and game monitoring, with lichess's API faked |
| `tests/webkit/` | Anything that depends on Safari: injection, permissions, styles, the toolbar button |

`tests/webkit/lichess-page.html` contains only the lichess markup we rely on. If lichess changes, update it together with `lichessPage.js`.

## Bringing in upstream changes

```bash
git remote add upstream https://github.com/prefabcode/perk-chess.git
git fetch upstream
git switch -c chore/merge-upstream
git merge upstream/master
```

Files under `src/` keep their upstream names, so git follows them to their new folder. Leave out Chrome and Firefox files, and turn new `chrome.storage` callbacks into helpers in `storageManagement.js`.

## Releasing

1. Set the new version in `package.json` (`npm version --no-git-tag-version <version>`) and in `MARKETING_VERSION` in the Xcode project. A unit test checks that they match.
2. Rename "Unreleased" in the changelog to the version and date.
3. Merge that as a pull request, then tag the merge commit `v<version>`.
