import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('the demo runs the same sidebar and code that you install (run "npm run sync" if this fails)', () => {
  assert.equal(read('site/app/sidebar.html'), read('src/Sidebar.html'));
  assert.equal(read('site/app/code.js'), read('src/Code.gs'));
});

test('the sidebar builds its page without inserting HTML from data', () => {
  const html = read('src/Sidebar.html');
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(html));
  assert.ok(!/<script[^>]+src=/.test(html), 'the sidebar loads no outside scripts');
});

test('the manifest asks only for what Deckhand uses', () => {
  const m = JSON.parse(read('src/appsscript.json'));
  assert.deepEqual(m.oauthScopes.sort(), [
    'https://www.googleapis.com/auth/documents',
    'https://www.googleapis.com/auth/presentations',
    'https://www.googleapis.com/auth/script.container.ui',
    'https://www.googleapis.com/auth/script.external_request',
  ]);
});
