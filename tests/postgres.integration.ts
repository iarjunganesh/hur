import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Pool} from 'pg';
import {SeedSchema} from '../src/web/lib/schemas.ts';
import {PostgresWorkspace} from '../src/server/postgres.ts';

const connectionString = process.env.HUR_TEST_DATABASE_URL;
if (!connectionString) throw new Error('HUR_TEST_DATABASE_URL must point to a dedicated empty test database.');
const seed = SeedSchema.parse(JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')));

test('PostgreSQL transactions, evidence guards, event history and pgvector', async () => {
  const store = new PostgresWorkspace(connectionString, seed);
  const inspector = new Pool({connectionString});
  try {
    const database = await inspector.query<{name: string}>('SELECT current_database() AS name');
    if (database.rows[0]?.name !== 'hur_test') throw new Error('Integration tests require a dedicated database named hur_test.');
    const existing = await inspector.query<{present: boolean}>(
      "SELECT to_regclass('hur_workspace') IS NOT NULL OR to_regclass('hur_events') IS NOT NULL OR to_regclass('hur_policy_vectors') IS NOT NULL AS present");
    if (existing.rows[0]?.present !== false) throw new Error('Integration tests require an empty HuR test database.');
    await store.migrate();
    await store.migrate();
    const initial = await store.load();
    assert.equal(initial.version, 0);

    await assert.rejects(store.execute({type: 'task', workflow: 'W02', task: 'T1', action: 'verify', value: 'bad'}, 0));
    assert.equal((await store.load()).version, 0);
    const command = {type: 'task', workflow: 'W02', task: 'T1', action: 'submit', value: 'DEMO-IT-007'};
    const competing = await Promise.allSettled([store.execute(command, 0), store.execute(command, 0)]);
    assert.equal(competing.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(competing.filter(result => result.status === 'rejected').length, 1);

    const verified = await store.execute({type: 'task', workflow: 'W02', task: 'T1', action: 'verify', value: ''}, 1);
    assert.equal(verified.workspace.workflows.find(item => item.id === 'W02')?.tasks.find(item => item.id === 'T1')?.evidence, 'DEMO-IT-007');
    const reopened = new PostgresWorkspace(connectionString, seed);
    try {
      assert.deepEqual(await reopened.load(), {version: verified.version, workspace: verified.workspace});
    } finally {
      await reopened.close();
    }
    await store.execute({type: 'reset'}, 2);
    const events = await inspector.query<{version: number}>('SELECT version FROM hur_events ORDER BY version');
    assert.deepEqual(events.rows.map(row => row.version), [1, 2, 3]);
    await assert.rejects(inspector.query('UPDATE hur_events SET version = 9 WHERE version = 1'), /append-only/);

    await assert.rejects(store.searchPolicies(Array(384).fill(1)), /missing or out of date/);
    await assert.rejects(store.putPolicyVectors([]), /every seed policy/);
    const vectors = seed.policies.map((policy, index) => ({
      id: policy.id, vector: Array.from({length: 384}, (_, i) => i === index ? 1 : 0),
    }));
    await store.putPolicyVectors(vectors);
    assert.equal((await store.searchPolicies(vectors[0]!.vector))[0]?.id, seed.policies[0]?.id);
    await assert.rejects(store.searchPolicies(Array(384).fill(0)), /nonzero/);
    const changedSeed = structuredClone(seed);
    changedSeed.policies[0]!.text += ' Changed.';
    const stale = new PostgresWorkspace(connectionString, changedSeed);
    try {
      await assert.rejects(stale.searchPolicies(vectors[0]!.vector), /out of date/);
    } finally {
      await stale.close();
    }
    const reducedSeed = structuredClone(seed);
    reducedSeed.policies.pop();
    const reduced = new PostgresWorkspace(connectionString, reducedSeed);
    try {
      assert.equal((await reduced.searchPolicies(vectors[0]!.vector))[0]?.id, seed.policies[0]?.id);
    } finally {
      await reduced.close();
    }
    await inspector.query("UPDATE hur_workspace SET state = '{}'::jsonb WHERE id = true");
    await assert.rejects(store.load(), /invalid or does not match/);
    await assert.rejects(store.execute({type: 'reset'}, 3), /invalid or does not match/);
    assert.equal((await inspector.query('SELECT version FROM hur_events')).rowCount, 3);
  } finally {
    await inspector.end();
    await store.close();
  }
});
