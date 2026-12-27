/** Content script entry point: bundled by scripts/build.mjs, injected on lichess.org. */
import { init } from './content_scripts/initialization.js';

init();
