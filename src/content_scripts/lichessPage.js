/**
 * The only module that knows lichess's markup. When lichess changes its DOM, the
 * fix belongs here (and in the "lichess page hooks" block of customStyles.css).
 *
 * Lookups return null or false when an element is missing, so that callers can
 * skip a feature instead of failing.
 */
export const BOARD_SELECTOR = 'cg-board';
export const BOARD_2D_SELECTOR = 'body .is2d.is2d cg-board';
export const ANALYSIS_CLOCK_CLASS = 'analyse__clock';

export const getUsername = () => {
  const userTag = document.getElementById('user_tag');
  return userTag ? userTag.innerText.trim() : null;
};

export const getPlayerColor = (userName) => {
  const playerContainers = document.querySelectorAll('.game__meta__players .player');
  for (const player of playerContainers) {
    const anchor = player.querySelector('a');
    // Compare the whole name: "/@/anna2" also contains "anna".
    if (anchor?.pathname.split('/').pop().toLowerCase() === userName.toLowerCase()) {
      return player.classList.contains('black') ? 'black' : 'white';
    }
  }
  return null;
};

export const getGameIdFromPath = () =>
  window.location.pathname.match(/^\/game\/([a-zA-Z0-9]{8})/)?.[1] ?? null;

export const getAnalysisBoard = () => document.querySelector('.analyse__board.main-board');

export const areRatingsHidden = () => document.body.classList.contains('no-rating');

/** Inserts an element before the header buttons. Returns false if there is no header. */
export const mountInHeader = (element) => {
  const header = document.querySelector('header');
  if (!header) return false;
  header.insertBefore(element, header.querySelector('.site-buttons'));
  return true;
};
