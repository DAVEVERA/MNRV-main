import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (rel) => readFile(new URL(rel, root), 'utf8');

const [vercelRaw, vercelIgnore, pkgRaw] = await Promise.all([
  read('vercel.json'),
  read('.vercelignore'),
  read('package.json'),
]);

test('vercel.json enforces core browser security headers and tightened CSP', () => {
  const config = JSON.parse(vercelRaw);
  assert.equal(config.buildCommand, '', 'Vercel serves committed static output without invoking excluded build scripts');
  const globalEntry = config.headers.find((h) => h.source === '/(.*)');
  assert.ok(globalEntry, 'global header rule exists');

  const map = new Map(globalEntry.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.match(map.get('strict-transport-security') ?? '', /max-age=\d+/);
  assert.equal(map.get('x-content-type-options'), 'nosniff');
  assert.equal(map.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(map.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(map.get('permissions-policy') ?? '', /microphone=\(self\)/);
  assert.match(map.get('permissions-policy') ?? '', /camera=\(\)/);

  const csp = map.get('content-security-policy') ?? '';
  assert.match(csp, /frame-ancestors 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.doesNotMatch(csp, /unpkg\.com|supabase\.co|elevenlabs\.io|livekit\.cloud|challenges\.cloudflare\.com/i);
});

test('removed LAVA, legacy intake/contact forms, and Supabase are completely gone', () => {
  for (const removed of [
    'api/lava',
    'api/send-intake-mail.js',
    'supabase',
    'contact.html',
    'intakeformulier.html',
    'docs',
    'css/lava.css',
    'js/lava',
    'scripts/configure-lava-agent.mjs',
    'assets/admin',
    '.codex',
    '.superpowers',
  ]) {
    assert.equal(existsSync(new URL(removed, root)), false, `${removed} must be removed`);
  }
  for (const entry of ['tests', 'scripts', 'docs', 'supabase', '.env', 'assets/admin', 'assets/legacy']) {
    assert.match(vercelIgnore, new RegExp(`^${entry.replace('.', '\\.')}$`, 'm'), `${entry} ignored`);
  }
});

test('public HTML pages load site-guard.js and declare MNRV author metadata', async () => {
  const pages = [
    'index.html',
    'assets/mnrv.html',
    'portfolio.html',
    'mediaplayer.html',
    'minesweeper.html',
    'freecell/FreecellJS.html',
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
  assert.equal(pkg.dependencies?.['@elevenlabs/elevenlabs-js'], undefined);
});

test('pinned CDN dependencies enforce SHA-384 SRI and drop unpkg/@latest', async () => {
  for (const page of ['index.html', 'assets/mnrv.html', 'freecell/FreecellJS.html']) {
    const html = await read(page);
    assert.doesNotMatch(html, /unpkg\.com/i, `${page} must not load unpkg.com`);
    assert.doesNotMatch(html, /@latest\b/i, `${page} must not use @latest CDN tags`);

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

test('Buis 3D intake endpoints enforce origin checks, rate limits, env secrets, and target info@mnrv.nl', async () => {
  const [ttsApi, intakeApi, buisHtml, buisJs, gitIgnore] = await Promise.all([
    read('api/buis-tts.js'),
    read('api/buis-intake.js'),
    read('components/david-en-marleen/index.html'),
    read('components/david-en-marleen/intake.js'),
    read('.gitignore'),
  ]);

  assert.match(ttsApi, /isAllowedOrigin/);
  assert.match(ttsApi, /checkRateLimit/);
  assert.match(ttsApi, /process\.env\.ELEVENLABS_API_KEY/);
  assert.doesNotMatch(ttsApi, /sk_[a-zA-Z0-9]{20,}/);

  assert.match(intakeApi, /isAllowedOrigin/);
  assert.match(intakeApi, /checkRateLimit/);
  assert.match(intakeApi, /process\.env\.RESEND_API_KEY/);
  assert.match(intakeApi, /TARGET_EMAIL\s*=\s*"info@mnrv\.nl"/);
  assert.match(intakeApi, /escapeHtml/);

  assert.match(buisHtml, /<script[^>]+src="\/js\/site-guard\.js"/);
  assert.match(buisHtml, /<meta\s+name="author"\s+content="MNRV Development by Dave Vera">/i);
  assert.doesNotMatch(buisHtml, /claude/i);
  assert.doesNotMatch(buisJs, /claude/i);
  assert.match(buisJs, /\/api\/buis-tts/);
  const interviewJs = await read('components/david-en-marleen/interview.js');
  assert.doesNotMatch(interviewJs, /claude/i);
  assert.match(buisJs, /\/api\/buis-intake/);

  assert.match(vercelIgnore, /^components\/mnrv-intake\/\.env$/m);
  assert.match(gitIgnore, /^components\/mnrv-intake\/\.env$/m);
});

test('production performance, edge caching, and API resilience rules stay intact', async () => {
  const [mnrvHtml, fcHtml, ttsApi, intakeApi] = await Promise.all([
    read('assets/mnrv.html'),
    read('freecell/FreecellJS.html'),
    read('api/buis-tts.js'),
    read('api/buis-intake.js'),
  ]);
  const config = JSON.parse(vercelRaw);

  assert.match(mnrvHtml, /rel="preload"[^>]+href="img\/DaveHeel\.webp"[^>]+fetchpriority="high"/);
  assert.match(mnrvHtml, /class="buis-intake-frame"[\s\S]*?loading="lazy"/);
  assert.doesNotMatch(mnrvHtml, /<p class="hero-label">/);
  assert.equal((fcHtml.match(/gtag\('config', 'G-LTWVDY8K85'\)/g) || []).length, 1);
  assert.equal(existsSync(new URL('assets/img/televisiehoofden.png', root)), false);

  assert.match(ttsApi, /AbortSignal\.timeout/);
  assert.match(ttsApi, /application\/json/);
  assert.match(intakeApi, /AbortSignal\.timeout/);
  assert.match(intakeApi, /application\/json/);

  assert.ok(config.headers.some((h) => h.source === '/assets/fonts/(.*)'), 'immutable font cache rule exists');
  assert.ok(config.headers.some((h) => h.source === '/components/david-en-marleen/(.*\\.js)'), '3D bundle edge cache rule exists');
  assert.ok(config.headers.some((h) => h.source === '/api/(.*)'), 'API no-store cache rule exists');
});
