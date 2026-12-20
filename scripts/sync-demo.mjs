// Copies the real sidebar and code into the demo, so the demo runs exactly what you install.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pairs = [['src/Sidebar.html', 'site/app/sidebar.html'], ['src/Code.gs', 'site/app/code.js']];
for (const [from, to] of pairs) {
  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
  fs.copyFileSync(path.join(root, from), path.join(root, to));
  console.log(`${from} -> ${to}`);
}
