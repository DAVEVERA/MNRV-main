import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const normalizeLines = (text) => text.replaceAll('\r\n', '\n');
const read = (file) => normalizeLines(readFileSync(join(root, file), 'utf8'));
const serviceUrls = [...read('sitemap.xml').matchAll(/<loc>https:\/\/mnrv\.nl(\/diensten\/[^<]+\/)<\/loc>/g)].map((match) => match[1]);
const markdownFiles = ['assets/mnrv.md', 'diensten/index.md', 'ai/index.md', ...serviceUrls.map((url) => `${url.slice(1)}index.md`)];
const textFiles = ['llms.txt', 'llms-full.txt', ...markdownFiles];
const htmlFiles = ['index.html', 'assets/mnrv.html', 'portfolio.html', 'diensten/index.html', 'ai/index.html', ...serviceUrls.map((url) => `${url.slice(1)}index.html`)];

test('AI-index is compact, complete and usable without HTML or scripts', () => {
  const index = read('llms.txt');
  assert.match(index, /^# MNRV\n\n> /);
  assert.match(index, /^Base URL: https:\/\/mnrv\.nl\/$/m);
  assert.ok(Buffer.byteLength(index) < 8000, 'index must remain a compact entry point');
  assert.equal(serviceUrls.length, 8);
  for (const file of markdownFiles) assert.ok(index.includes(`https://mnrv.nl/${file}`), `${file} missing from index`);
  for (const file of textFiles) {
    const text = read(file);
    assert.doesNotMatch(text, /<script|<iframe|\uFFFD|\uFEFF/i, file);
    assert.ok(text.endsWith('\n'), `${file} needs a final newline`);
    assert.equal([...text.matchAll(/^# /gm)].length, 1, `${file} needs one document title`);
  }
});

test('every local Markdown link resolves, including contact fragments and policy PDFs', () => {
  for (const file of textFiles) {
    for (const [, target] of read(file).matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const url = new URL(target);
      if (url.origin !== 'https://mnrv.nl') continue;
      const local = decodeURIComponent(url.pathname).replace(/^\//, '');
      const path = local.endsWith('/') || !local ? `${local}index.html` : local;
      assert.ok(existsSync(join(root, path)), `${file}: missing ${target}`);
      if (url.hash) assert.ok(read(path).includes(`id="${url.hash.slice(1)}"`), `${file}: missing fragment ${target}`);
    }
  }
});

test('Markdown preserves the visible service answers and cites the original page', () => {
  const decode = (text) => text.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');
  for (const url of serviceUrls) {
    const html = read(`${url.slice(1)}index.html`);
    const markdown = read(`${url.slice(1)}index.md`);
    assert.ok(markdown.includes(`Bron: https://mnrv.nl${url}`));
    const faqs = [...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)];
    assert.equal(faqs.length, 4);
    for (const [, question, answer] of faqs) {
      assert.ok(markdown.includes(decode(question)), `${url}: question missing`);
      assert.ok(markdown.includes(decode(answer)), `${url}: answer changed or missing`);
    }
    assert.ok(read('llms-full.txt').includes(markdown.trim().replace(/^#/gm, '##')), `${url}: full bundle incomplete`);
  }
  const profile = read('assets/mnrv.md');
  const modern = read('assets/mnrv.html');
  for (const contact of ['mailto:info@mnrv.nl', 'tel:+31682456410']) {
    assert.ok(profile.includes(contact) && modern.includes(contact), `contact differs: ${contact}`);
  }
});

test('public pages advertise the index and their correct Markdown alternatives', () => {
  for (const file of htmlFiles) assert.match(read(file), /<link rel="describedby" href="\/llms.txt" type="text\/plain">/, file);
  for (const file of markdownFiles) {
    const html = file.replace(/\.md$/, '.html');
    assert.ok(read(html).includes(`type="text/markdown" href="https://mnrv.nl/${file}"`), html);
  }
});

test('deployment headers serve text with UTF-8 and retain canonical HTML references', () => {
  const { headers } = JSON.parse(read('vercel.json'));
  for (const file of textFiles) {
    const source = file.startsWith('diensten/') && file !== 'diensten/index.md' ? '/diensten/:service/index.md' : `/${file}`;
    const rule = headers.find((entry) => entry.source === source);
    assert.ok(rule, `${file}: missing header rule`);
    const values = Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
    assert.equal(values['Content-Type'], file.endsWith('.md') ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8');
    assert.equal(values['Cache-Control'], 'public, max-age=0, must-revalidate');
    if (file.endsWith('.md')) {
      const slug = file.split('/')[1];
      const canonical = file === 'assets/mnrv.md' ? 'assets/mnrv.html' : file.replace(/index\.md$/, '');
      assert.ok(values.Link.replaceAll(':service', slug).includes(`<https://mnrv.nl/${canonical}>; rel="canonical"`), file);
    }
  }
});

test('committed AI documents and service HTML match the generator', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'mnrv-ai-'));
  try {
    await mkdir(join(fixture, 'scripts'));
    await mkdir(join(fixture, 'assets'));
    await cp(join(root, 'scripts/generate-service-pages.mjs'), join(fixture, 'scripts/generate-service-pages.mjs'));
    await cp(join(root, 'scripts/ai-showcase.mjs'), join(fixture, 'scripts/ai-showcase.mjs'));
    execFileSync(process.execPath, [join(fixture, 'scripts/generate-service-pages.mjs')], { stdio: 'pipe' });
    for (const file of [...textFiles, 'ai/site.json', 'ai/index.html', ...htmlFiles.filter((file) => file.startsWith('diensten/'))]) {
      assert.equal(read(file), normalizeLines(await readFile(join(fixture, file), 'utf8')), `${file} is stale; run npm run build:services`);
    }
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
