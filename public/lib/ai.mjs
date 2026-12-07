// Opt-in browser inference; no tokens, hosted inference APIs or private data.
// CDN import is deliberately pinned; verify model revision/license before production.
export const MODEL = 'Xenova/multilingual-e5-small';
const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
let extractorPromise;
let corpusCache;
export async function semanticSearch(query, policies) {
  if (!query.trim()) return [];
  const {dot} = await import('./domain.mjs');
  if (!extractorPromise) extractorPromise = import(CDN).then(({pipeline})=>pipeline('feature-extraction',MODEL,{dtype:'q8',device:'wasm'})).catch(e=>{extractorPromise=undefined;throw e;});
  const extractor = await extractorPromise;
  const encode = async text => Array.from((await extractor(text,{pooling:'mean',normalize:true})).data);
  const key = JSON.stringify(policies);
  if (!corpusCache || corpusCache.key!==key) {
    const vectors=[];
    for (const policy of policies) vectors.push(await encode('passage: '+policy.title+' '+policy.text));
    corpusCache={key,vectors};
  }
  const vector=await encode('query: '+query);
  // Similarity scores are not calibrated confidence; no generated answers or policy decisions.
  return policies.map((p,i)=>({...p,score:dot(vector,corpusCache.vectors[i])})).sort((a,b)=>b.score-a.score).slice(0,3);
}
