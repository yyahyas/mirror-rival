// Runs after every build. Offline play fails silently if a file is missing from
// the saved copy, so this stops the build (and the publish) instead.

import { readdirSync, readFileSync } from 'node:fs';

const worker = readFileSync('dist/sw.js', 'utf8');
const saved = new Set([...worker.matchAll(/url:\s*"([^"]+)"/g)].map((match) => match[1]));

// Older browsers' font files are fetched only by browsers that cannot run the game.
const NOT_NEEDED = /^(sw\.js|workbox-.*\.js)$|\.woff$/;
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/').replace(/^dist\//, ''))
  .filter((file) => !NOT_NEEDED.test(file));

const missing = files.filter((file) => !saved.has(file));
if (missing.length > 0) {
  console.error(`Not saved for offline play: ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`Offline copy is complete: ${files.length} files.`);
