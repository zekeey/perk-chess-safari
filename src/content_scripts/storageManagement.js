/**
 * The only module that touches browser.storage. Everything else goes through
 * these helpers, so storage keys and their defaults live in one place.
 *
 * All state is in browser.storage.local. See docs/ARCHITECTURE.md for the keys.
 */
import {
  updatePerksHeader,
  updateHueChessUI,
  updateProgressBar,
} from './uiUpdates.js';
import { browser } from './constants.js';

/** Per-run perk state, restored on reset, on specialization change and on update. */
const TRANSIENT_DEFAULTS = {
  activePerks: [],
  gladiatorLossBuffer: 1,
  allowGladiatorPerkRemoval: true,
  playedOpenings: [],
  winningStreak: 0,
  preparationStatus: false,
};

const read = async (key, fallback) => {
  const result = await browser.storage.local.get(key);
  return result[key] || fallback;
};

const write = (values) => browser.storage.local.set(values);

export const getInitialized = () => read('initialized', false);
export const setInitialized = (initialized) => write({ initialized });

/** Version that last ran, used to detect updates. Null on first run. */
export const getStoredVersion = () => read('version', null);

/** Clears per-run perk state and records the version that did so. */
export const resetTransientStateForVersion = (version) => write({ ...TRANSIENT_DEFAULTS, version });

export const getActivePerks = () => read('activePerks', []);

export const updateActivePerks = async (perk, isChecked) => {
  const others = (await getActivePerks()).filter((active) => active !== perk);
  const activePerks = isChecked ? [...others, perk] : others;
  await write({ activePerks });
  console.log(`Active perks updated: ${activePerks}`);
  await updatePerksHeader();
  await updateProgressBar();
};

/** ID of the game being watched, or null between games. */
export const getPlayingId = () => read('playingId', null);
export const setPlayingId = (playingId) => write({ playingId });

export const getWinningStreak = () => read('winningStreak', 0);
export const setWinningStreak = (winningStreak) => write({ winningStreak });

/** Losses the Gladiator perk still tolerates before the XP penalty applies. */
export const getGladiatorLossBuffer = () => read('gladiatorLossBuffer', 0);
export const setGladiatorLossBuffer = (gladiatorLossBuffer) => write({ gladiatorLossBuffer });
export const resetGladiatorLossBuffer = () =>
  setGladiatorLossBuffer(TRANSIENT_DEFAULTS.gladiatorLossBuffer);

export const getAllowGladiatorPerkRemoval = () => read('allowGladiatorPerkRemoval', false);
export const setAllowGladiatorPerkRemoval = (allowGladiatorPerkRemoval) =>
  write({ allowGladiatorPerkRemoval });

/** Whether the current opponent has been faced before (Rivalry perk). */
export const getHasPlayedBefore = () => read('hasPlayedBefore', false);
export const setHasPlayedBefore = (hasPlayedBefore) => write({ hasPlayedBefore });

export const getPreparationStatus = () => read('preparationStatus', false);
export const setPreparationStatus = (preparationStatus) => write({ preparationStatus });

/** Openings already rewarded at this level (Versatility perk). */
export const getPlayedOpenings = () => read('playedOpenings', []);
export const setPlayedOpenings = (playedOpenings) => write({ playedOpenings });

export const getPrestige = () => read('prestige', 0);
export const incrementPrestige = async () => write({ prestige: (await getPrestige()) + 1 });

/** Zero-based level: 0 means the player is on level 1. */
export const getCompletedBoards = () => read('completedBoards', 0);
export const setCompletedBoards = (completedBoards) => write({ completedBoards });

/** XP within the current level, 0-99. Also drives the board's hue rotation. */
export const getCurrentHue = () => read('currentHue', 0);
export const setCurrentHue = (currentHue) => write({ currentHue });

/** Index into PERK_UNLOCK_ORDERS, or RANDOMIZER_INDEX. */
export const getSelectedUnlockOrder = () => read('selectedUnlockOrder', 0);
export const setSelectedUnlockOrder = (selectedUnlockOrder) => write({ selectedUnlockOrder });

export const getRandomizerOrder = () => read('randomizerOrder', []);
export const setRandomizerOrder = (randomizerOrder) => write({ randomizerOrder });

export const resetPerksAndSideEffects = () => write(TRANSIENT_DEFAULTS);

/** Returns the player to level 1. Prestige survives unless clearPrestige is set. */
export const resetProgress = async (clearPrestige = false) => {
  const resetState = {
    ...TRANSIENT_DEFAULTS,
    initialized: true,
    completedBoards: 0,
    currentHue: 0,
    prestige: clearPrestige ? 0 : await getPrestige(),
  };
  await write(resetState);
  await updateHueChessUI(resetState);
};

export const confirmResetProgress = async () => {
  const confirmReset = confirm('Are you sure you want to reset your progress? You will be returned to level 1 but your prestige rank will be preserved. This action cannot be undone.');
  if (confirmReset) {
    await resetProgress();
  }
};

/** Snapshot used by the development build's Export State button. */
export const exportState = async () => ({
  initialized: await getInitialized(),
  completedBoards: await getCompletedBoards(),
  currentHue: await getCurrentHue(),
  activePerks: [],
});

/** Writes a snapshot made by exportState and redraws the UI from it. */
export const importState = async (state) => {
  await write(state);
  await updateHueChessUI(state);
};
