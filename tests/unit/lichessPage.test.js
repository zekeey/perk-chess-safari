import { describe, expect, it } from 'vitest';
import { getPlayerColor } from '../../src/content_scripts/lichessPage.js';

const showPlayers = (white, black) => {
  document.body.innerHTML = `
    <div class="game__meta__players">
      <div class="player color-icon is white text"><a href="/@/${white}">${white}</a></div>
      <div class="player color-icon is black text"><a href="/@/${black}">${black}</a></div>
    </div>`;
};

describe('getPlayerColor', () => {
  it('finds the player', () => {
    showPlayers('tester', 'opponent');
    expect(getPlayerColor('tester')).toBe('white');
    expect(getPlayerColor('opponent')).toBe('black');
    expect(getPlayerColor('someone')).toBeNull();
  });

  it('is not confused by an opponent whose name contains the player\'s', () => {
    showPlayers('tester2', 'tester');
    expect(getPlayerColor('tester')).toBe('black');
  });
});
