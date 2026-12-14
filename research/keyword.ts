import {readFileSync} from 'node:fs';
import {z} from 'zod';
import {lexicalSearch} from '../src/web/lib/domain.ts';
import {SearchQuerySchema, SeedSchema} from '../src/web/lib/schemas.ts';

const queries = z.array(SearchQuerySchema).parse(JSON.parse(readFileSync(0, 'utf8')));
const seed = SeedSchema.parse(JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')));
console.log(JSON.stringify(queries.map(query => lexicalSearch(query, seed.policies).map(match => match.id))));
