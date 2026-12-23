// Run before every push: node scripts/release.mjs
// Writes the fingerprint of each app file into sw.js, so phones notice the update and never store a broken mix.
// With --check it changes nothing and fails when sw.js is out of date.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const files = ['index.html', 'app.js', 'merge.js', 'exercises.js', 'moves.js', 'steps.js', 'gyms.js', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const list = files.map(f => `  '/${f}': '${createHash('sha256').update(readFileSync(new URL(f, root))).digest('hex').slice(0, 16)}',`).join('\n');
const sw = new URL('sw.js', root), old = readFileSync(sw, 'utf8');
const now = old.replace(/const FILES = \{[^]*?\};\n\/\/ release-end/, `const FILES = {\n${list}\n};\n// release-end`);
if (process.argv.includes('--check')) {
  if (now !== old) { console.error('sw.js is out of date. Run: node scripts/release.mjs'); process.exit(1); }
  console.log('sw.js is up to date');
} else { writeFileSync(sw, now); console.log(now === old ? 'Nothing changed' : 'sw.js updated'); }
