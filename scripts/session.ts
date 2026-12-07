/**
 * Local session lock and session records for agents and people working on this checkout.
 *
 *   npm run session:status
 *   npm run session:start -- --agent claude --task HUR-001
 *   npm run session:end -- --summary "what changed" --checks "commands and outcomes" --next "next task"
 *   npm run session:abandon -- --confirm yes
 *
 * The lock is local, not distributed: it stops two writers on one checkout, nothing more. `end`
 * refuses to finish until HANDOFF.md has changed since `start` (its modification time; the content
 * is not validated) and writes docs/sessions/<id>.md. Agent labels name the tool that held the
 * lock; they are not authorship or attribution.
 */
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync} from 'node:fs';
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
const SESSIONS = join(ROOT, 'docs', 'sessions');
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

/** One line, at most 2000 characters: arguments end up in a Markdown list item. */
const clean = (value: string): string => value.replaceAll(/[\r\n]/g, ' ').slice(0, 2000);
const readLock = (): Session => JSON.parse(readFileSync(LOCK, 'utf8')) as Session;
const indent = (text: string): string => text.split('\n').map(line => '    ' + line).join('\n');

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
  const summary = need(flag('summary'), 'summary'), checks = need(flag('checks'), 'checks'), next = need(flag('next'), 'next');
  if (statSync(HANDOFF).mtimeMs <= entry.handoffMtime) throw new Error('Update HANDOFF.md before ending (even if no code changed).');
  mkdirSync(SESSIONS, {recursive: true});
  const path = join(SESSIONS, entry.id + '.md');
  const record = [
    `# Session ${entry.id}`, '',
    `- Agent: ${clean(entry.agent)}`,
    `- Task: ${clean(entry.task)}`,
    `- Started: ${entry.started}`,
    `- Ended: ${new Date().toISOString()}`,
    `- Starting branch: ${clean(entry.branch)}`,
    `- Starting commit: ${clean(entry.commit)}`,
    `- Summary: ${clean(summary)}`,
    `- Checks: ${clean(checks)}`,
    `- Next: ${clean(next)}`,
    '- Handoff file updated: yes (modification time checked; content not validated)', '',
    '## Git status at end', '',
    indent(git('status', '--short', '--branch')), '',
  ].join('\n');
  writeFileSync(path, record, {flag: 'wx'});
  unlinkSync(LOCK);
  console.log('Saved', path, '- commit it with the related changes when the maintainer approves.');
}

function abandon(): void {
  if (flag('confirm') !== 'yes') throw new Error('Check that no one else is editing first; then use abandon --confirm yes.');
  const entry = readLock();
  mkdirSync(SESSIONS, {recursive: true});
  const path = join(SESSIONS, entry.id + '-interrupted.md');
  const record = [
    '# Interrupted session', '',
    `- Agent: ${clean(entry.agent)}`,
    `- Task: ${clean(entry.task)}`,
    `- Started: ${entry.started}`,
    '- Reconcile Git and HANDOFF.md before proceeding. No verification claimed.', '',
  ].join('\n');
  writeFileSync(path, record, {flag: 'wx'});
  unlinkSync(LOCK);
  console.log('Recorded interrupted session', path);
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
  console.error(exists ? 'Active lock or existing session record; run session:status and coordinate.' : errorMessage(error));
  process.exitCode = 1;
}
