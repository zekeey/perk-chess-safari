import { readFile } from 'node:fs/promises';
import { defineConfig } from 'vitest/config';

/** Mirrors the esbuild settings in scripts/build.mjs that the source relies on. */
const htmlAsText = {
  name: 'html-as-text',
  enforce: 'pre',
  async load(id) {
    if (id.endsWith('.html')) {
      return `export default ${JSON.stringify(await readFile(id, 'utf8'))}`;
    }
  },
};

export default defineConfig({
  plugins: [htmlAsText],
  define: { __VERSION__: JSON.stringify('0.0.0-test') },
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'https://lichess.org/' } },
    include: ['tests/unit/**/*.test.js'],
    setupFiles: ['tests/unit/setup.js'],
    restoreMocks: true,
  },
});
