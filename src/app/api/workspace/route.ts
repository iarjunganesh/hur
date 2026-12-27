import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {z} from 'zod';
import {BriefingProviderSchema} from '../../../web/lib/briefing.ts';
import {AgentCommandSchema, OrchestrateCommandSchema, SeedSchema} from '../../../web/lib/schemas.ts';
import {PostgresWorkspace, WorkspaceCommandError, WorkspaceConflictError} from '../../../server/postgres.ts';
import {validateLocalDatabaseUrl} from '../../../server/local-database-url.ts';

let repository: Promise<PostgresWorkspace> | undefined;
const vector = z.array(z.number().finite()).length(384);
const requestSchema = z.discriminatedUnion('type', [
  z.strictObject({type: z.literal('load')}),
  z.strictObject({type: z.literal('command'), command: z.unknown(), version: z.number().int().nonnegative()}),
  z.strictObject({type: z.literal('briefing'), workflow: z.string().max(32), version: z.number().int().nonnegative()}),
  z.strictObject({type: z.literal('vectors'), vectors: z.array(z.strictObject({id: z.string(), vector}))}),
  z.strictObject({type: z.literal('search'), vector}),
]);

async function readBody(request: Request): Promise<string> {
  if (!request.body) throw new Error('Missing request body.');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > 1024 * 1024) throw new Error('Request too large.');
    text += decoder.decode(value, {stream: true});
  }
}

async function getRepository(): Promise<PostgresWorkspace> {
  if (!repository) {
    repository = (async () => {
      const connection = process.env.HUR_DATABASE_URL;
      if (!connection) throw new Error('HUR_DATABASE_URL is required.');
      validateLocalDatabaseUrl(connection);
      const seed = SeedSchema.parse(JSON.parse(await readFile(join(process.cwd(), 'public', 'data', 'seed.json'), 'utf8')));
      const store = new PostgresWorkspace(connection, seed);
      try {
        await store.migrate();
      } catch (error) {
        await store.close();
        throw error;
      }
      return store;
    })().catch((error: unknown) => {
      repository = undefined;
      throw error;
    });
  }
  return repository;
}

export async function POST(request: Request): Promise<Response> {
  if (process.env.HUR_DATABASE_MODE !== '1') return new Response('Not found', {status: 404});
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  if (!host || !/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host)
      || !origin || !URL.canParse(origin)
      || !request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return new Response('Forbidden', {status: 403});
  }
  const parsedOrigin = new URL(origin);
  if (parsedOrigin.protocol !== 'http:' || parsedOrigin.host !== host || parsedOrigin.origin !== origin) {
    return new Response('Forbidden', {status: 403});
  }
  try {
    const input = requestSchema.parse(JSON.parse(await readBody(request)));
    const briefing = BriefingProviderSchema.safeParse(process.env.HUR_CASE_BRIEFING);
    if (input.type === 'briefing' && !briefing.success) return new Response('Case briefings are disabled.', {status: 403});
    const store = await getRepository();
    if (input.type === 'briefing') return Response.json(await store.briefCase(input.workflow, input.version, briefing.data!));
    if (input.type === 'load') return Response.json(await store.load());
    if (input.type === 'command') {
      const orchestrate = OrchestrateCommandSchema.safeParse(input.command);
      if (orchestrate.success) {
        if (process.env.HUR_DEPARTMENT_AGENTS !== '1') return new Response('Simulated agents are disabled.', {status: 403});
        return Response.json(await store.orchestrateCase(orchestrate.data, input.version));
      }
      const agent = AgentCommandSchema.safeParse(input.command);
      if (!agent.success) return Response.json(await store.execute(input.command, input.version));
      if (process.env.HUR_DEPARTMENT_AGENTS !== '1') return new Response('Simulated agents are disabled.', {status: 403});
      return Response.json(await store.reportWithAgent(agent.data, input.version));
    }
    if (input.type === 'vectors') {
      await store.putPolicyVectors(input.vectors);
      return Response.json({saved: true});
    }
    return Response.json(await store.searchPolicies(input.vector));
  } catch (error) {
    if (error instanceof WorkspaceConflictError) return new Response(error.message, {status: 409});
    if (error instanceof WorkspaceCommandError) return new Response(error.message, {status: 400});
    if (error instanceof z.ZodError || error instanceof SyntaxError) return new Response('Invalid request.', {status: 400});
    console.error('Local workspace request failed; check the local database and configuration.');
    return new Response('Local workspace request failed. Check the local server.', {status: 500});
  }
}
