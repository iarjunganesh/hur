/**
 * Keyword-retrieval smoke set: five synthetic queries and the policy each should rank first.
 *
 *   npm run eval
 *
 * A regression check for the lexical baseline, not a benchmark: five cases measure nothing about
 * quality, and the embedding model is not evaluated here.
 */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {lexicalSearch} from '../src/web/lib/domain.ts';
import {SeedSchema} from '../src/web/lib/schemas.ts';
import {ROOT} from './lib/repo.ts';

interface Case {
  id: string;
  query: string;
  expected: string | null;
}

const seed = SeedSchema.parse(JSON.parse(readFileSync(join(ROOT, 'public/data/seed.json'), 'utf8')));
const cases = JSON.parse(readFileSync(join(ROOT, 'huggingface/dataset/evaluation.json'), 'utf8')) as Case[];

const results = cases.map(c => {
  const actual = lexicalSearch(c.query, seed.policies)[0]?.id ?? null;
  return {id: c.id, expected: c.expected, actual, pass: actual === c.expected};
});
console.table(results);
console.log(`Keyword baseline top-1: ${results.filter(r => r.pass).length}/${results.length}. Small synthetic smoke set; not a model benchmark.`);
if (results.some(r => !r.pass)) process.exitCode = 1;
