import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium, expect} from '@playwright/test';
import {Pool} from 'pg';
import {departmentCard} from '../src/server/department-client.ts';
import {PostgresWorkspace} from '../src/server/postgres.ts';
import {SeedSchema} from '../src/web/lib/schemas.ts';
import {workflowStatus} from '../src/web/lib/domain.ts';

const address = process.env.HUR_TEST_SERVER_URL;
if (!address || !/^http:\/\/127\.0\.0\.1:\d+$/.test(address)) throw new Error('Use a loopback HUR_TEST_SERVER_URL.');
const connection = process.env.HUR_TEST_DATABASE_URL;
if (!connection || connection !== process.env.HUR_DATABASE_URL) throw new Error('Use the dedicated test database for the server.');
const seed = SeedSchema.parse(JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')));

test('local department agents report on W01 and W02, and PostgreSQL rejects duplicate receipts', async () => {
  const inspector = new Pool({connectionString: connection});
  const store = new PostgresWorkspace(connection, seed);
  try {
    const database = await inspector.query<{safe: boolean}>(
      "SELECT current_database() = 'hur_test' AND to_regclass('hur_workspace') IS NULL AS safe");
    assert.equal(database.rows[0]?.safe, true, 'An empty database named hur_test is required.');
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.route(url => url.origin !== address, route => route.abort());
      await page.goto(address + '/#lifecycle/W02');
      await page.getByRole('button', {name: 'Request agent report for Confirm asset return'}).click();
      await expect(page.getByText('Reported by a simulated agent (Operations).')).toBeVisible();
      await expect(page.getByRole('button', {name: 'Review evidence for Confirm asset return'})).toBeVisible();
      await page.reload();
      await expect(page.getByText('Reported by a simulated agent (Operations).')).toBeVisible();
    } finally {
      await browser.close();
    }

    let current = await store.load();
    for (const [workflow, tasks] of [['W01', ['T2', 'T3']], ['W02', ['T1']]] as const) {
      for (const task of tasks) {
        const command = {type: 'agent', workflow, task};
        const competing = await Promise.allSettled([
          store.reportWithAgent(command, current.version), store.reportWithAgent(command, current.version),
        ]);
        const winner = competing.find(result => result.status === 'fulfilled');
        const stale = competing.find(result => result.status === 'rejected');
        assert.ok(winner);
        assert.match(String(stale?.reason), /Workspace changed/);
        const reported = winner.value;
        assert.equal(reported.agentOutcome, 'reported');
        assert.equal(reported.workspace.workflows.find(item => item.id === workflow)?.tasks.find(item => item.id === task)?.status, 'reported');
        current = reported;
      }
    }
    const blocked = current.workspace.workflows.filter(workflow => workflowStatus(workflow) !== 'complete');
    assert.equal(blocked.length, 2);
    for (const workflow of blocked) {
      for (const task of workflow.tasks.filter(item => item.required && item.status !== 'verified')) {
        const reference = current.workspace.notes[workflow.id + '/' + task.id]?.submitted;
        if (!reference) {
          current = await store.execute({type: 'task', workflow: workflow.id, task: task.id, action: 'submit', value: 'DEMO-HUMAN-001'}, current.version);
        }
        current = await store.execute({type: 'task', workflow: workflow.id, task: task.id, action: 'verify', value: ''}, current.version);
      }
    }
    assert.ok(current.workspace.workflows.every(workflow => workflowStatus(workflow) === 'complete'));
    const events = await inspector.query<{department: string; attempt: string}>(`
      SELECT command->>'department' AS department, command->>'attempt' AS attempt
      FROM hur_events WHERE command->>'outcome' = 'reported' ORDER BY version
    `);
    assert.deepEqual(new Set(events.rows.map(row => row.department)), new Set(['IT', 'Payroll', 'Operations']));
    assert.equal(new Set(events.rows.map(row => row.attempt)).size, 4);
    const previousAttempt = events.rows.find(row => row.department === 'IT')!.attempt;
    current = await store.execute({type: 'reset'}, current.version);
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async (input, init) => {
        if (!init?.body) return Response.json(departmentCard('IT', 'http://127.0.0.1:4311'));
        const request = JSON.parse(String(init.body));
        return Response.json({jsonrpc: '2.0', id: request.id, result: {task: {
          id: previousAttempt, contextId: randomUUID(), status: {state: 'TASK_STATE_COMPLETED'},
          artifacts: [{artifactId: randomUUID(), parts: [{mediaType: 'application/json', data: {
            workflow: 'W02', task: 'T1', kind: 'Offboarding', department: 'IT',
            requestId: request.params.message.messageId, attempt: previousAttempt, reference: 'DEMO-IT-007',
          }}]}],
        }}});
      };
      const replay = await store.reportWithAgent({type: 'agent', workflow: 'W02', task: 'T1'}, current.version);
      assert.equal(replay.agentOutcome, 'replay');
      assert.deepEqual(replay.workspace.workflows, current.workspace.workflows);
      assert.deepEqual(replay.workspace.notes, current.workspace.notes);
      assert.equal(replay.workspace.audit.at(-1)?.agentOutcome, 'replay');
    } finally {
      globalThis.fetch = originalFetch;
    }
  } finally {
    await Promise.all([inspector.end(), store.close()]);
  }
});
