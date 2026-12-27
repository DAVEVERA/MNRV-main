import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

const stylesheetPath = new URL('../css/style.css', import.meta.url);
const fontPath = new URL('../assets/fonts/ms-sans-serif.ttf', import.meta.url);

const stylesheet = await readFile(stylesheetPath, 'utf8');

test('retro font asset exists at assets/fonts/ms-sans-serif.ttf', async () => {
  await access(fontPath);
  assert.match(stylesheet, /\.\.\/assets\/fonts\/ms-sans-serif\.ttf/);
});

test('main stylesheet keeps fallbacks and removes the obsolete touch declaration', () => {
  assert.match(stylesheet, /text-wrap:\s*balance;\s*\r?\n\s*overflow-wrap:\s*anywhere;/);
  assert.match(stylesheet, /scrollbar-width:\s*none;/);
  assert.match(stylesheet, /\.apps-tabs::\-webkit-scrollbar\s*{[^}]*display:\s*none;/s);
  assert.doesNotMatch(stylesheet, /(^|[;{]\s*)-webkit-overflow-scrolling\s*:/m);
});
