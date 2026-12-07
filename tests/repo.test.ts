import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {indexedFiles, repositoryFiles} from '../scripts/lib/repo.ts';

test('in a Git work tree, the checks read only files that exist, and the index list keeps deleted ones', t => {
  const dir = mkdtempSync(join(tmpdir(), 'hur-repo-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const git = (...args: string[]): string => execFileSync('git', args, {cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  git('init', '-q');
  const files = {'.gitignore': 'ignored.md\n', 'kept.md': 'a\n', 'gone.md': 'b\n', 'untracked.md': 'c\n', 'ignored.md': 'd\n'};
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  git('add', '.gitignore', 'kept.md', 'gone.md');
  unlinkSync(join(dir, 'gone.md')); // tracked, then deleted without staging the deletion
  assert.deepEqual(repositoryFiles(dir), ['.gitignore', 'kept.md', 'untracked.md']);
  assert.deepEqual(indexedFiles(dir), ['.gitignore', 'gone.md', 'kept.md', 'untracked.md']);
});
