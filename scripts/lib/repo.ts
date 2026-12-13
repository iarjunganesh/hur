/** Helpers shared by the repository's check scripts. Node built-ins only. */
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

// Never walked when Git is unavailable: dependencies, build output and private or scratch folders.
const SKIP_DIRS = new Set(['.git', 'node_modules', '.local', '.tmp', 'coverage', 'test-results', 'playwright-report', '.vercel', '.next', 'out']);
const SKIP_FILES = new Set(['.env', '.hur-session.lock', 'next-env.d.ts']);

/** Legacy generated browser JavaScript that may still exist in older checkouts. */
export const GENERATED = /^public\/(?:app\.js|lib(?:\/.*\.js)?)$/;

const byCodePoint = (a: string, b: string): number => (a < b ? -1 : Number(a > b));

/** True when the module at `metaUrl` is the script Node was asked to run. */
export function isMain(metaUrl: string): boolean {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(metaUrl), invoked = resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

/** True when ROOT is inside a Git work tree. */
// Every script runs Git from the PATH, so SonarQube's S4036 is accepted wherever they call it:
// development tools must find Git wherever it is installed, and a PATH an attacker can write to is
// already compromised.
export function hasGit(root = ROOT): boolean {
  try {
    return execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim() === 'true'; // NOSONAR
  } catch { return false; }
}

/** The paths `git ls-files` prints for these arguments, unique and sorted. */
function gitFiles(root: string, args: readonly string[]): string[] {
  const out = execFileSync('git', ['ls-files', ...args], {cwd: root, encoding: 'utf8'}); // NOSONAR: Git from the PATH, see hasGit
  return [...new Set(out.split('\n').filter(Boolean))].sort(byCodePoint);
}

/**
 * Every path Git tracks or would add, relative and with forward slashes: tracked files, including
 * any deleted from the working tree without the deletion being staged, and untracked files that
 * are not ignored. For checks on what is or could be committed; outside Git, repositoryFiles.
 */
export function indexedFiles(root = ROOT): string[] {
  return hasGit(root) ? gitFiles(root, ['--cached', '--others', '--exclude-standard']) : repositoryFiles(root);
}

/**
 * The repository's files that exist in the working tree, relative and with forward slashes, for
 * checks that read them. Inside a Git work tree: indexedFiles without the tracked files deleted
 * but not yet staged as deleted. Otherwise a walk that skips SKIP_DIRS and the generated browser
 * code (see GENERATED).
 */
export function repositoryFiles(root = ROOT): string[] {
  if (hasGit(root)) {
    const deleted = new Set(gitFiles(root, ['--deleted']));
    return gitFiles(root, ['--cached', '--others', '--exclude-standard']).filter(f => !deleted.has(f));
  }
  const walk = (dir: string): string[] => readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : walk(join(dir, entry.name));
    return SKIP_FILES.has(entry.name) || entry.name.startsWith('.env.') ? [] : [join(dir, entry.name)];
  });
  return walk(root).map(f => relative(root, f).split(sep).join('/')).filter(f => !GENERATED.test(f)).sort(byCodePoint);
}

/** Prints problems as GitHub annotations and sets the exit code. Returns the problem count. */
export function report(problems: readonly string[], okMessage: string): number {
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length) {
    console.log(`${problems.length} problem(s).`);
    process.exitCode = 1;
  } else {
    console.log(okMessage);
  }
  return problems.length;
}

/** The message of a thrown value. */
export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
