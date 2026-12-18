import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {agentPorts, departmentCard, requestAgentReport} from '../src/server/department-client.ts';
import {orchestratorCard, requestCaseOrchestration} from '../src/server/orchestrator-client.ts';

const assignment = {workflow: 'W02', task: 'T1', kind: 'Offboarding'} as const;
const requestId = randomUUID();
const attempt = randomUUID();
const receipt = {...assignment, department: 'IT', requestId, attempt, reference: 'DEMO-IT-007'};
const status = (state: string) => ({state: 'TASK_STATE_' + state});
const artifact = (data: unknown) => ({artifactId: randomUUID(), parts: [{mediaType: 'application/json', data}]});

test('the A2A client handles task states and rejects invalid or replayed receipts', async () => {
  let answer = {id: attempt, status: status('COMPLETED'), artifacts: [artifact(receipt)]};
  let cardMatches = true;
  let timeout = false;
  let calls = 0;
  const server = createServer((request, response) => {
    if (timeout) return;
    if (request.method === 'GET') {
      const base = 'http://' + request.headers.host;
      return response.end(JSON.stringify(departmentCard(cardMatches ? 'IT' : 'Payroll', base)));
    }
    calls++;
    request.resume();
    response.end(JSON.stringify({jsonrpc: '2.0', id: 1, result: {task: {contextId: randomUUID(), ...answer}}}));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as AddressInfo).port;
  const ask = (id = requestId, wait?: number) => requestAgentReport('IT', assignment, id, port, wait);
  try {
    assert.deepEqual(await ask(), {outcome: 'reported', receipt});
    assert.equal((await ask(randomUUID())).outcome, 'invalid', 'a response for another request cannot report');
    for (const data of [{...receipt, task: 'T2'}, {...receipt, attempt: randomUUID()},
      {...receipt, department: 'Payroll'}, {...receipt, reference: null}]) {
      answer = {...answer, artifacts: [artifact(data)]};
      assert.equal((await ask()).outcome, 'invalid');
    }
    answer.artifacts = [];
    assert.equal((await ask()).outcome, 'invalid');
    for (const [state, outcome] of Object.entries({
      SUBMITTED: 'working', WORKING: 'working', INPUT_REQUIRED: 'input', AUTH_REQUIRED: 'auth',
      FAILED: 'failed', REJECTED: 'rejected', CANCELED: 'canceled', VERIFIED: 'invalid',
    })) {
      answer.status = status(state);
      assert.equal((await ask()).outcome, outcome);
    }
    cardMatches = false;
    const before = calls;
    assert.equal((await ask()).outcome, 'invalid');
    assert.equal(calls, before, 'a mismatched card prevents dispatch');
    timeout = true;
    assert.equal((await ask(requestId, 100)).outcome, 'timeout');
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test('all five department ports are unique and Security/Finance cards validate cleanly', () => {
  assert.deepEqual(Object.keys(agentPorts), ['IT', 'Payroll', 'Operations', 'Security', 'Finance']);
  assert.equal(new Set(Object.values(agentPorts)).size, 5);
  assert.equal(departmentCard('Security', 'http://127.0.0.1:4314').skills[0]?.id, 'Security');
  assert.equal(departmentCard('Finance', 'http://127.0.0.1:4315').skills[0]?.id, 'Finance');
});

test('requestCaseOrchestration fans out multi-department receipts and fails closed on invalid or mismatched replies', async () => {
  const orchRequestId = randomUUID();
  const orchAttempt = randomUUID();
  const secAttempt = randomUUID();
  const finAttempt = randomUUID();
  const targets = [
    {task: 'T8', department: 'Security' as const},
    {task: 'T9', department: 'Finance' as const},
  ];
  const baseResults = [
    {
      outcome: 'reported' as const,
      task: 'T8',
      department: 'Security' as const,
      receipt: {workflow: 'W02', task: 'T8', kind: 'Offboarding' as const, department: 'Security' as const, requestId: randomUUID(), attempt: secAttempt, reference: 'DEMO-SECURITY-1'},
    },
    {
      outcome: 'failed' as const,
      task: 'T9',
      department: 'Finance' as const,
      attempt: finAttempt,
    },
  ];
  let artifactPayload: Record<string, unknown> = {
    workflow: 'W02', kind: 'Offboarding', requestId: orchRequestId, attempt: orchAttempt, results: baseResults,
  };
  let cardOk = true;
  let state = 'COMPLETED';
  let timeout = false;

  const server = createServer((request, response) => {
    if (timeout) return;
    if (request.method === 'GET') {
      const base = 'http://' + request.headers.host;
      return response.end(JSON.stringify(cardOk ? orchestratorCard(base) : departmentCard('IT', base)));
    }
    request.resume();
    response.end(JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      result: {
        task: {
          id: orchAttempt,
          contextId: randomUUID(),
          status: {state: 'TASK_STATE_' + state},
          artifacts: state === 'COMPLETED' ? [artifact(artifactPayload)] : [],
        },
      },
    }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as AddressInfo).port;
  const dispatch = (id = orchRequestId, wait?: number) => requestCaseOrchestration({
    workflow: 'W02', kind: 'Offboarding', targets,
  }, id, port, wait);

  try {
    const ok = await dispatch();
    assert.equal(ok.outcome, 'completed');
    if (ok.outcome === 'completed') {
      assert.equal(ok.artifact.results.length, 2);
      assert.equal(ok.artifact.results[0]?.outcome, 'reported');
      assert.equal(ok.artifact.results[1]?.outcome, 'failed');
    }

    assert.equal((await dispatch(randomUUID())).outcome, 'invalid');

    artifactPayload = {...artifactPayload, results: [baseResults[0]!]};
    assert.equal((await dispatch()).outcome, 'invalid');

    artifactPayload = {
      workflow: 'W02', kind: 'Offboarding', requestId: orchRequestId, attempt: orchAttempt,
      results: [{...baseResults[0]!, receipt: {...baseResults[0]!.receipt, department: 'Finance'}}, baseResults[1]!],
    };
    assert.equal((await dispatch()).outcome, 'invalid');

    state = 'REJECTED';
    assert.equal((await dispatch()).outcome, 'rejected');

    cardOk = false;
    assert.equal((await dispatch()).outcome, 'invalid');

    cardOk = true;
    timeout = true;
    assert.equal((await dispatch(orchRequestId, 100)).outcome, 'timeout');
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
