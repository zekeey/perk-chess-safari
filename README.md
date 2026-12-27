# Perk Chess for Safari

**Perk Chess for Safari on macOS.** RPG-style progression for [lichess.org](https://lichess.org): win games, earn XP, level up, unlock perks.

This is a Safari-only port of [prefabcode/perk-chess](https://github.com/prefabcode/perk-chess). For Chrome or Firefox, use the original.

[Install](#installation) · [Use](#usage) · [Develop](#development) · [Architecture](docs/ARCHITECTURE.md) · [Contribute](#contributing) · [License](#license)

## ELO as a system for motivating people to play more Chess. 

The ELO system is a method for calculating player strength and is used as a matchmaking mechanism to pair players of equal strength together. In the chess world, ELO is a highly coveted and important metric. A simple search on YouTube for the term "chess" at any given time will yield at least a few results associated with ELO. When you sign up for an account on popular chess websites like chess.com and lichess.org, this number is automatically added next to your name and visible as you navigate across the site and play chess games online. As a chess player, you are conditioned to care about this number. After all, this number is associated with how well you play chess, so it is ought to be very important.  

Scores of educational chess content is written to help you achieve a certain ELO ranking. Improving one's ELO ranking, or at the very least, preventing it from dropping too significantly seems to be a primary motivation to playing chess for many players. 

## Introducing Perk Chess, an alternative motivation for playing online Chess

This project was written for those of us who do not care about our ELO. This project exists for those of us who just want to play chess, to have a fun game, without caring about a number going up and down. This project exists for those of us who just want to relax and have fun while playing chess, without the pressure of maintaining or increasing our ELO ranking. Perk Chess exists not as a replacement of the ELO system, but as an alternative, perhaps healthier system of motivation for playing Chess. 

### What is Perk Chess? 

Perk Chess is a browser extension for Lichess.org that adds role-playing game elements to chess which encourage and reward you for playing and winning chess games. 

The goal of Perk Chess is to reach and beat level 15. You start at level 1, each level requires 100 experience points, and you gain these by winning chess games online on Lichess.org. When you win chess games on Lichess.org, your chess board color will slightly change. When you beat a level, the chess board theme changes and you repeat the process for the next level. 

In addition to earning experience points for your wins, Perk Chess features a Perk System. A Perk is something you unlock as you level up, which adds additional experience points if you fulfill the requirements of the Perk. An example of a Perk is "Opportunist". Opportunist adds 3 to 4 additional experience points for winning a game where you are up in material for more than one move. This can be accomplished in a game by simply seeing a tactic, or picking up a hanging piece. You can only have two Perks active at any given time, and you unlock new Perks as you increase your level. 

**Note:** To gain maximum immersion and enjoyment from using Perk Chess, it is recommended to hide your Lichess Chess ELO via this link:

https://lichess.org/account/preferences/display#showRatings

**Note 2: This browser extension for Lichess.org is ENTIRELY cosmetic and does not interact with gameplay. Perk Chess does not provide ANY assistance during online chess games. There are no move suggestions, no forms of analysis and no hints.** 

Perk Chess provides an alternative motivation system to the traditional ELO system. Instead of rating going up and down (often stressful), you'll earn experience points, level up, unlock and discover new perks along the way. 

### Specializations

Specializations are a new feature that is introduced in version 1.1.00. Specializations act like role-playing game classes. Specializations change the order that perks unlock around a specific theme, and thus each embodies and rewards a particular type of player and playstyle.

Specializations are a reward for completing Perk Chess. They (along with Prestige mode) remain locked until you beat all 15 levels at least once. Until then, you play the default Strategist specialization; after your first completion, the specialization picker becomes available and your Prestige rank begins to climb each time you finish the game again.

There are seven different specializations to choose from, and they are: 

**Strategist** - A balanced specialization for perk unlocks. Strategist is designed for players that just want to play a normal game of chess, with a little bit of an extra reward for winning. This specialization is recommended for new players as well as players who would like to study chess in between games. 

**Gladiator** - For the player that embodies the "never resign" mentality. This specialization rewards players for persevering, not giving up and winning otherwise lost games. After all, fortune favors the bold. 

**Gambiteer** - For the player that loves to sacrifice pawns, gambit material, and attack aggressively. Gambiteer is for the romantics of chess. 

**Chaos Agent** - For the unconventionalist who believes that the rules of chess are meant to be broken. Rewards uncastled kings and unusual play. Bonus points are given for the maniacs that like to move their king on move 2. 

**Berserker** - For the highly aggressive player that throws all caution into the wind, that wants to win fast, win at all costs, and as quickly as possible. 

**Experimentalist** - For the player that believes that variety is the spice of life. This specialization is for those of us who like to try new things in every game.

**Randomizer** - For the player who likes to leave their fate to chance. Randomizer shuffles the perk unlock order into a completely random sequence. Don't like the roll you got? You can reroll the order as many times as you like, but only before you've earned any XP in your current run.


## Installation

There is no App Store or signed release yet, so you build the app yourself. No Apple Developer account is needed.

You need:

- macOS 13 or newer with Safari 16.4 or newer
- [Xcode](https://apps.apple.com/app/xcode/id497799835) 16 or newer
- [Node.js](https://nodejs.org) 24 or newer

### 1. Build the app

```bash
git clone https://github.com/zekeey/perk-chess-safari.git
cd perk-chess-safari
npm ci
npm run app:release
```

The app is written to `build/xcode/Build/Products/Release/Perk Chess.app`. Move it to your Applications folder and open it once, so that Safari finds the extension inside it.

### 2. Allow unsigned extensions in Safari

1. In Safari, open **Settings → Advanced** and turn on **Show features for web developers**.
2. Open the **Developer** tab that appears and turn on **Allow unsigned extensions**.

Safari turns this setting off again every time it quits, so you have to repeat step 2 after restarting Safari. Signing the app with your own Apple Developer certificate avoids this: see [Signing](#signing).

### 3. Turn on Perk Chess

1. In Safari, open **Settings → Extensions** and turn on **Perk Chess**.
2. Go to [lichess.org](https://lichess.org). Click the Perk Chess icon in the toolbar and choose **Always Allow on This Website**.
3. Reload the page. A welcome dialog explains how Perk Chess works.

### Troubleshooting

| Problem | Try this |
| --- | --- |
| Perk Chess is missing from Safari's Extensions settings | Open `Perk Chess.app` once, then check that **Allow unsigned extensions** is still on. |
| It is turned on, but nothing changes on lichess | Allow the extension on lichess.org (step 3), then reload the page. |
| It worked yesterday and is gone today | Safari was restarted. Turn on **Allow unsigned extensions** again. |
| Wins give no XP | Sign in to lichess. XP is only awarded to signed-in players. |

## Usage

1. Once installed, navigate to Lichess. You will want to open the Perk selection menu, which will allow you to select your specialization and perks. You can open the perk selection menu by clicking on the **XP Progress Bar** in the top right corner of your lichess navigation bar (right next to where your Lichess username is).  

2. Once you have selected your specialization and perks, go play some games! When you win, you'll now earn XP points! Once you have accumulated 100 XP points in level 1, you will level up to level 2 (and unlock a new perk!). The goal of Perk Chess is to beat all 15 levels within your selected specialization.

## Development

| Command | What it does |
| --- | --- |
| `npm run build` | Bundles the web extension into `build/extension/` |
| `npm run watch` | The same, again after every change to the source |
| `npm run app` | Builds the web extension and a Debug app around it |
| `npm run app:release` | Builds a Release app, without the development tools |
| `npm run lint` | Checks the code with ESLint |
| `npm test` | Runs the unit tests |
| `npm run test:webkit` | Loads the built extension into WebKit and checks that it works (macOS 15.4+) |

After a change, run `npm run app`, open the app from `build/xcode/Build/Products/Debug/`, and reload lichess. You can also open `safari/Perk Chess.xcodeproj` in Xcode and press Run, but run `npm run build` first: Xcode packages the files in `build/extension/` and does not create them.

Debug builds show **Development Tools** in the settings dialog. Export State and Import State let you jump to any level.

To debug the page, use **Develop → Show Web Inspector** in Safari and pick the Perk Chess content script. The background page is under **Develop → Web Extension Background Content**.

### Signing

Set your team ID to sign with your own certificate:

```bash
DEVELOPMENT_TEAM=ABCDE12345 npm run app:release
```

### Project layout

| Path | Contents |
| --- | --- |
| `src/` | The web extension: manifest, background page, content script, styles, images |
| `src/content_scripts/` | All Perk Chess logic, one module per concern |
| `safari/` | The Xcode project and the small Mac app that carries the extension |
| `scripts/` | Build and test scripts |
| `tests/` | Automated tests |
| `tools/` | Scratch pages for development, not shipped |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the parts work together.

## Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) describes how changes are made, and [CHANGELOG.md](CHANGELOG.md) lists what has changed.

## License

GPL-3.0, like the original. See [LICENSE.md](LICENSE.md). Perk Chess was created by [prefabcode](https://github.com/prefabcode); this repository contains a modified version.
