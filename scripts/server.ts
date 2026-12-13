/** Serve the production export locally, with its generated response headers and 404 document. */
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import {extname, join, relative, resolve, sep} from 'node:path';
import {isMain} from './lib/repo.ts';
import {CSP, documentPolicy, headersFor, OUTPUT, STATIC_ROOT} from './lib/static-export.ts';
import type {OutputConfig} from './lib/static-export.ts';

export const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'text/xml; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

export function resolvePath(pathname: string, base = STATIC_ROOT): string | null {
  const path = resolve(base, '.' + decodeURIComponent(pathname));
  const top = resolve(base);
  return path === top || path.startsWith(top + sep) ? path : null;
}

async function fileInfo(path: string) {
  try {
    return await stat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT' || (error as NodeJS.ErrnoException).code === 'ENOTDIR') return;
    throw error;
  }
}

export function createStaticServer(): http.Server {
  const config = JSON.parse(readFileSync(join(OUTPUT, 'config.json'), 'utf8')) as OutputConfig;
  const send = async (res: http.ServerResponse, status: number, file: string, method: string): Promise<void> => {
    const data = await readFile(file);
    const path = '/' + relative(STATIC_ROOT, file).split(sep).join('/');
    const headers = headersFor(path, config);
    if (extname(file) === '.html' && headers[CSP] !== documentPolicy(data.toString('utf8'))) {
      throw new Error('The static export and CSP metadata do not match');
    }
    res.writeHead(status, {...headers, 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store'});
    res.end(method === 'HEAD' ? undefined : data);
  };
  return http.createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    if (!['GET', 'HEAD'].includes(method)) { res.writeHead(405, {Allow: 'GET, HEAD'}); res.end(); return; }
    try {
      const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
      const path = resolvePath(pathname);
      if (!path) { res.writeHead(403); res.end(); return; }
      const info = await fileInfo(path);
      if (info?.isFile()) {
        await send(res, 200, path, method);
        return;
      }
      const index = join(path, 'index.html');
      if (info?.isDirectory() && (await fileInfo(index))?.isFile()) {
        await send(res, 200, index, method);
        return;
      }
      await send(res, 404, join(STATIC_ROOT, '404.html'), method);
    } catch {
      res.writeHead(500, {...headersFor('/', config), 'Content-Type': MIME['.txt']});
      res.end(method === 'HEAD' ? undefined : 'Static site unavailable. Rebuild and restart the local server.');
    }
  });
}

if (isMain(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  createStaticServer().listen(port, '127.0.0.1', () => console.log('HuR running at http://localhost:' + port));
}
