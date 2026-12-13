import {AutoModel, AutoTokenizer, env, FeatureExtractionPipeline} from '@huggingface/transformers';
import {dot} from './domain.ts';
import {MODEL, REVISION} from './ai-model.ts';
import type {SearchRequest, SearchResponse} from './ai.ts';

env.useWasmCache = false;
// Transformers.js 4.3.2 checks tokenizer metadata without forwarding the requested revision.
env.remotePathTemplate = `{model}/resolve/${REVISION}/`;
const wasm = env.backends.onnx.wasm;
if (!wasm) throw new Error('ONNX WebAssembly backend unavailable.');
wasm.wasmPaths = {
  mjs: '/onnx/ort-wasm-simd-threaded.asyncify.mjs',
  wasm: '/onnx/ort-wasm-simd-threaded.asyncify.wasm',
};
wasm.numThreads = 1;

let extractorPromise: ReturnType<typeof loadExtractor> | undefined;
let corpusCache: {key: string; vectors: number[][]} | undefined;

async function loadExtractor() {
  const [tokenizer, model] = await Promise.all([
    AutoTokenizer.from_pretrained(MODEL, {revision: REVISION}),
    AutoModel.from_pretrained(MODEL, {revision: REVISION, dtype: 'q8', device: 'wasm'}),
  ]);
  return new FeatureExtractionPipeline({task: 'feature-extraction', model, tokenizer});
}

async function search({query, policies, includeVectors}: SearchRequest) {
  extractorPromise ??= loadExtractor().catch((error: unknown) => {
    extractorPromise = undefined;
    throw error;
  });
  const extractor = await extractorPromise;
  const encode = async (text: string): Promise<number[]> =>
    Array.from((await extractor(text, {pooling: 'mean', normalize: true})).data);
  const key = JSON.stringify(policies);
  if (corpusCache?.key !== key) {
    const vectors: number[][] = [];
    for (const policy of policies) vectors.push(await encode('passage: ' + policy.title + ' ' + policy.text)); // NOSONAR
    corpusCache = {key, vectors};
  }
  const vectors = corpusCache.vectors;
  const vector = await encode('query: ' + query);
  const matches = policies
    .map((policy, index) => ({...policy, score: dot(vector, vectors[index] ?? [])}))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return includeVectors ? {matches, vectors: policies.map((policy, index) => ({id: policy.id, vector: vectors[index]!})), queryVector: vector}
    : {matches};
}

globalThis.addEventListener('message', (event: MessageEvent<SearchRequest>) => { // NOSONAR: Dedicated worker messages use the creator's channel; event.origin is empty.
  void search(event.data).then(
    result => globalThis.postMessage({id: event.data.id, ...result} satisfies SearchResponse),
    (error: unknown) => globalThis.postMessage({
      id: event.data.id,
      error: error instanceof Error ? error.message : String(error),
    } satisfies SearchResponse),
  );
});
