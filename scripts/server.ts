/**
 * Local static server for public/. It sends the response headers vercel.json declares, so a local
 * run sees the same Content-Security-Policy as the deployed site, and serves public/404.html for
 * unknown paths. Binds to 127.0.0.1 only. Node built-ins only. `npm run dev` builds src/web first.
 *
 *   npm run dev            (PORT overrides the default 3000)
 */
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isMain} from './lib/repo.ts';

const root = fileURLToPath(new URL('../public/', import.meta.url));
export const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

/** A vercel.json `headers` rule. */
export interface HeaderRule {
  source: string;
  headers: Array<{key: string; value: string}>;
}

/** Converts a vercel.json `source` such as "/(.*)" or "/data/(.*)" to a RegExp. Other syntax is not supported. */
export function sourcePattern(source: string): RegExp {
  const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
  return new RegExp('^' + source.split('(.*)').map(escape).join('.*') + '$');
}

/** Every header of every rule whose source matches the path; a later rule overrides an earlier one. */
export function headersFor(pathname: string, rules: readonly HeaderRule[]): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const rule of rules) if (sourcePattern(rule.source).test(pathname)) for (const {key, value} of rule.headers) headers[key] = value;
  return headers;
}

/** The file under public/ that a URL path names, or null if it escapes public/. */
export function resolvePath(pathname: string, base = root): string | null {
  const path = resolve(base, '.' + decodeURIComponent(pathname));
  const top = resolve(base);
  return path === top || path.startsWith(top + sep) ? path : null;
}

if (isMain(import.meta.url)) {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as {headers?: HeaderRule[]};
  const rules = config.headers ?? [];
  const port = Number(process.env.PORT || 3000);
  const send = (res: http.ServerResponse, status: number, file: string, data: Buffer | string, method: string, pathname: string): void => {
    res.writeHead(status, {...headersFor(pathname, rules), 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store'});
    res.end(method === 'HEAD' ? undefined : data);
  };
  const server = http.createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    if (!['GET', 'HEAD'].includes(method)) { res.writeHead(405, {Allow: 'GET, HEAD'}); res.end(); return; }
    let pathname = '/';
    try {
      pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
      const path = resolvePath(pathname);
      if (!path) { res.writeHead(403); res.end(); return; }
      const file = (await stat(path)).isDirectory() ? resolve(path, 'index.html') : path;
      send(res, 200, file, await readFile(file), method, pathname);
    } catch {
      const notFound = resolve(root, '404.html');
      send(res, 404, notFound, await readFile(notFound).catch(() => 'Not found'), method, pathname);
    }
  });
  server.listen(port, '127.0.0.1', () => console.log(`HuR running at http://localhost:${port}`));
}
