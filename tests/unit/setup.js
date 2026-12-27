/** Gives every test a fresh in-memory browser.storage and a minimal lichess page. */
import { beforeEach, vi } from 'vitest';

let stored = {};

globalThis.browser = {
  storage: {
    local: {
      get: async (key) => (key in stored ? { [key]: structuredClone(stored[key]) } : {}),
      set: async (values) => {
        stored = { ...stored, ...structuredClone(values) };
      },
    },
  },
  runtime: {
    getURL: (path) => `safari-web-extension://test/${path}`,
    onMessage: { addListener: () => {} },
  },
};

// jsdom does not implement innerText, which lichessPage.js reads.
Object.defineProperty(HTMLElement.prototype, 'innerText', {
  configurable: true,
  get() { return this.textContent; },
  set(value) { this.textContent = value; },
});

beforeEach(() => {
  stored = {};
  document.head.innerHTML = '';
  document.body.className = '';
  document.body.innerHTML =
    '<header><div class="site-buttons"><a id="user_tag">tester</a></div></header>';
  vi.spyOn(console, 'log').mockImplementation(() => {});
  // Makes every random bonus the lowest value in its range.
  vi.spyOn(Math, 'random').mockReturnValue(0);
});
