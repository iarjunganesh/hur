// Opt-in browser inference: no tokens, hosted inference API or private data.
import type {Policy, Scored} from './domain.ts';
import {SearchQuerySchema} from './schemas.ts';

export {MODEL, REVISION} from './ai-model.ts';

export interface SearchRequest {
  id: number;
  query: string;
  policies: Policy[];
}

export type SearchResponse =
  | {id: number; matches: Array<Scored<Policy>>}
  | {id: number; error: string};

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, {resolve: (matches: Array<Scored<Policy>>) => void; reject: (error: Error) => void}>();

function getWorker(): Worker {
  if (worker) return worker;
  const instance = new Worker(new URL('./ai-worker.ts', import.meta.url), {type: 'module'});
  instance.onmessage = (event: MessageEvent<SearchResponse>) => {
    const request = pending.get(event.data.id);
    if (!request) return;
    pending.delete(event.data.id);
    if ('error' in event.data) request.reject(new Error(event.data.error));
    else request.resolve(event.data.matches);
  };
  const fail = () => {
    instance.terminate();
    if (worker === instance) worker = undefined;
    for (const request of pending.values()) request.reject(new Error('Embedding worker failed.'));
    pending.clear();
  };
  instance.onerror = fail;
  instance.onmessageerror = fail;
  worker = instance;
  return instance;
}

/** Returns the nearest passages by similarity, not confidence; no relevance threshold is applied. */
export function semanticSearch(query: string, policies: Policy[]): Promise<Array<Scored<Policy>>> {
  query = SearchQuerySchema.parse(query);
  if (!query.trim()) return Promise.resolve([]);
  const instance = getWorker();
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject});
    try {
      instance.postMessage({id, query, policies} satisfies SearchRequest);
    } catch (error) {
      pending.delete(id);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}
