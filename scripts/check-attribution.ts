/**
 * Check that no commit message or pull request description credits an AI assistant.
 *
 *   node scripts/check-attribution.ts
 *
 * Reads the commits in BASE..HEAD (environment variables; default origin/main..HEAD) and, for a
 * GitHub pull request, its description from the event in GITHUB_EVENT_PATH. Commits and pull
 * requests are the maintainer's own (AGENTS.md): some assistants add a co-author trailer or a
 * "Generated with" footer by default, and this catches it before it reaches main. Exits non-zero
 * and prints each line found. Node built-ins only.
 */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {isMain} from './lib/repo.ts';

const ASSISTANTS = 'claude|anthropic|copilot|codex|openai|chatgpt|gemini';
const ATTRIBUTION = new RegExp(
  String.raw`^\s*co-authored-by:.*\b(?:${ASSISTANTS})\b`  // a co-author trailer naming an assistant
  + String.raw`|generated (?:with|by) \W*\[?\s*(?:${ASSISTANTS})`  // a "Generated with ..." footer
  + String.raw`|noreply@anthropic\.com`,
  'im',
);

/** The lines of `text` that credit an AI assistant. */
export function attributions(text: string): string[] {
  return text.split('\n').map(line => line.trim()).filter(line => ATTRIBUTION.test(line));
}

function commitMessages(base: string, head: string): Array<[sha: string, message: string]> {
  // --end-of-options: git reads the range as a revision even if it starts with "-".
  const out = execFileSync('git', ['log', '--format=%h%x00%B%x01', '--end-of-options', `${base}..${head}`], {encoding: 'utf8'}); // NOSONAR: Git from the PATH, see hasGit in lib/repo.ts
  return out.split('\x01').map(e => e.replace(/^\n+/, '')).filter(e => e.trim()).map(e => {
    const [sha = '', message = ''] = e.split('\x00');
    return [sha, message];
  });
}

if (isMain(import.meta.url)) {
  const base = process.env.BASE || 'origin/main', head = process.env.HEAD || 'HEAD';
  const found: string[] = [];
  for (const [sha, message] of commitMessages(base, head)) for (const line of attributions(message)) found.push(`commit ${sha}: ${line}`);
  if (process.env.GITHUB_EVENT_PATH) {
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')) as {pull_request?: {body?: string | null}};
    for (const line of attributions(event.pull_request?.body ?? '')) found.push(`pull request description: ${line}`);
  }
  for (const line of found) console.log(`::error::AI attribution: ${line}`);
  if (found.length) process.exitCode = 1;
  else console.log('No AI attribution in the checked commits or pull request description.');
}
