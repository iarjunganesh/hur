import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import type {IncomingHttpHeaders, Server} from 'node:http';
import type {AddressInfo} from 'node:net';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serveBriefingAgent} from '../scripts/lib/briefing-server.ts';
import {briefingCard, requestBriefing} from '../src/server/briefing-client.ts';
import {briefingProvider, withoutNvidiaKey} from '../src/server/briefing-config.ts';
import {draftBriefing, groupTasks, modelEndpoints} from '../src/server/briefing-model.ts';
import {PostgresWorkspace, WorkspaceConflictError} from '../src/server/postgres.ts';
import {POST} from '../src/app/api/workspace/route.ts';
import {SeedSchema} from '../src/web/lib/schemas.ts';
import type {BriefingFacts} from '../src/web/lib/schemas.ts';
import {newWorkspace} from '../src/web/lib/workspace.ts';

const fakeKey = 'test-key-that-must-not-leak';
const task = {owner: 'IT', required: true, waitingOn: [], returnReason: null, disputed: false};
const facts: BriefingFacts = {case: 'W02', kind: 'Offboarding', tasks: [
  {...task, id: 'T1', label: 'Disable accounts', status: 'reported'},
  {...task, id: 'T2', label: 'Collect laptop', owner: 'Operations', status: 'pending', waitingOn: ['T1']},
]};
const draft = {sentences: [{text: 'T1 is reported and awaits HR review.', tasks: ['T1']}]};
const completion = (content: unknown, finish = 'stop') => JSON.stringify({choices: [{
  finish_reason: finish, message: {role: 'assistant', content: typeof content === 'string' ? content : JSON.stringify(content)},
}]});

async function listen(server: Server): Promise<number> {
  if (!server.listening) await once(server, 'listening');
  return (server.address() as AddressInfo).port;
}
async function close(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise<void>(resolve => server.close(() => resolve()));
}

test('the briefing agent drafts over A2A and fails closed on every bad model reply', async () => {
  let status = 200;
  let answer = completion(draft);
  let hang = false;
  let headers: IncomingHttpHeaders = {};
  let sent = '';
  const model = createServer(async (request, response) => {
    headers = request.headers;
    sent = '';
    for await (const chunk of request) sent += chunk;
    if (hang) return;
    if (status === 302) response.setHeader('Location', 'http://127.0.0.1:1/');
    response.writeHead(status, {'Content-Type': 'application/json'}).end(answer);
  });
  model.listen(0, '127.0.0.1');
  const url = `http://127.0.0.1:${await listen(model)}/v1/chat/completions`;
  const hosted = serveBriefingAgent('nvidia', {url, model: 'fake', apiKey: fakeKey}, 0, 400);
  const local = serveBriefingAgent('local', {url, model: 'fake'}, 0, 400);
  try {
    const port = await listen(hosted);
    const ask = async () => (await requestBriefing(facts, 'nvidia', randomUUID(), port)).outcome;

    const reply = await requestBriefing(facts, 'nvidia', randomUUID(), port);
    assert.deepEqual(reply, {outcome: 'drafted', provider: 'nvidia', draft});
    assert.equal(headers.authorization, `Bearer ${fakeKey}`);
    const body = JSON.parse(sent);
    assert.deepEqual(groupTasks(facts), {verified: [], awaitingReview: ['T1'], returnedToOwner: [], waitingOnOtherTasks: ['T2'],
      noEvidenceYet: [], optional: []});
    assert.deepEqual(JSON.parse(body.messages[1].content), {...facts, groups: groupTasks(facts)}, 'the model receives only the facts and task groups');
    assert.ok(!sent.includes(fakeKey) && !JSON.stringify(reply).includes(fakeKey));

    for (const bad of [
      'not json', '{}', completion('not json'), completion({sentences: [{text: 'Unknown task.', tasks: ['T9']}]}),
      completion({...draft, decision: 'close'}), completion(draft, 'length'), 'x'.repeat(70_000),
    ]) {
      answer = bad;
      assert.equal(await ask(), 'invalid', bad.slice(0, 60));
    }
    answer = JSON.stringify({error: `upstream detail ${fakeKey}`});
    for (const [code, outcome] of [[401, 'auth'], [403, 'auth'], [429, 'busy'], [503, 'busy'], [500, 'failed'], [302, 'failed']] as const) {
      status = code;
      const failed = await requestBriefing(facts, 'nvidia', randomUUID(), port);
      assert.deepEqual(failed, {outcome, provider: 'nvidia'}, String(code));
    }
    status = 200;
    answer = completion(draft);
    hang = true;
    assert.equal(await ask(), 'timeout');
    hang = false;

    const localPort = await listen(local);
    assert.equal((await requestBriefing(facts, 'local', randomUUID(), localPort)).outcome, 'drafted');
    assert.equal(headers.authorization, undefined, 'a local model never receives a key');
    assert.equal((await requestBriefing(facts, 'nvidia', randomUUID(), localPort)).outcome, 'invalid', 'the provider must match');
  } finally {
    await Promise.all([close(model), close(hosted), close(local)]);
  }
  assert.equal((await draftBriefing(facts, {url, model: 'fake'})).outcome, 'failed', 'an unreachable model fails');
});

test('the briefing client rejects replies for another case, request or task', async () => {
  const requestId = randomUUID();
  const attempt = randomUUID();
  const good = {workflow: 'W02', requestId, attempt, provider: 'local', draft};
  let artifact: unknown = good;
  const agent = createServer((request, response) => {
    if (request.method === 'GET') return response.end(JSON.stringify(briefingCard('http://' + request.headers.host)));
    request.resume();
    response.end(JSON.stringify({jsonrpc: '2.0', id: 1, result: {task: {
      id: attempt, contextId: randomUUID(), status: {state: 'TASK_STATE_COMPLETED'},
      artifacts: [{artifactId: randomUUID(), parts: [{mediaType: 'application/json', data: artifact}]}],
    }}}));
  });
  agent.listen(0, '127.0.0.1');
  const port = await listen(agent);
  const ask = async () => (await requestBriefing(facts, 'local', requestId, port)).outcome;
  try {
    assert.equal(await ask(), 'drafted');
    for (const change of [{workflow: 'W01'}, {requestId: randomUUID()}, {attempt: randomUUID()}, {provider: 'nvidia'},
      {draft: {sentences: [{text: 'Unknown.', tasks: ['T9']}]}}, {verified: true}]) {
      artifact = {...good, ...change};
      assert.equal(await ask(), 'invalid', JSON.stringify(change));
    }
  } finally {
    await close(agent);
  }
  assert.equal(await ask(), 'unavailable');
});

test('a draft is discarded when another tab changes the workspace while the model writes', async () => {
  const seed = SeedSchema.parse(JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')));
  let version = 3;
  let onDraft = () => {};
  let calls = 0;
  const model = createServer((request, response) => {
    request.resume();
    calls += 1;
    onDraft();
    response.writeHead(200, {'Content-Type': 'application/json'}).end(completion(draft));
  });
  model.listen(0, '127.0.0.1');
  const url = `http://127.0.0.1:${await listen(model)}/v1/chat/completions`;
  const agent = serveBriefingAgent('local', {url, model: 'fake'}, 0, 2000);
  // The pool connects on first use, and load() is the only query a briefing makes.
  const store = new PostgresWorkspace('postgresql://127.0.0.1/unused', seed);
  store.load = async () => ({version, workspace: newWorkspace(seed)});
  try {
    const port = await listen(agent);
    assert.equal((await store.briefCase('W02', 3, 'local', port)).outcome, 'drafted');
    onDraft = () => { version = 4; };
    await assert.rejects(store.briefCase('W02', 3, 'local', port), WorkspaceConflictError);
    assert.equal(calls, 2, 'the change arrived while the model was writing');
    await assert.rejects(store.briefCase('W02', 3, 'local', port), WorkspaceConflictError);
    assert.equal(calls, 2, 'an already stale request never reaches the model');
  } finally {
    await Promise.all([close(agent), close(model), store.close()]);
  }
});

test('briefings need an explicit provider, and only the hosted one needs a key', () => {
  assert.equal(briefingProvider(['--agents'], {NVIDIA_API_KEY: fakeKey}), undefined, 'a key alone enables nothing');
  assert.equal(briefingProvider(['--agents', '--briefing=local'], {}), 'local');
  assert.equal(briefingProvider(['--agents', '--briefing=nvidia'], {NVIDIA_API_KEY: fakeKey}), 'nvidia');
  assert.throws(() => briefingProvider(['--briefing=local'], {}), /need --agents/);
  for (const flags of [['--briefing'], ['--briefing=other'], ['--briefing=local', '--briefing=nvidia']]) {
    assert.throws(() => briefingProvider(['--agents', ...flags], {}), /--briefing=local or --briefing=nvidia/);
  }
  assert.throws(() => briefingProvider(['--agents', '--briefing=nvidia'], {NVIDIA_API_KEY: ' '}), /Set NVIDIA_API_KEY/);
  assert.deepEqual(withoutNvidiaKey({Nvidia_Api_Key: fakeKey, NVIDIA_API_KEY: fakeKey, PATH: 'x'}), {PATH: 'x'});
  assert.equal(new URL(modelEndpoints.local.url).hostname, '127.0.0.1');
  assert.equal(new URL(modelEndpoints.nvidia.url).origin, 'https://integrate.api.nvidia.com');

  const env = {...withoutNvidiaKey(process.env), HUR_DATABASE_URL: 'postgresql://hur@127.0.0.1/hur'};
  const result = spawnSync(process.execPath, ['scripts/database-server.ts', '--agents', '--briefing=nvidia'], {env, encoding: 'utf8'});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Set NVIDIA_API_KEY before/);
});

test('the API refuses briefings unless a provider is configured', async () => {
  const previous = {mode: process.env.HUR_DATABASE_MODE, briefing: process.env.HUR_CASE_BRIEFING};
  try {
    process.env.HUR_DATABASE_MODE = '1';
    delete process.env.HUR_CASE_BRIEFING;
    const response = await POST(new Request('http://localhost/api/workspace', {
      method: 'POST',
      headers: {host: 'localhost', origin: 'http://localhost', 'content-type': 'application/json'},
      body: JSON.stringify({type: 'briefing', workflow: 'W02', version: 0}),
    }));
    assert.equal(response.status, 403);
    assert.equal(await response.text(), 'Case briefings are disabled.');
  } finally {
    if (previous.mode === undefined) delete process.env.HUR_DATABASE_MODE;
    else process.env.HUR_DATABASE_MODE = previous.mode;
    if (previous.briefing !== undefined) process.env.HUR_CASE_BRIEFING = previous.briefing;
  }
});
