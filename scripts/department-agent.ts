import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import type {IncomingMessage} from 'node:http';
import {AGENT_CARD_PATH, A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, TaskState} from '@a2a-js/sdk';
import {AgentEvent, DefaultRequestHandler, InMemoryTaskStore, JsonRpcTransportHandler, ServerCallContext} from '@a2a-js/sdk/server';
import {z} from 'zod';
import {agentPorts, AssignmentSchema, dataPart, departmentCard, rpcPath} from '../src/server/department-client.ts';
import {DepartmentSchema} from '../src/web/lib/department-agents.ts';

const department = DepartmentSchema.parse(process.argv[2]);
const port = agentPorts[department];
const host = `127.0.0.1:${port}`;
const card = departmentCard(department, `http://${host}`);
const ownedTask: Record<'Onboarding' | 'Offboarding' | 'Role change' | 'HR operational case', Record<string, readonly string[]>> = {
  Onboarding: {IT: ['T2'], Payroll: ['T3'], Operations: ['T4', 'T7'], Security: ['T9'], Finance: []},
  Offboarding: {IT: ['T1'], Payroll: ['T3'], Operations: ['T2', 'T7'], Security: ['T8'], Finance: ['T9']},
  'Role change': {IT: ['T2'], Payroll: ['T3'], Operations: ['T5'], Security: ['T6'], Finance: ['T7']},
  'HR operational case': {IT: ['T2'], Payroll: ['T3'], Operations: [], Security: [], Finance: []},
};
const rpcSchema = z.object({jsonrpc: z.literal('2.0'), id: z.union([z.string(), z.number()]), method: z.literal('SendMessage'),
  params: z.strictObject({configuration: z.strictObject({}).optional(), message: z.strictObject({
    messageId: z.uuid(), role: z.literal('ROLE_USER'),
    parts: z.tuple([z.strictObject({data: AssignmentSchema, mediaType: z.literal('application/json')})]),
  })}),
});

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 4096) throw new Error('Request too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const server = createServer({requestTimeout: 5000}, async (req, res) => {
  if (req.headers.host !== host || req.headers.origin !== undefined) {
    res.writeHead(403).end();
    return;
  }
  if (req.method === 'GET' && req.url === '/' + AGENT_CARD_PATH) {
    res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify(card));
    return;
  }
  if (req.method !== 'POST' || req.url !== rpcPath) {
    res.writeHead(404).end();
    return;
  }
  if (req.headers[A2A_VERSION_HEADER.toLowerCase()] !== A2A_PROTOCOL_VERSION
      || req.headers['content-type']?.split(';')[0] !== 'application/json') {
    res.writeHead(400).end();
    return;
  }
  try {
    const rpc = rpcSchema.parse(await readJson(req));
    const {message} = rpc.params;
    const assignment = message.parts[0].data;
    // Each request is one synchronous task. HuR owns durable receipts and review state.
    const handler = new DefaultRequestHandler(card, new InMemoryTaskStore(), {
      async execute({taskId, contextId}, bus) {
        const accepted = (ownedTask[assignment.kind][department] ?? []).includes(assignment.task);
        const state = accepted ? TaskState.TASK_STATE_COMPLETED : TaskState.TASK_STATE_REJECTED;
        const artifacts = accepted ? [{
          artifactId: randomUUID(), name: 'Synthetic evidence receipt', description: '',
          parts: [dataPart({...assignment, department, requestId: message.messageId, attempt: taskId,
            reference: `DEMO-${department.toUpperCase()}-${taskId.toUpperCase()}`})],
          metadata: undefined, extensions: [],
        }] : [];
        bus.publish(AgentEvent.task({id: taskId, contextId, status: {state, message: undefined, timestamp: new Date().toISOString()},
          artifacts, history: [], metadata: undefined}));
      },
      async cancelTask() {},
    });
    const result = await new JsonRpcTransportHandler(handler).handle(rpc, new ServerCallContext({requestedVersion: A2A_PROTOCOL_VERSION}));
    res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify(result));
  } catch {
    res.writeHead(400).end();
  }
});

server.listen(port, '127.0.0.1', () => console.log(`${department} agent listening at http://${host}`));
