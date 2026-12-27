import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const indexPath = new URL('../index.html', import.meta.url);
const modernPath = new URL('../assets/mnrv.html', import.meta.url);
const vercelPath = new URL('../vercel.json', import.meta.url);

const [indexHtml, modernHtml, vercelConfig] = await Promise.all([
  readFile(indexPath, 'utf8'),
  readFile(modernPath, 'utf8'),
  readFile(vercelPath, 'utf8'),
]);

test('retro desktop and modern route remain available', () => {
  assert.match(indexHtml, /<div class="desktop booting">/);
  assert.match(indexHtml, /data-target="assets\/mnrv\.html"/);
  assert.match(indexHtml, /<span class="icon-label">Moderne route<\/span>/);
  assert.match(modernHtml, /<!DOCTYPE html>/i);
});

test('retro browser uses a sandboxed postMessage bridge', () => {
  const frame = indexHtml.match(/<iframe\s+id="retro-browser-frame"[\s\S]*?<\/iframe>/i)?.[0];

  assert.ok(frame, 'retro browser iframe is present');
  assert.match(frame, /sandbox="allow-scripts"/);
  assert.doesNotMatch(frame, /allow-same-origin/);
  assert.match(indexHtml, /parent\.postMessage\(/);
  assert.match(indexHtml, /event\.source !== frame\.contentWindow/);
  assert.doesNotMatch(indexHtml, /parent\.MNRVRetroBrowser/);
});

test('removed LAVA, intake form, contact form, and legacy diagnostics stay absent', () => {
  assert.doesNotMatch(indexHtml, /agent\.mute\s*\(/);
  assert.doesNotMatch(indexHtml, /omnicontent\.nl/i);
  assert.doesNotMatch(vercelConfig, /omnicontent\.nl/i);
  assert.doesNotMatch(indexHtml, /id="lava-window"|lava\.css|js\/lava|intakeformulier\.html/i);
  assert.doesNotMatch(modernHtml, /lava\.css|js\/lava|turnstile|intake-modal|intakeformulier\.html|contact\.html/i);
  assert.match(modernHtml, /<section\s+class="contact"\s+id="contact">/);
  const contactSection = modernHtml.match(/<section\s+class="contact"\s+id="contact">[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.doesNotMatch(contactSection, /<button\b|<form\b/i, 'contact section has no buttons or forms');
});
