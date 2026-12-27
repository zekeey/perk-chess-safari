/** Startup: first-run onboarding, update handling, and page-change detection. */
import {
  updateProgressBar,
  updateHueRotateStyle,
  updateBoardStyle,
  listenForToolbarClicks
} from './uiUpdates.js';
import { checkUrlAndStartMonitoring, stopGameStream } from './gameMonitoring.js';
import { CURRENT_VERSION } from './constants.js';
import {
  getCompletedBoards,
  getCurrentHue,
  getInitialized,
  getStoredVersion,
  resetTransientStateForVersion,
  setCompletedBoards,
  setCurrentHue,
  setInitialized,
  setSelectedUnlockOrder,
} from './storageManagement.js';

function createOnboardingModal() {
  const dialog = document.createElement('dialog');
  dialog.id = 'hue-onboarding-modal';
  dialog.classList.add('hue-modal');
  
  const content = document.createElement('div');
  content.innerHTML = `
    <div class="hue-close-anchor">
      <button id="close-hue-onboarding-modal-x" class="hue-close-button" aria-label="Close">
        <svg class="hue-close-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5 19 19M19 5 5 19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
    <div class="hue-scrollable hue-dialog-content">
      <h2>Welcome to Perk Chess!</h2>
      <p>Perk Chess adds gamification elements to Lichess. With this extension enabled, you'll earn <strong>XP Points</strong> every time you win a game. These points slightly change the color of your chessboard, and are also used to track your progress throughout each level. </p>
      
      <h3>Discover Exciting Perks</h3>
      <p>Perk Chess features a <strong>Perk System</strong> that boosts the number of XP Points you earn for every win, in exchange for completing specific challenges on Lichess. As you progress and gain levels in Perk Chess, you'll unlock new perks that provide different ways to accumulate even more XP Points for your victories!</p>
      
      <h3>Level Up with XP Points</h3>
      <p>Each level requires 100 XP Points, and every level features a unique chessboard theme. Journey through 15 distinct levels, discover 12 unique perks, and complete the Perk Chess Challenge!</p>

      <h3>Get Started</h3>
      <p>To choose your perks, simply click on the <strong>XP Progress Bar</strong> in the top right corner of your navigation bar.</p>
      
      <button id="close-hue-onboarding-modal" class="styled-button" style="margin-top: 20px;">Get Started!</button>
    </div>
  `;

  dialog.appendChild(content);
  document.body.appendChild(dialog);

  dialog.showModal();

  document.getElementById('close-hue-onboarding-modal').addEventListener('click', () => {
    dialog.close();
    dialog.remove();
  });

  document.getElementById('close-hue-onboarding-modal-x').addEventListener('click', () => {
    dialog.close();
    dialog.remove();
  });
}


/** Runs once per install: shows the welcome modal and seeds a new game. */
export const initializeExtension = async () => {
  console.log("initializeExtension: Initializing perk-chess...");
  createOnboardingModal();
  await setCompletedBoards(0);
  await setCurrentHue(0);
  await setSelectedUnlockOrder(0);
  await setInitialized(true);
};

/** Runs on every lichess page load. */
export const init = async () => {
  console.log("Init: Running Perk-Chess...");
  listenForToolbarClicks();

  await checkIfInitialized();
  await versionCheck();
  
  const currentLevel = await getCompletedBoards();
  const currentHue = await getCurrentHue();
  updateBoardStyle(currentLevel);
  updateHueRotateStyle(currentHue);
  
  await updateProgressBar();

  // An open game stream holds one of lichess's per-IP stream slots until the connection closes.
  window.addEventListener('pagehide', stopGameStream);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      checkUrlAndStartMonitoring();
    }
  });

  await checkUrlAndStartMonitoring();
  let currentUrl = window.location.href;

  // lichess swaps pages without a full load, and a content script cannot see the
  // page's own pushState calls, so watch the URL instead.
  setInterval(() => {
    if (currentUrl !== window.location.href) {
      currentUrl = window.location.href;
      checkUrlAndStartMonitoring();
    }
  }, 1000);
};

const checkIfInitialized = async () => {
  if (!(await getInitialized())) {
    await initializeExtension();
  }
};

/** Perk rules can change between releases, so an update clears per-run perk state. */
const versionCheck = async () => {
  if ((await getStoredVersion()) !== CURRENT_VERSION) {
    console.log(`versionCheck: updating stored version to ${CURRENT_VERSION}`);
    await resetTransientStateForVersion(CURRENT_VERSION);
  }
};
