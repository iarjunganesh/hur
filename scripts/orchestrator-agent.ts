import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import type {IncomingMessage} from 'node:http';
import {AGENT_CARD_PATH, A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, TaskState} from '@a2a-js/sdk';
import {AgentEvent, DefaultRequestHandler, InMemoryTaskStore, JsonRpcTransportHandler, ServerCallContext} from '@a2a-js/sdk/server';
import {z} from 'zod';
import {dataPart, requestAgentReport, rpcPath} from '../src/server/department-client.ts';
import {
  OrchestrationAssignmentSchema,
  orchestratorCard,
  orchestratorPort,
} from '../src/server/orchestrator-client.ts';
import type {OrchestrationItemResult} from '../src/server/orchestrator-client.ts';

const host = `127.0.0.1:${orchestratorPort}`;
const card = orchestratorCard(`http://${host}`);

const rpcSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.literal('SendMessage'),
  params: z.strictObject({
    configuration: z.strictObject({}).optional(),
    message: z.strictObject({
      messageId: z.uuid(),
      role: z.literal('ROLE_USER'),
      parts: z.tuple([z.strictObject({data: OrchestrationAssignmentSchema, mediaType: z.literal('application/json')})]),
    }),
  }),
});

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 16_384) throw new Error('Request too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const server = createServer({requestTimeout: 8000}, async (req, res) => {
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
    const handler = new DefaultRequestHandler(card, new InMemoryTaskStore(), {
      async execute({taskId, contextId}, bus) {
        const results: OrchestrationItemResult[] = await Promise.all(assignment.targets.map(async target => {
          const reply = await requestAgentReport(
            target.department,
            {workflow: assignment.workflow, task: target.task, kind: assignment.kind},
            randomUUID(),
          );
          if (reply.outcome === 'reported') {
            return {
              outcome: 'reported',
              task: target.task,
              department: target.department,
              receipt: reply.receipt,
            };
          }
          return {
            outcome: reply.outcome,
            task: target.task,
            department: target.department,
            ...(reply.attempt ? {attempt: reply.attempt} : {}),
          };
        }));
        bus.publish(AgentEvent.task({
          id: taskId,
          contextId,
          status: {state: TaskState.TASK_STATE_COMPLETED, message: undefined, timestamp: new Date().toISOString()},
          artifacts: [{
            artifactId: randomUUID(),
            name: 'Synthetic case orchestration report',
            description: '',
            parts: [dataPart({
              workflow: assignment.workflow,
              kind: assignment.kind,
              requestId: message.messageId,
              attempt: taskId,
              results,
            })],
            metadata: undefined,
            extensions: [],
          }],
          history: [],
          metadata: undefined,
        }));
      },
      async cancelTask() {},
    });
    const result = await new JsonRpcTransportHandler(handler).handle(rpc, new ServerCallContext({requestedVersion: A2A_PROTOCOL_VERSION}));
    res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify(result));
  } catch {
    res.writeHead(400).end();
  }
});

server.listen(orchestratorPort, '127.0.0.1', () => console.log(`Orchestrator agent listening at http://${host}`));
