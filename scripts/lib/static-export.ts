import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {parse} from 'parse5';
import type {DefaultTreeAdapterTypes} from 'parse5';
import {ROOT} from './repo.ts';
import {THEME_INIT_SCRIPT} from '../../src/web/lib/theme.ts';

export const OUTPUT = join(ROOT, '.vercel', 'output');
export const STATIC_ROOT = join(OUTPUT, 'static');
export const CSP = 'Content-Security-Policy';
export const baseHeaders: Readonly<Record<string, string>> = JSON.parse(readFileSync(new URL('../static-headers.json', import.meta.url), 'utf8'));

interface Route {
  src: string;
  headers?: Record<string, string>;
  dest?: string;
  status?: number;
  continue?: boolean;
}
export interface OutputConfig {version: 3; routes: Array<Route | {handle: 'filesystem'}>}

const nextBootstrap = '(self.__next_f=self.__next_f||[]).push([0])';
const chunkPath = /^static\/chunks\/[\w.~\-]+\.js$/;

function isNextScript(text: string): boolean {
  if (text === nextBootstrap) return true;
  const flight = /^self\.__next_f\.push\(([\s\S]+)\)$/.exec(text);
  const chunks = /^\(globalThis\["TURBOPACK"\] \|\| \(globalThis\["TURBOPACK"\] = \[\]\)\)\.push\(([\s\S]+)\);$/.exec(text);
  try {
    if (flight?.[1]) {
      const segment: unknown = JSON.parse(flight[1]);
      return Array.isArray(segment) && segment.length === 2 && segment[0] === 1 && typeof segment[1] === 'string';
    }
    if (chunks?.[1]) {
      const manifest: {otherChunks?: unknown; runtimeModuleIds?: unknown} = JSON.parse(chunks[1]);
      return Object.keys(manifest).length === 2
        && Array.isArray(manifest.otherChunks) && manifest.otherChunks.every(path => typeof path === 'string' && chunkPath.test(path))
        && Array.isArray(manifest.runtimeModuleIds) && manifest.runtimeModuleIds.every(Number.isSafeInteger);
    }
  } catch {
    return false;
  }
  return false;
}

export function scriptHashes(html: string): string[] {
  const hashes = new Set<string>();
  const visit = (node: DefaultTreeAdapterTypes.Node): void => {
    if ('attrs' in node) {
      if (node.tagName === 'style' || node.attrs.some(attribute => attribute.name === 'style' || /^on/i.test(attribute.name))) {
        throw new Error('Inline style or event handler in the static export');
      }
      if (node.tagName === 'script') {
        const source = node.attrs.find(attribute => attribute.name === 'src');
        const text = node.childNodes.map(child => 'value' in child ? child.value : '').join('');
        if (source) {
          if (text.trim() || !source.value.startsWith('/_next/') || !chunkPath.test(source.value.slice('/_next/'.length))) {
            throw new Error('Unexpected script source in the static export');
          }
        } else {
          // The theme script is allowed only byte for byte, so any other inline script still fails.
          if (!(text === THEME_INIT_SCRIPT || isNextScript(text)) || node.attrs.some(attribute => attribute.name !== 'id')) {
            throw new Error('Unexpected inline script in the static export');
          }
          hashes.add("'sha256-" + createHash('sha256').update(text).digest('base64') + "'");
        }
      }
      if (node.tagName === 'template' && 'content' in node) visit(node.content as DefaultTreeAdapterTypes.DocumentFragment);
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  };
  visit(parse(html));
  return [...hashes].sort((a, b) => a.localeCompare(b));
}

export function documentPolicy(html: string): string {
  const hashes = scriptHashes(html);
  const policy = baseHeaders[CSP];
  if (!policy || !/(?:^|;)\s*script-src\s/.test(policy)) throw new Error('Static export requires a base script-src policy');
  return policy.replace(/((?:^|;)\s*script-src\s[^;]+)/, original => [original, ...hashes].join(' '));
}

export function outputConfig(documents: ReadonlyMap<string, string>): OutputConfig {
  const routes: OutputConfig['routes'] = [{src: '^/.*$', headers: {...baseHeaders}, continue: true}];
  for (const [file, policy] of documents) {
    const path = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const source = file === 'index.html' ? '^/(?:index\\.html)?$' : '^/' + path + '$';
    routes.push({src: source, headers: {[CSP]: policy}, continue: true});
  }
  const fallback = documents.get('404.html');
  if (!documents.has('index.html') || !fallback) throw new Error('Static export requires index.html and 404.html');
  routes.push({src: '^/$', dest: '/index.html'}, {handle: 'filesystem'},
    {src: '^/.*$', dest: '/404.html', status: 404, headers: {[CSP]: fallback}});
  return {version: 3, routes};
}

export function headersFor(pathname: string, config: OutputConfig): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const route of config.routes) {
    if ('handle' in route) break;
    if (new RegExp(route.src).test(pathname)) Object.assign(headers, route.headers);
  }
  return headers;
}
