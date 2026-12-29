import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, join, normalize, relative as relativePath, sep } from 'node:path';

const root = process.cwd();
const port = Number(process.env.PORT || 4173);
const { headers: headerRules } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));

function fileHeaders(pathname) {
  const headers = {};
  for (const rule of headerRules.filter((entry) => entry.source !== '/(.*)')) {
    const pattern = rule.source.split('/');
    const segments = pathname.split('/');
    const params = {};
    if (pattern.length !== segments.length || !pattern.every((part, index) => {
      if (/^:[a-zA-Z]+$/.test(part)) {
        params[part.slice(1)] = segments[index];
        return segments[index].length > 0;
      }
      return part === segments[index];
    })) continue;
    for (const { key, value } of rule.headers) headers[key] = value.replace(/:([a-zA-Z]+)\b/g, (match, name) => params[name] ?? match);
  }
  return headers;
}
const types = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webm': 'video/webm',
  '.webp': 'image/webp'
};

createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const relative = normalize(pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
  let file = join(root, relative);
  const pathFromRoot = relativePath(root, file);

  if (pathFromRoot === '..' || pathFromRoot.startsWith(`..${sep}`) || isAbsolute(pathFromRoot)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    let details = await stat(file);
    if (details.isDirectory()) {
      file = join(file, 'index.html');
      details = await stat(file);
    }
    if (!details.isFile()) throw new Error('not-file');
    response.writeHead(200, {
      'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      ...fileHeaders(pathname)
    });
    createReadStream(file).pipe(response);
  } catch (error) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  process.stdout.write(`Static server listening on http://127.0.0.1:${port}\n`);
});
