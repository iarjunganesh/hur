// Opt-in browser inference: no tokens, hosted inference API or private data.
import type {Policy, Scored} from './domain.ts';
import {SearchQuerySchema} from './schemas.ts';

export {MODEL, REVISION} from './ai-model.ts';

export interface SearchRequest {
  id: number;
  query: string;
  policies: Policy[];
  includeVectors?: boolean;
}

export type SearchResponse =
  | {id: number; matches: Array<Scored<Policy>>; vectors?: {id: string; vector: number[]}[]; queryVector?: number[]}
  | {id: number; error: string};

let worker: Worker | undefined;
let nextId = 0;
type SearchSuccess = Extract<SearchResponse, {matches: Array<Scored<Policy>>}>;
const pending = new Map<number, {resolve: (result: SearchSuccess) => void; reject: (error: Error) => void}>();

function getWorker(): Worker {
  if (worker) return worker;
  const instance = new Worker(new URL('./ai-worker.ts', import.meta.url), {type: 'module'});
  instance.onmessage = (event: MessageEvent<SearchResponse>) => {
    const request = pending.get(event.data.id);
    if (!request) return;
    pending.delete(event.data.id);
    if ('error' in event.data) request.reject(new Error(event.data.error));
    else request.resolve(event.data);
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
export async function semanticSearch(query: string, policies: Policy[], databaseMode = false): Promise<Array<Scored<Policy>>> {
  query = SearchQuerySchema.parse(query);
  if (!query.trim()) return [];
  const instance = getWorker();
  const id = ++nextId;
  const result = await new Promise<SearchSuccess>((resolve, reject) => {
    pending.set(id, {resolve, reject});
    try {
      instance.postMessage({id, query, policies, includeVectors: databaseMode} satisfies SearchRequest);
    } catch (error) {
      pending.delete(id);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  if (!databaseMode) return result.matches;
  if (!result.vectors || !result.queryVector) throw new Error('Embedding worker did not return vectors.');
  const send = async (input: unknown): Promise<unknown> => {
    const response = await fetch('/api/workspace', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error('Local vector search failed.');
    return response.json();
  };
  await send({type: 'vectors', vectors: result.vectors});
  const found = await send({type: 'search', vector: result.queryVector});
  if (!Array.isArray(found)) throw new Error('Invalid vector search response.');
  return found.map((item: unknown) => {
    if (!item || typeof item !== 'object' || !('id' in item) || !('score' in item)
        || typeof item.id !== 'string' || typeof item.score !== 'number' || !Number.isFinite(item.score)) {
      throw new Error('Invalid vector search result.');
    }
    const policy = policies.find(entry => entry.id === item.id);
    if (!policy) throw new Error('Unknown vector search result.');
    return {...policy, score: item.score};
  });
}
