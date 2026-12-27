import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkForWinOrLoss,
  fetchGameStream,
  isPlayingGame,
  stopGameStream,
} from '../../src/content_scripts/gameMonitoring.js';
import {
  getActivePerks,
  getCurrentHue,
  getHasPlayedBefore,
  getPlayingId,
  getWinningStreak,
  setCurrentHue,
  setGladiatorLossBuffer,
  setPlayingId,
  setWinningStreak,
  updateActivePerks,
} from '../../src/content_scripts/storageManagement.js';
import { game, pgn } from './helpers.js';

const GAME_ID = 'abcd1234';
const players = { white: { userId: 'tester' }, black: { userId: 'opponent' } };
const STARTED = { id: GAME_ID, statusName: 'started', players };
const FINISHED = { id: GAME_ID, statusName: 'mate', players };

/** A stream response that delivers the given pieces of text one at a time. */
const streamOf = (...chunks) => new Response(new ReadableStream({
  start(controller) {
    chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
    controller.close();
  },
}));

/** Answers lichess API calls. `streams` holds one response per connection attempt. */
const mockLichess = ({ streams = [], result = '1-0', previousGames = 0 } = {}) => {
  const fetchMock = vi.fn(async (url) => {
    if (url.includes('/api/stream/games/')) return streams.shift();
    if (url.includes('/api/crosstable/')) return Response.json({ nbGames: previousGames });
    if (url.includes('/game/export/')) {
      return new Response(pgn('1. e4 e5 2. Nf3 Nc6', { Result: result }));
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const events = (...list) => list.map((event) => `${JSON.stringify(event)}\n`).join('');

beforeEach(async () => {
  stopGameStream();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  await setPlayingId(GAME_ID);
});

describe('checkForWinOrLoss', () => {
  it.each([
    ['white', '1-0', { win: true, loss: false }],
    ['black', '1-0', { win: false, loss: true }],
    ['black', '0-1', { win: true, loss: false }],
    ['white', '1/2-1/2', { win: false, loss: false }],
  ])('%s with %s', (color, result, expected) => {
    expect(checkForWinOrLoss(color, game('1. e4 e5', { Result: result }))).toEqual(expected);
  });
});

describe('fetchGameStream', () => {
  it('scores a win once the game ends', async () => {
    mockLichess({ streams: [streamOf(events(STARTED, FINISHED))], previousGames: 2 });
    await fetchGameStream(GAME_ID, 'white');

    expect(await getCurrentHue()).toBe(3);
    expect(await getWinningStreak()).toBe(1);
    expect(await getHasPlayedBefore()).toBe(true);
    expect(await getPlayingId()).toBeNull();
  });

  it('handles an event split across chunks', async () => {
    const text = events(FINISHED);
    mockLichess({ streams: [streamOf(text.slice(0, 20), text.slice(20))] });
    await fetchGameStream(GAME_ID, 'white');
    expect(await getWinningStreak()).toBe(1);
  });

  it('gives no XP for a loss and ends the streak', async () => {
    await setWinningStreak(3);
    mockLichess({ streams: [streamOf(events(FINISHED))], result: '0-1' });
    await fetchGameStream(GAME_ID, 'white');
    expect(await getCurrentHue()).toBe(0);
    expect(await getWinningStreak()).toBe(0);
  });

  it('applies the Gladiator penalty when no tolerated losses are left', async () => {
    await setCurrentHue(50);
    await updateActivePerks('gladiator', true);
    await setGladiatorLossBuffer(0);
    mockLichess({ streams: [streamOf(events(FINISHED))], result: '0-1' });
    await fetchGameStream(GAME_ID, 'white');
    expect(await getCurrentHue()).toBe(15);
    expect(await getActivePerks()).toEqual([]);
  });

  it('waits a minute after being rate limited, then reconnects', async () => {
    vi.useFakeTimers();
    const fetchMock = mockLichess({
      streams: [new Response(null, { status: 429 }), streamOf(events(FINISHED))],
    });
    const connections = () =>
      fetchMock.mock.calls.filter(([url]) => url.includes('/api/stream/games/')).length;

    const finished = fetchGameStream(GAME_ID, 'white');
    await vi.advanceTimersByTimeAsync(59_000);
    expect(connections()).toBe(1);
    await vi.advanceTimersByTimeAsync(1_000);
    await finished;
    expect(connections()).toBe(2);
  });

  it('keeps one connection per game', async () => {
    const fetchMock = mockLichess({ streams: [new Response(new ReadableStream())] });
    fetchGameStream(GAME_ID, 'white');
    await fetchGameStream(GAME_ID, 'white');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('isPlayingGame', () => {
  const answerWith = (status) => vi.stubGlobal('fetch', vi.fn(async () => Response.json([status])));

  it('is true only on the page of the game being played', async () => {
    window.history.pushState({}, '', `/game/${GAME_ID}`);
    await setPlayingId(null);

    answerWith({ playing: true, playingId: 'other123' });
    expect(await isPlayingGame()).toBe(false);

    answerWith({ playing: true, playingId: GAME_ID });
    expect(await isPlayingGame()).toBe(true);
    await vi.waitFor(async () => expect(await getPlayingId()).toBe(GAME_ID));
  });

  it('is false when signed out', async () => {
    document.getElementById('user_tag').remove();
    expect(await isPlayingGame()).toBe(false);
  });
});
