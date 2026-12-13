import {spawn, spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {validateLocalDatabaseUrl} from '../src/server/local-database-url.ts';

if (process.versions.node.includes('-')) throw new Error('Use a stable Node.js release for local database mode.');
if (!process.env.HUR_DATABASE_URL) throw new Error('Set HUR_DATABASE_URL to a local PostgreSQL connection before starting.');
validateLocalDatabaseUrl(process.env.HUR_DATABASE_URL);
const env = {...process.env, HUR_DATABASE_MODE: '1'};
const next = join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const build = spawnSync(process.execPath, [next, 'build'], {env, stdio: 'inherit'});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);
const server = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1'], {env, stdio: 'inherit'});
server.on('error', error => { throw error; });
server.on('exit', code => { process.exitCode = code ?? 1; });
