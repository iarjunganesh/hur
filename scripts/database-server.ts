import {spawn, spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {validateLocalDatabaseUrl} from '../src/server/local-database-url.ts';
import {departments} from '../src/server/department-client.ts';

if (process.versions.node.includes('-')) throw new Error('Use a stable Node.js release for local database mode.');
if (!process.env.HUR_DATABASE_URL) throw new Error('Set HUR_DATABASE_URL to a local PostgreSQL connection before starting.');
validateLocalDatabaseUrl(process.env.HUR_DATABASE_URL);
const agents = process.argv.includes('--agents');
const env = {...process.env, HUR_DATABASE_MODE: '1', HUR_DEPARTMENT_AGENTS: agents ? '1' : '0'};
const next = join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const build = spawnSync(process.execPath, [next, 'build'], {env, stdio: 'inherit'});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);
const services = agents ? [
  ...departments.map(department => spawn(process.execPath, ['scripts/department-agent.ts', department], {stdio: 'inherit'})),
  spawn(process.execPath, ['scripts/orchestrator-agent.ts'], {stdio: 'inherit'}),
] : [];
const server = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1'], {env, stdio: 'inherit'});
services.push(server);
let stopping = false;
function stop(code: number) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const service of services) service.kill();
}
for (const service of services) {
  service.on('error', () => stop(1));
  service.on('exit', code => stop(service === server ? code ?? 1 : 1));
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
