/**
 * Local session lock for agents and people working on this checkout.
 *
 *   npm run session:status
 *   npm run session:start -- --agent claude --task HUR-001
 *   npm run session:end
 *   npm run session:abandon -- --confirm yes
 *
 * The lock is local, not distributed: it stops two writers on one checkout, nothing more. `end`
 * refuses to release it until HANDOFF.md has changed since `start` (its modification time; the
 * content is not validated). The session log (the handoff's newest entries, older ones in
 * docs/engineering/sessions.md) is the record of each session; nothing else is written. Agent
 * labels name the tool that held the lock; they are not authorship or attribution.
 */
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {existsSync, readFileSync, statSync, unlinkSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, errorMessage} from './lib/repo.ts';

interface Session {
  id: string;
  agent: string;
  task: string;
  started: string;
  branch: string;
  commit: string;
  status: string;
  handoffMtime: number;
}

const LOCK = join(ROOT, '.hur-session.lock');
const HANDOFF = join(ROOT, 'HANDOFF.md');
const [command, ...args] = process.argv.slice(2);

function flag(name: string): string | undefined {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : undefined;
}

function need(value: string | undefined, label: string): string {
  if (!value || value.startsWith('--')) throw new Error(`Missing --${label}`);
  return value;
}

function git(...gitArgs: string[]): string {
  try {
    return execFileSync('git', gitArgs, {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim(); // NOSONAR: Git from the PATH, see hasGit in lib/repo.ts
  } catch {
    return 'unavailable (no Git repository or commit)';
  }
}

/** One line, at most 2000 characters. */
const clean = (value: string): string => value.replaceAll(/[\r\n]/g, ' ').slice(0, 2000);
const readLock = (): Session => JSON.parse(readFileSync(LOCK, 'utf8')) as Session;

function start(): void {
  const agent = need(flag('agent'), 'agent'), task = need(flag('task'), 'task');
  if (!/^[\w-]+$/.test(agent)) throw new Error('Use an alphanumeric agent label');
  const started = new Date().toISOString();
  const entry: Session = {
    id: `${started.replaceAll(/[:.]/g, '-')}-${agent}-${randomUUID().slice(0, 8)}`,
    agent, task: clean(task), started,
    branch: git('branch', '--show-current'), commit: git('rev-parse', 'HEAD'), status: git('status', '--short'),
    handoffMtime: statSync(HANDOFF).mtimeMs,
  };
  writeFileSync(LOCK, JSON.stringify(entry, null, 2), {flag: 'wx'});
  console.log('Started', entry.id, '\nRead HANDOFF.md and AGENTS.md; update the handoff before ending.');
}

function end(): void {
  const entry = readLock();
  if (statSync(HANDOFF).mtimeMs <= entry.handoffMtime) throw new Error('Update HANDOFF.md before ending (even if no code changed).');
  unlinkSync(LOCK);
  console.log('Ended', entry.id, '- commit HANDOFF.md with the related changes when the maintainer approves.');
}

function abandon(): void {
  if (flag('confirm') !== 'yes') throw new Error('Check that no one else is editing first; then use abandon --confirm yes.');
  const entry = readLock();
  unlinkSync(LOCK);
  console.log(`Released the lock of ${entry.id} (${clean(entry.agent)}, ${clean(entry.task)}, started ${entry.started}).`,
    '\nReconcile Git and HANDOFF.md before proceeding, and note the interrupted session in its session log.');
}

function status(): void {
  console.log(existsSync(LOCK) ? JSON.stringify(readLock(), null, 2) : 'No active local session.');
  console.log('Git:', git('status', '--short', '--branch'));
}

const COMMANDS: Record<string, () => void> = {start, end, abandon, status};

try {
  const run = COMMANDS[command ?? ''];
  if (!run) throw new Error('Use start, end, status or abandon');
  run();
} catch (error) {
  const exists = (error as NodeJS.ErrnoException).code === 'EEXIST';
  console.error(exists ? 'A session is active on this checkout; run session:status and coordinate.' : errorMessage(error));
  process.exitCode = 1;
}
