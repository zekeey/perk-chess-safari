import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyGladiatorPenalty,
  getInitialRewardValue,
  incrementHue,
} from '../../src/content_scripts/rewardCalculation.js';
import {
  getActivePerks,
  getCompletedBoards,
  getCurrentHue,
  getPlayedOpenings,
  getPrestige,
  setCompletedBoards,
  setCurrentHue,
  setPlayedOpenings,
  updateActivePerks,
} from '../../src/content_scripts/storageManagement.js';
import { game } from './helpers.js';

const MOVES = '1. e4 e5 2. Nf3 Nc6';
const win = game(MOVES);

describe('base XP', () => {
  it.each([
    ['15+0', 'UltraBullet', 0],
    ['60+0', 'Bullet', 1],
    ['180+0', 'Blitz', 3],
    ['600+0', 'Rapid', 11],
    ['1800+0', 'Classical', 35],
    ['120+1', 'Bullet', 3],
  ])('%s is %s and worth at least %i XP', async (timeControl, gameType, incrementValue) => {
    expect(await getInitialRewardValue(game(MOVES, { TimeControl: timeControl })))
      .toEqual({ gameType, incrementValue });
  });
});

describe('a win without a clock', () => {
  it('is worth as much as the shortest classical game', async () => {
    const unlimited = game(MOVES, { TimeControl: '-' });
    expect(await getInitialRewardValue(unlimited))
      .toEqual(await getInitialRewardValue(game(MOVES, { TimeControl: '1500+0' })));
  });

  it('keeps the XP already earned', async () => {
    await setCurrentHue(10);
    await updateActivePerks('berserker', true);
    await incrementHue(game(MOVES, { TimeControl: '-' }));
    expect(await getCurrentHue()).toBe(39);
  });
});

describe('winning', () => {
  it('adds XP and updates the XP bar', async () => {
    await setCurrentHue(10);
    await incrementHue(win);
    expect(await getCurrentHue()).toBe(13);
    expect(document.querySelector('#progress-fill').style.width).toBe('13%');
  });

  describe('at 100 XP', () => {
    beforeEach(() => setCurrentHue(98));

    it('levels up and carries over the rest', async () => {
      await setPlayedOpenings(['Italian Game']);
      await updateActivePerks('gladiator', true);
      await updateActivePerks('rivalry', true);
      await incrementHue(win);

      expect(await getCompletedBoards()).toBe(1);
      expect(await getCurrentHue()).toBe(98 + 3 + 12 - 100);
      expect(await getPlayedOpenings()).toEqual([]);
      expect(await getActivePerks()).toEqual(['rivalry']);
      expect(document.querySelector('#level-text').textContent).toBe('Level 2');
    });

    it('awards prestige after level 15', async () => {
      await setCompletedBoards(14);
      await incrementHue(win);

      expect(await getPrestige()).toBe(1);
      expect(await getCompletedBoards()).toBe(0);
      expect(await getCurrentHue()).toBe(0);
    });
  });
});

describe('Gladiator penalty', () => {
  it('takes 35 XP but never goes below zero', async () => {
    await setCurrentHue(50);
    await applyGladiatorPenalty();
    expect(await getCurrentHue()).toBe(15);
    await applyGladiatorPenalty();
    expect(await getCurrentHue()).toBe(0);
  });
});
