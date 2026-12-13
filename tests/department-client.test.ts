import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {departmentCard, requestAgentReport} from '../src/server/department-client.ts';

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
