/**
 * Bundles the web extension into build/extension/.
 *
 * Usage: node scripts/build.mjs [--production] [--watch]
 *
 * The Xcode project (safari/) references the files in build/extension/ by name.
 * If you add or rename a top-level output file here, update the project too.
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const out = path.join(root, 'build', 'extension');

const args = process.argv.slice(2);
const production = args.includes('--production');
const watch = args.includes('--watch');

const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

/** package.json is the single source of truth for the version. */
async function writeManifest() {
  const manifest = JSON.parse(await readFile(path.join(src, 'manifest.json'), 'utf8'));
  await writeFile(
    path.join(out, 'manifest.json'),
    `${JSON.stringify({ ...manifest, version }, null, 2)}\n`,
  );
}

const options = {
  entryPoints: {
    content: path.join(src, 'content.js'),
    background: path.join(src, 'background.js'),
    customStyles: path.join(src, 'customStyles.css'),
    toastify: path.join(root, 'node_modules/toastify-js/src/toastify.css'),
    tippy: path.join(root, 'node_modules/tippy.js/dist/tippy.css'),
  },
  outdir: out,
  bundle: true,
  format: 'iife',
  // Keep in step with strict_min_version in src/manifest.json. This also makes
  // esbuild add the -webkit- prefixes Safari still needs, e.g. for user-select.
  target: 'safari16.4',
  // HTML templates are inlined as strings, so opening a modal needs no request.
  loader: { '.html': 'text' },
  define: {
    'process.env.NODE_ENV': JSON.stringify(production ? 'production' : 'development'),
    __VERSION__: JSON.stringify(version),
  },
  logLevel: 'info',
};

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await writeManifest();
await cp(path.join(src, 'imgs'), path.join(out, 'imgs'), {
  recursive: true,
  filter: (file) => path.basename(file) !== '.DS_Store',
});

if (watch) {
  // Only bundled files are watched; restart after changing the manifest or images.
  const context = await esbuild.context(options);
  await context.watch();
} else {
  await esbuild.build(options);
}
