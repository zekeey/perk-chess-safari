# Changelog

Changes to Perk Chess for Safari that players will notice. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Perk Chess runs in Safari on macOS, as an app with a Safari web extension. It is based on version 2.0.6 of [prefabcode/perk-chess](https://github.com/prefabcode/perk-chess).

### Fixed

- Winning an unlimited or correspondence game no longer erases the XP in your current level. It now counts as a 25-minute game.
- Wins in games that end before your second move are now scored.
- Opportunist, Equalizer and Endgame Specialist follow Chess960 games from their real starting position, and no longer stop a win from being scored.
- A win is no longer counted as a loss when your opponent's name contains yours.

### Removed

- Support for Chrome and Firefox. Use the original project for those.
