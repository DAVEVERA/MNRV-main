import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const read = (rel) => readFile(new URL(rel, root), 'utf8');

const [vercelRaw, vercelIgnore, intakeHtml, pkgRaw] = await Promise.all([
  read('vercel.json'),
  read('.vercelignore'),
  read('intakeformulier.html'),
  read('package.json'),
]);

test('vercel.json enforces core browser security headers and API no-store', () => {
  const config = JSON.parse(vercelRaw);
  const globalEntry = config.headers.find((h) => h.source === '/(.*)');
  const apiEntry = config.headers.find((h) => h.source === '/api/(.*)');
  assert.ok(globalEntry, 'global header rule exists');
  assert.ok(apiEntry, 'api header rule exists');

  const map = new Map(globalEntry.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.match(map.get('strict-transport-security') ?? '', /max-age=\d+/);
  assert.equal(map.get('x-content-type-options'), 'nosniff');
  assert.equal(map.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(map.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(map.get('content-security-policy') ?? '', /frame-ancestors 'self'/);
  assert.match(map.get('content-security-policy') ?? '', /object-src 'none'/);
  assert.match(map.get('content-security-policy') ?? '', /base-uri 'self'/);

  const apiMap = new Map(apiEntry.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.match(apiMap.get('cache-control') ?? '', /no-store/);
});

test('.vercelignore blocks internal directories, tests, docs, scripts, and secrets from deploys', () => {
  for (const entry of ['tests', 'scripts', 'docs', 'supabase', '.env', 'assets/admin', 'assets/legacy']) {
    assert.match(vercelIgnore, new RegExp(`^${entry.replace('.', '\\.')}$`, 'm'), `${entry} ignored`);
  }
  assert.equal(existsSync(new URL('assets/admin', root)), false, 'deprecated assets/admin removed');
  assert.equal(existsSync(new URL('.codex', root)), false, 'AI context .codex removed');
  assert.equal(existsSync(new URL('.superpowers', root)), false, 'AI context .superpowers removed');
  assert.equal(existsSync(new URL('docs/superpowers', root)), false, 'AI plans removed');
});

test('public HTML pages load site-guard.js and declare MNRV author metadata', async () => {
  const pages = [
    'index.html',
    'assets/mnrv.html',
    'contact.html',
    'intakeformulier.html',
    'portfolio.html',
    'mediaplayer.html',
    'minesweeper.html',
    'diensten/index.html',
    'diensten/websites-apps/index.html',
  ];
  for (const page of pages) {
    const html = await read(page);
    assert.match(html, /<script[^>]+src="\/js\/site-guard\.js"/, `${page} loads site-guard.js`);
    assert.match(
      html,
      /<meta\s+name="author"\s+content="MNRV Development by Dave Vera">/i,
      `${page} sets author metadata`,
    );
  }
  const pkg = JSON.parse(pkgRaw);
  assert.equal(pkg.author, 'MNRV Development by Dave Vera');
  assert.equal(pkg.private, true);
});

test('intakeformulier.html renders uploaded filenames without innerHTML XSS', () => {
  const fnMatch = intakeHtml.match(/function renderFileList[\s\S]*?\n\}/);
  assert.ok(fnMatch, 'renderFileList exists');
  assert.doesNotMatch(fnMatch[0], /\.innerHTML\s*=/);
});

function mockRes() {
  const headers = {};
  let body = '';
  return {
    statusCode: 0,
    headers,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    end(chunk) {
      body += chunk || '';
    },
    json() {
      return JSON.parse(body);
    },
  };
}

test('api/send-intake-mail rejects non-POST, foreign origins, invalid payloads, and sets no-store', async () => {
  const handler = require('../api/send-intake-mail.js');

  const resGet = mockRes();
  await handler({ method: 'GET', headers: {} }, resGet);
  assert.equal(resGet.statusCode, 405);
  assert.match(resGet.headers['cache-control'], /no-store/);

  const resForeign = mockRes();
  await handler(
    { method: 'POST', headers: { origin: 'https://evil.example', 'x-forwarded-for': '198.51.100.1' }, body: {} },
    resForeign,
  );
  assert.equal(resForeign.statusCode, 403);

  const prevKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = 'test-key';
  try {
    const resBad = mockRes();
    await handler(
      {
        method: 'POST',
        headers: { origin: 'https://mnrv.nl', 'x-forwarded-for': '198.51.100.2' },
        body: { intake_id: 'not-a-uuid', client_email: 'bad', client_name: '' },
      },
      resBad,
    );
    assert.equal(resBad.statusCode, 400);
  } finally {
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
  }
});

test('api/lava/session rejects foreign Origin headers', async () => {
  const { default: sessionHandler } = await import('../api/lava/session.mjs');
  const res = mockRes();
  await sessionHandler(
    { method: 'POST', headers: { origin: 'https://attacker.example' }, body: { turnstileToken: 'x' } },
    res,
  );
  assert.equal(res.statusCode, 403);
  assert.equal(res.json().error, 'forbidden_origin');
  assert.match(res.headers['cache-control'], /no-store/);
});
test('pinned CDN dependencies enforce SHA-384 SRI and drop unpkg/@latest', async () => {
  assert.doesNotMatch(vercelRaw, /unpkg\.com/i, 'unpkg.com removed from CSP');
  for (const page of ['index.html', 'intakeformulier.html', 'freecell/FreecellJS.html']) {
    const html = await read(page);
    assert.doesNotMatch(html, /unpkg\.com/i, `${page} must not load unpkg.com`);
    assert.doesNotMatch(html, /@latest\b/i, `${page} must not use @latest CDN tags`);
    assert.doesNotMatch(html, /supabase-js@2["']/i, `${page} must pin exact supabase-js version`);

    const jsdelivrScripts = html.match(/<script[^>]+cdn\.jsdelivr\.net[^>]*>/gi) ?? [];
    for (const tag of jsdelivrScripts) {
      assert.match(tag, /\bintegrity="sha384-[A-Za-z0-9+/=]+"/, `${page}: SRI missing on ${tag}`);
      assert.match(tag, /\bcrossorigin="anonymous"/, `${page}: crossorigin missing on ${tag}`);
    }
  }
});

test('FreeCell uses patched jQuery 3.7.1 + jQuery UI 1.14.1 without legacy vulnerable bundles', async () => {
  const fcHtml = await read('freecell/FreecellJS.html');
  assert.match(fcHtml, /js\/jquery-3\.7\.1\.min\.js/);
  assert.match(fcHtml, /js\/jquery-migrate-3\.5\.2\.min\.js/);
  assert.match(fcHtml, /js\/jquery-ui-1\.14\.1\/jquery-ui\.min\.js/);
  assert.equal(existsSync(new URL('freecell/js/jquery-3.0.0.min.js', root)), false);
  assert.equal(existsSync(new URL('freecell/js/jquery-ui-1.11.4', root)), false);
});