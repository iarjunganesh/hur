/** The loopback A2A 1.0 JSON-RPC server that every HuR agent process shares. */
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import type {IncomingMessage, Server} from 'node:http';
import type {AddressInfo} from 'node:net';
import {AGENT_CARD_PATH, A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, TaskState} from '@a2a-js/sdk';
import type {AgentCard} from '@a2a-js/sdk';
import {AgentEvent, DefaultRequestHandler, InMemoryTaskStore, JsonRpcTransportHandler, ServerCallContext} from '@a2a-js/sdk/server';
import {z} from 'zod';
import {dataPart, rpcPath} from '../../src/server/department-client.ts';

export interface AgentResult {state: TaskState; artifact?: {name: string; value: unknown}}

async function readJson(request: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > maxBytes) throw new Error('Request too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function serveAgent<T>(opts: {
  label: string;
  port: number;
  card: (base: string) => AgentCard;
  payload: z.ZodType<T>;
  maxBytes: number;
  requestTimeout: number;
  execute: (payload: T, ids: {requestId: string; attempt: string}) => Promise<AgentResult>;
}): Server {
  const rpcSchema = z.object({
    jsonrpc: z.literal('2.0'),
    id: z.union([z.string(), z.number()]),
    method: z.literal('SendMessage'),
    params: z.strictObject({
      configuration: z.strictObject({}).optional(),
      message: z.strictObject({
        messageId: z.uuid(),
        role: z.literal('ROLE_USER'),
        parts: z.tuple([z.strictObject({data: opts.payload, mediaType: z.literal('application/json')})]),
      }),
    }),
  });
  let host = '';
  const server = createServer({requestTimeout: opts.requestTimeout}, async (req, res) => {
    if (req.headers.host !== host || req.headers.origin !== undefined) {
      res.writeHead(403).end();
      return;
    }
    const card = opts.card(`http://${host}`);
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
      const rpc = rpcSchema.parse(await readJson(req, opts.maxBytes));
      const {message} = rpc.params;
      // Each request is one synchronous task. HuR owns durable receipts and review state.
      const handler = new DefaultRequestHandler(card, new InMemoryTaskStore(), {
        async execute({taskId, contextId}, bus) {
          const {state, artifact} = await opts.execute(message.parts[0].data as T, {requestId: message.messageId, attempt: taskId});
          bus.publish(AgentEvent.task({
            id: taskId,
            contextId,
            status: {state, message: undefined, timestamp: new Date().toISOString()},
            artifacts: artifact ? [{
              artifactId: randomUUID(), name: artifact.name, description: '',
              parts: [dataPart(artifact.value)], metadata: undefined, extensions: [],
            }] : [],
            history: [],
            metadata: undefined,
          }));
          // The SDK holds an auth-required task open for more events; this agent has none to send.
          bus.finished();
        },
        async cancelTask() {},
      });
      const result = await new JsonRpcTransportHandler(handler).handle(rpc, new ServerCallContext({requestedVersion: A2A_PROTOCOL_VERSION}));
      res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify(result));
    } catch {
      res.writeHead(400).end();
    }
  });
  server.listen(opts.port, '127.0.0.1', () => {
    host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
    console.log(`${opts.label} agent listening at http://${host}`);
  });
  return server;
}
