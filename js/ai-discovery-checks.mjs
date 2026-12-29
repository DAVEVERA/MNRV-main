function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g)].map(([, key, value]) => [key.toLowerCase(), value]));
}

function hasLink(html, rel, href, type) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].some(([tag]) => {
    const attrs = attributes(tag);
    return attrs.rel?.split(/\s+/).includes(rel) && attrs.href === href && (!type || attrs.type === type);
  });
}

function localPath(value) {
  return typeof value === 'string' && /^\/(?!\/)[a-zA-Z0-9_./-]+$/.test(value) && !value.split('/').includes('..');
}

function validateManifest(manifest) {
  if (manifest.version !== 1 || manifest.siteUrl !== 'https://mnrv.nl' || !Array.isArray(manifest.documents) || manifest.documents.length < 3 || manifest.documents.length > 50) throw new Error('De publieke inventaris heeft niet het verwachte MNRV-formaat.');
  for (const doc of manifest.documents) {
    if (!doc || typeof doc.title !== 'string' || !localPath(doc.html) || !localPath(doc.markdown) || !doc.markdown.endsWith('.md')) throw new Error('De inventaris bevat een ongeldige pagina of tekstversie.');
  }
  if (!Array.isArray(manifest.indexes) || manifest.indexes.length !== 2 || !manifest.indexes.some((item) => item.path === '/llms.txt') || !manifest.indexes.some((item) => item.path === '/llms-full.txt')) throw new Error('De inventaris mist de twee verwachte AI-indexen.');
}

export async function checkAiDiscovery({ baseUrl, fetcher = fetch, onResult = () => {} }) {
  const base = new URL(baseUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) throw new Error('Gebruik een HTTP- of HTTPS-adres zonder inloggegevens.');
  const checks = [];
  const request = async (path, expectedType) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetcher(new URL(path, base.origin), { cache: 'no-store', credentials: 'omit', redirect: 'error', signal: controller.signal });
      const evidence = { httpStatus: response.status, contentType: response.headers.get('content-type'), linkHeader: response.headers.get('link') };
      if (response.status !== 200) throw Object.assign(new Error(`HTTP ${response.status}; verwacht 200.`), { evidence });
      const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (!expectedType.includes(type)) throw Object.assign(new Error(`Teksttype ${type || 'ontbreekt'}; verwacht ${expectedType.join(' of ')}.`), { evidence });
      return { body: await response.text(), headers: response.headers, evidence };
    } finally {
      clearTimeout(timeout);
    }
  };
  const run = async (title, path, inspect) => {
    let result;
    let observed;
    const get = async (requestPath, expectedType) => {
      const response = await request(requestPath, expectedType);
      observed = response.evidence;
      return response;
    };
    try {
      const evidence = await inspect(get);
      result = { title, path, passed: true, detail: 'In orde voor deze controle.', evidence };
    } catch (error) {
      const evidence = error?.evidence ?? observed;
      result = { title, path, passed: false, detail: error instanceof Error ? error.message : 'De controle kon niet worden afgerond.', ...(evidence ? { evidence } : {}) };
    }
    checks.push(result);
    onResult(result);
  };
  let manifest;
  await run('Publieke inventaris', '/ai/site.json', async (get) => {
    const { body, evidence } = await get('/ai/site.json', ['application/json']);
    manifest = JSON.parse(body);
    validateManifest(manifest);
    return evidence;
  });
  if (checks[0].passed) {
    const tasks = [];
    for (const index of manifest.indexes) tasks.push(() => run(index.path === '/llms.txt' ? 'Compacte AI-index' : 'Uitgebreide tekstbundel', index.path, async (get) => {
      const { body, evidence } = await get(index.path, ['text/plain']);
      if (!/^# MNRV[^\n]*\r?\n\r?\n> /.test(body) || /<html|<!doctype/i.test(body)) throw new Error('De verwachte MNRV-tekst ontbreekt of de server levert HTML.');
      for (const doc of manifest.documents.filter((doc) => index.path === '/llms.txt' || doc.html.startsWith('/diensten/'))) {
        if (!body.includes(index.path === '/llms.txt' ? `${manifest.siteUrl}${doc.markdown}` : `Bron: ${manifest.siteUrl}${doc.html}`)) throw new Error(`Ontbrekende verwijzing naar ${doc.title}.`);
      }
      return evidence;
    }));
    for (const doc of manifest.documents) {
      tasks.push(() => run(`${doc.title}: tekstversie`, doc.markdown, async (get) => {
        const { body, evidence } = await get(doc.markdown, ['text/markdown']);
        if (!/^# .+\r?\n/.test(body) || /<html|<!doctype/i.test(body)) throw new Error('Geen Markdown-document met een titel.');
        if (!body.includes(`Bron: ${manifest.siteUrl}${doc.html}`)) throw new Error('De verwijzing naar de oorspronkelijke webpagina ontbreekt.');
        return evidence;
      }));
      tasks.push(() => run(`${doc.title}: bron en HTML-links`, doc.html, async (get) => {
        const { body, evidence } = await get(doc.html, ['text/html']);
        if (!hasLink(body, 'canonical', `${manifest.siteUrl}${doc.html}`) || !hasLink(body, 'describedby', '/llms.txt', 'text/plain') || !hasLink(body, 'alternate', `${manifest.siteUrl}${doc.markdown}`, 'text/markdown')) throw new Error('Een canonical-, AI-index- of Markdown-link in de HTML ontbreekt.');
        const blocks = [...body.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
        if (!blocks.length) throw new Error('Er is geen JSON-LD gevonden.');
        for (const [, json] of blocks) JSON.parse(json);
        return evidence;
      }));
      tasks.push(() => run(`${doc.title}: canonical-header`, doc.markdown, async (get) => {
        const { headers, evidence } = await get(doc.markdown, ['text/markdown']);
        const expected = `<${manifest.siteUrl}${doc.html}>; rel="canonical"`;
        if (!headers.get('link')?.includes(expected)) throw new Error('De HTTP Link-header naar de canonieke HTML-pagina ontbreekt. Deze header wordt op Vercel ingesteld.');
        return evidence;
      }));
    }
    tasks.push(() => run('Sitemap met de bronpagina’s', '/sitemap.xml', async (get) => {
      const { body, evidence } = await get('/sitemap.xml', ['application/xml', 'text/xml']);
      if (!body.includes('http://www.sitemaps.org/schemas/sitemap/0.9')) throw new Error('Geen sitemap in het verwachte XML-formaat.');
      for (const doc of manifest.documents) if (!body.includes(`<loc>${manifest.siteUrl}${doc.html}</loc>`)) throw new Error(`${doc.title} ontbreekt in de sitemap.`);
      return evidence;
    }));
    tasks.push(() => run('Crawlerregels beschikbaar', '/robots.txt', async (get) => {
      const { body, evidence } = await get('/robots.txt', ['text/plain']);
      if (!/^User-agent:/im.test(body)) throw new Error('Geen User-agent-regel gevonden.');
      return evidence;
    }));
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(4, tasks.length) }, async () => {
      while (next < tasks.length) await tasks[next++]();
    }));
  }
  const passed = checks.filter((check) => check.passed).length;
  return { version: 1, target: base.origin, checkedAt: new Date().toISOString(), scope: 'Technische momentopname; geen ranking-, indexerings- of volledige toegankelijkheidsmeting.', summary: { passed, failed: checks.length - passed, total: checks.length }, checks };
}
