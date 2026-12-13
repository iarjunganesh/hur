// Opt-in browser inference: no tokens, no hosted inference API and no private data.
// The library version and the model revision are pinned. The Xenova repository card declares no
// licence of its own; the base model, intfloat/multilingual-e5-small, is MIT (read 2026-12-05).
// Validate model loading, latency and licence again before any production or publication use.
import {dot, type Policy, type Scored} from './domain.ts';
import {SearchQuerySchema} from './schemas.ts';

export const MODEL = 'Xenova/multilingual-e5-small';
export const REVISION = '761b726dd34fb83930e26aab4e9ac3899aa1fa78';
export const LIBRARY: string = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

/** The part of the Transformers.js API this adapter uses. */
type Extractor = (text: string, options: {pooling: 'mean'; normalize: boolean}) => Promise<{data: ArrayLike<number>}>;
interface TransformersModule {
  env: {useWasmCache: boolean};
  pipeline(task: 'feature-extraction', model: string, options: {revision: string; dtype: 'q8'; device: 'wasm'}): Promise<Extractor>;
}

let extractorPromise: Promise<Extractor> | undefined;
let corpusCache: {key: string; vectors: number[][]} | undefined;

/**
 * Returns the three passages nearest to the query by cosine similarity of normalised embeddings.
 * There is no relevance threshold: an unrelated query still gets three passages. Scores are
 * similarities, not calibrated confidence; nothing is generated and no policy decision is made.
 */
export async function semanticSearch(query: string, policies: Policy[]): Promise<Array<Scored<Policy>>> {
  query = SearchQuerySchema.parse(query);
  if (!query.trim()) return [];
  extractorPromise ??= (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ LIBRARY) as Promise<TransformersModule>)
    .then(({env, pipeline}) => {
      // Import the ONNX Runtime WASM factory from the CDN directly. With the cache on, Transformers.js
      // re-serves it from a blob: URL, which the Content-Security-Policy's script-src rightly refuses.
      env.useWasmCache = false;
      return pipeline('feature-extraction', MODEL, {revision: REVISION, dtype: 'q8', device: 'wasm'});
    })
    .catch((error: unknown) => {
      extractorPromise = undefined;
      throw error;
    });
  const extractor = await extractorPromise;
  const encode = async (text: string): Promise<number[]> => Array.from((await extractor(text, {pooling: 'mean', normalize: true})).data);
  const key = JSON.stringify(policies);
  if (corpusCache?.key !== key) {
    const vectors: number[][] = [];
    // One passage at a time: the single WASM session gains nothing from concurrent calls.
    for (const policy of policies) vectors.push(await encode('passage: ' + policy.title + ' ' + policy.text)); // NOSONAR
    corpusCache = {key, vectors};
  }
  const vector = await encode('query: ' + query);
  const vectors = corpusCache.vectors;
  return policies
    .map((p, i) => ({...p, score: dot(vector, vectors[i] ?? [])}))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
