import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

// The release workflow sets GAME_VERSION; every other build shows the version in package.json.
const version =
  process.env.GAME_VERSION ||
  JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
    .version;

// Relative base so the build runs from any static host or sub-folder (itch.io, GitHub Pages...).
export default defineConfig({
  base: './',
  define: {__GAME_VERSION__: JSON.stringify(version)},
  build: {target: 'es2022', chunkSizeWarningLimit: 1200},
});
