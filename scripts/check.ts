/**
 * Required files exist and every JSON file is valid. Type checking is `npm run typecheck`.
 *
 *   node scripts/check.ts
 */
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, errorMessage, repositoryFiles} from './lib/repo.ts';

const REQUIRED = [
  'LICENSE', 'LICENSE-DOCS', 'AGENTS.md', 'CLAUDE.md', 'HANDOFF.md', 'README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md',
  '.github/copilot-instructions.md', '.github/workflows/ci.yml', '.claude/settings.json', '.gitattributes',
  'tsconfig.json', 'tsconfig.web.json', 'package-lock.json',
  'docs/README.md', 'docs/CLAIMS.md', 'docs/sessions/README.md', 'docs/brand/GUIDELINES.md', 'docs/decisions/README.md',
  'src/web/app.ts', 'src/web/lib/domain.ts', 'src/web/lib/ai.ts',
  'public/index.html', 'public/404.html', 'public/manifest.webmanifest', 'public/robots.txt', 'public/sitemap.xml',
  'public/assets/brand/logo-dark.svg', 'public/assets/brand/logo-light.svg', 'public/assets/brand/icon.svg',
  'public/assets/brand/icon-192.png', 'public/assets/brand/icon-512.png', 'public/assets/brand/favicon.ico',
  'public/assets/brand/social-card.png', 'public/assets/brand/tokens.css', 'vercel.json',
];
const missing = REQUIRED.filter(f => !existsSync(join(ROOT, f)));
if (missing.length) {
  console.log(missing.map(f => `::error::Missing ${f}`).join('\n'));
  process.exit(1);
}

// TypeScript reads its configs as JSON with comments; whole-line // comments are dropped before parsing them.
const JSONC = /(?:^|\/)tsconfig(?:\.[\w-]+)?\.json$/;
const withoutLineComments = (text: string): string => text.split('\n').filter(line => !line.trimStart().startsWith('//')).join('\n');

let json = 0;
const invalid: string[] = [];
for (const f of repositoryFiles()) {
  if (!/\.(?:json|webmanifest)$/.test(f)) continue;
  json += 1;
  try {
    const text = readFileSync(join(ROOT, f), 'utf8');
    JSON.parse(JSONC.test(f) ? withoutLineComments(text) : text);
  } catch (error) {
    invalid.push(`${f}: ${errorMessage(error)}`);
  }
}
if (invalid.length) {
  console.log(invalid.map(p => `::error::Invalid JSON in ${p}`).join('\n'));
  process.exit(1);
}
console.log(`Required files present; ${json} JSON files valid.`);
