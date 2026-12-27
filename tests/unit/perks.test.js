import { describe, expect, it } from 'vitest';
import { calculatePerkBonuses } from '../../src/content_scripts/perks.js';
import {
  getPlayedOpenings,
  getPreparationStatus,
  setHasPlayedBefore,
  setPreparationStatus,
  setWinningStreak,
  updateActivePerks,
} from '../../src/content_scripts/storageManagement.js';
import { game } from './helpers.js';

const OPEN_GAME = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5';
// White wins a pawn on move 3 and keeps it.
const WHITE_AHEAD = '1. e4 e5 2. Nf3 a6 3. Nxe5 a5 4. d3 a4';

/** Bonus XP for a won game with one perk active. Random bonuses are at their minimum. */
const bonusWith = async (perk, wonGame, gameType = 'Blitz') => {
  if (perk) await updateActivePerks(perk, true);
  return calculatePerkBonuses(0, gameType, wonGame);
};

describe('perk bonuses', () => {
  it('gives nothing extra without perks', async () => {
    expect(await bonusWith(null, game(OPEN_GAME))).toBe(0);
  });

  it('gives nothing for a game the player was not in', async () => {
    expect(await bonusWith('gladiator', game(OPEN_GAME, { White: 'someone' }))).toBe(0);
  });

  it.each([
    ['UltraBullet', 16], ['Bullet', 14], ['Blitz', 12], ['Rapid', 10], ['Classical', 12],
  ])('Gladiator rewards %s wins with at least %i', async (gameType, bonus) => {
    expect(await bonusWith('gladiator', game(OPEN_GAME), gameType)).toBe(bonus);
  });

  it('Berserker needs half the time left on the last move', async () => {
    const withClock = (clock) =>
      game(`1. e4 { [%clk 0:03:00] } 1... e5 { [%clk 0:03:00] } 2. Nf3 { [%clk ${clock}] }`);
    expect(await bonusWith('berserker', withClock('0:01:30'))).toBe(8);
    expect(await bonusWith('berserker', withClock('0:01:29'))).toBe(0);
  });

  it('Gambiteer accepts a gambit or queenside castling', async () => {
    expect(await bonusWith('gambiteer', game(OPEN_GAME, { Opening: "King's Gambit" }))).toBe(3);
    const castled = '1. d4 d5 2. Nc3 Nf6 3. Bf4 e6 4. Qd2 Be7 5. O-O-O O-O';
    expect(await bonusWith('gambiteer', game(castled))).toBe(2);
    expect(await bonusWith('gambiteer', game(OPEN_GAME))).toBe(0);
  });

  it('Opportunist and Equalizer look at material from the player\'s side', async () => {
    const asWhite = game(WHITE_AHEAD);
    const asBlack = game(WHITE_AHEAD, { White: 'opponent', Black: 'tester', Result: '0-1' });
    expect(await bonusWith('opportunist', asWhite)).toBe(3);
    expect(await calculatePerkBonuses(0, 'Blitz', asBlack)).toBe(0);
    await updateActivePerks('opportunist', false);
    expect(await bonusWith('equalizer', asBlack)).toBe(4);
    expect(await calculatePerkBonuses(0, 'Blitz', asWhite)).toBe(0);
  });

  it('Endgame Specialist needs little material on both sides', async () => {
    expect(await bonusWith('endgame-specialist', game(OPEN_GAME))).toBe(0);
    const rookEnding = { FEN: 'r3k3/8/8/8/8/8/8/R3K3 w - - 0 1', SetUp: '1' };
    expect(await bonusWith('endgame-specialist', game('1. Ra7 Rb8', rookEnding))).toBe(4);
  });

  it('Hypermodern needs three moves without a pawn on a central square', async () => {
    expect(await bonusWith('hypermodern', game('1. Nf3 d5 2. g3 c5 3. Bg2 Nc6'))).toBe(3);
    expect(await bonusWith('hypermodern', game('1. Nf3 d5 2. g3 c5 3. d4 Nc6'))).toBe(0);
  });

  it('Aggression rewards shorter games more', async () => {
    const shuffle = (count) => Array.from({ length: count }, (_, i) =>
      `${i + 1}. ${i % 2 ? 'Ng1 Ng8' : 'Nf3 Nf6'}`).join(' ');
    expect(await bonusWith('aggression', game(shuffle(20)))).toBe(8);
    expect(await bonusWith('aggression', game(shuffle(30)))).toBe(5);
    expect(await bonusWith('aggression', game(shuffle(40)))).toBe(3);
    expect(await bonusWith('aggression', game(shuffle(41)))).toBe(0);
  });

  it("King's Gambit only counts the player's own castling", async () => {
    const whiteCastles = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O d6';
    expect(await bonusWith('kings-gambit', game(whiteCastles))).toBe(0);
    const asBlack = game(whiteCastles, { White: 'opponent', Black: 'tester', Result: '0-1' });
    expect(await bonusWith('kings-gambit', asBlack)).toBe(5);
  });

  it('Rivalry needs an earlier game against the opponent', async () => {
    expect(await bonusWith('rivalry', game(OPEN_GAME))).toBe(0);
    await setHasPlayedBefore(true);
    expect(await bonusWith('rivalry', game(OPEN_GAME))).toBe(4);
  });

  it('Preparation is used up by one win', async () => {
    await setPreparationStatus(true);
    expect(await bonusWith('preparation', game(OPEN_GAME))).toBe(8);
    expect(await getPreparationStatus()).toBe(false);
    expect(await bonusWith('preparation', game(OPEN_GAME))).toBe(0);
  });

  it('Versatility rewards each opening once', async () => {
    expect(await bonusWith('versatility', game(OPEN_GAME))).toBe(1);
    expect(await bonusWith('versatility', game(OPEN_GAME))).toBe(0);
    expect(await getPlayedOpenings()).toEqual(['Italian Game']);
  });

  it('Berserker gives nothing for a game without a clock', async () => {
    expect(await bonusWith('berserker', game(OPEN_GAME, { TimeControl: '-' }))).toBe(0);
  });

  it('scores games that end before the second move', async () => {
    expect(await bonusWith(null, game('1. e4'))).toBe(0);
    const asBlack = { White: 'opponent', Black: 'tester', Result: '0-1' };
    expect(await bonusWith(null, game('1. e4 e5 2. Nf3', asBlack))).toBe(0);
  });

  describe('in Chess960', () => {
    const tags = {
      Variant: 'Chess960',
      FEN: 'rnbkqbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBKQBNR w KQkq - 0 1',
      SetUp: '1',
    };

    it('replays the game from its own starting position', async () => {
      // Qe3 is only legal because the queen starts on e1.
      const wonGame = game('1. e4 d5 2. Qe3 dxe4 3. Nc3 Nf6', tags);
      expect(await bonusWith('equalizer', wonGame)).toBe(4);
    });

    it.each(['equalizer', 'opportunist', 'endgame-specialist'])(
      '%s ignores moves after castling that chess.js cannot replay', async (perk) => {
        const wonGame = game('1. Nf3 Nf6 2. g3 g6 3. Bg2 Bg7 4. O-O O-O', tags);
        expect(await bonusWith(perk, wonGame)).toBe(0);
      });
  });

  it('always rewards win streaks, hidden ratings and an early king move', async () => {
    await setWinningStreak(5);
    expect(await bonusWith(null, game(OPEN_GAME))).toBe(7);
    await setWinningStreak(1);
    document.body.classList.add('no-rating');
    expect(await bonusWith(null, game(OPEN_GAME))).toBe(1);
    document.body.classList.remove('no-rating');
    expect(await bonusWith(null, game('1. e4 e5 2. Ke2 Nc6'))).toBe(1);
  });
});
