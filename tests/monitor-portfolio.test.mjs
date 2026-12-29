import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const htmlPath = new URL('../assets/mnrv.html', import.meta.url);
const html = await readFile(htmlPath, 'utf8');

test('modern route no longer renders the monitor-portfolio or over sections', () => {
  assert.doesNotMatch(html, /<section\s+class="monitor-portfolio"/i);
  assert.doesNotMatch(html, /\bid="werk"/i);
  assert.doesNotMatch(html, /<section\s+class="over"\s+id="over"/i);
  assert.doesNotMatch(html, /portfolio-monitors\.(?:css|js)/i);
  assert.doesNotMatch(html, /href="#werk"/i);
  assert.doesNotMatch(html, /href="\/assets\/mnrv\.html#over"/i);
});

test('modern route places the television duo between the hero and services', () => {
  const heroIndex = html.indexOf('<section class="hero">');
  const televisionIndex = html.indexOf('<section class="television-duo"');
  const servicesIndex = html.indexOf('<section class="diensten"');
  const contactIndex = html.indexOf('<section class="contact"');

  assert.ok(
    heroIndex !== -1 && heroIndex < televisionIndex && televisionIndex < servicesIndex && servicesIndex < contactIndex,
    'hero, television duo, services, and contact follow the intended order',
  );
  assert.match(html, /<section\s+class="hero">[\s\S]*?<h1\s+class="hero-title">Verbinden doet versnellen\.<\/h1>/);
  assert.match(html, /<section\s+class="hero">[\s\S]*?class="hero-portret-img"/);
  assert.match(html, /<section\s+class="television-duo"[^>]*>[\s\S]*?src="\/components\/david-en-marleen\/index\.html"/);
});

test('navbar remains transparent instead of changing on scroll', () => {
  assert.match(html, /body\s*>\s*nav\s*\{[\s\S]*?background:\s*transparent;/);
  assert.doesNotMatch(html, /nav\.style\.background/);
});
