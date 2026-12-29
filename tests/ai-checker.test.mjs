import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { checkAiDiscovery } from '../js/ai-discovery-checks.mjs';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('ai/site.json', root), 'utf8'));
const content = new Map();
for (const path of ['/ai/site.json', '/robots.txt', '/sitemap.xml', '/llms.txt', '/llms-full.txt', ...manifest.documents.flatMap((doc) => [doc.html, doc.markdown])]) {
  content.set(path, await readFile(new URL(`.${path.endsWith('/') ? `${path}index.html` : path}`, root), 'utf8'));
}
const fetcher = async (url) => {
  const path = new URL(url).pathname;
  const type = path.endsWith('.json') ? 'application/json' : path.endsWith('.xml') ? 'application/xml' : path.endsWith('.md') ? 'text/markdown' : path.endsWith('.txt') ? 'text/plain' : 'text/html';
  const headers = { 'content-type': `${type}; charset=utf-8` };
  const doc = manifest.documents.find((entry) => entry.markdown === path);
  if (doc) headers.link = `<${manifest.siteUrl}${doc.html}>; rel="canonical", </llms.txt>; rel="describedby"`;
  return new Response(content.get(path), { status: content.has(path) ? 200 : 404, headers });
};

test('complete publication yields explicit per-check evidence for every document', async () => {
  const report = await checkAiDiscovery({ baseUrl: 'https://mnrv.nl', fetcher });
  assert.equal(report.summary.failed, 0, JSON.stringify(report.checks.filter((check) => !check.passed)));
  assert.equal(report.summary.total, 5 + manifest.documents.length * 3);
  assert.equal(report.target, 'https://mnrv.nl');
  assert.ok(Number.isFinite(Date.parse(report.checkedAt)));
  assert.equal(new Set(manifest.documents.map((doc) => doc.markdown)).size, manifest.documents.length);
});

test('a missing index returns a failure instead of success on HTML fallback', async () => {
  const report = await checkAiDiscovery({ baseUrl: 'https://mnrv.nl', fetcher: (url, options) => new URL(url).pathname === '/llms.txt'
    ? new Response('<html>Not found</html>', { status: 200, headers: { 'content-type': 'text/html' } }) : fetcher(url, options) });
  assert.equal(report.summary.failed, 1);
  assert.match(report.checks.find((check) => !check.passed).detail, /text\/html/);
});

test('canonical headers are checked independently of Markdown body content', async () => {
  const report = await checkAiDiscovery({ baseUrl: 'https://mnrv.nl', fetcher: async (url) => {
    const response = await fetcher(url);
    if (new URL(url).pathname === '/assets/mnrv.md') response.headers.delete('link');
    return response;
  } });
  assert.equal(report.summary.failed, 1);
  const failure = report.checks.find((check) => !check.passed);
  assert.match(failure.title, /canonical-header/);
  assert.deepEqual(failure.evidence, { httpStatus: 200, contentType: 'text/markdown; charset=utf-8', linkHeader: null });
});

test('source mismatches, missing alternates and malformed structured data are visible', async () => {
  const report = await checkAiDiscovery({ baseUrl: 'https://mnrv.nl', fetcher: async (url) => {
    const response = await fetcher(url);
    const path = new URL(url).pathname;
    const body = await response.text();
    const changed = path === '/assets/mnrv.md' ? body.replace('Bron: https://mnrv.nl/assets/mnrv.html', 'Bron: onbekend')
      : path === '/diensten/' ? body.replace('rel="alternate"', 'rel="other"')
      : path === '/ai/' ? body.replace('"@context":', 'invalid:') : body;
    return new Response(changed, { headers: response.headers });
  } });
  assert.equal(report.summary.failed, 3);
  for (const failure of report.checks.filter((check) => !check.passed)) assert.equal(failure.evidence.httpStatus, 200);
});

test('an invalid inventory fails closed without fetching external or traversal targets', async () => {
  for (const invalid of ['https://other.example/file.md', '//other.example/file.md', '/../private.md']) {
    const malformed = structuredClone(manifest);
    malformed.documents[0].markdown = invalid;
    let calls = 0;
    const report = await checkAiDiscovery({ baseUrl: 'https://mnrv.nl', fetcher: async () => {
      calls++;
      return new Response(JSON.stringify(malformed), { headers: { 'content-type': 'application/json' } });
    } });
    assert.equal(calls, 1);
    assert.equal(report.summary.failed, 1);
    assert.equal(report.summary.total, 1);
  }
});

test('network failures are reported and all requests omit credentials', async () => {
  let observed = 0;
  const report = await checkAiDiscovery({ baseUrl: 'https://mnrv.nl', fetcher: async (url, options) => {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(new URL(url).origin, 'https://mnrv.nl');
    observed++;
    if (new URL(url).pathname === '/robots.txt') throw new Error('Offline');
    return fetcher(url);
  } });
  assert.ok(observed > manifest.documents.length);
  assert.equal(report.summary.failed, 1);
  assert.equal(report.checks.find((check) => !check.passed).detail, 'Offline');
});
