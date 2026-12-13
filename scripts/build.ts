import {execFileSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {createRequire} from 'node:module';
import {GENERATED, ROOT} from './lib/repo.ts';
import {documentPolicy, OUTPUT, outputConfig} from './lib/static-export.ts';

const require = createRequire(import.meta.url);
execFileSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  cwd: ROOT,
  env: {...process.env, NEXT_TELEMETRY_DISABLED: '1'},
  stdio: 'inherit',
});

const exported = join(ROOT, 'out');
const onnx = join(exported, 'onnx');
mkdirSync(onnx, {recursive: true});
for (const name of ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']) {
  cpSync(join(ROOT, 'node_modules', 'onnxruntime-web', 'dist', name), join(onnx, name));
}
const documents = new Map<string, string>();
for (const file of readdirSync(exported, {encoding: 'utf8', recursive: true}).sort()) {
  if (!file.endsWith('.html')) continue;
  documents.set(file.split(sep).join('/'), documentPolicy(readFileSync(join(exported, file), 'utf8')));
}
const config = outputConfig(documents);
const target = dirname(OUTPUT);
mkdirSync(target, {recursive: true});
if (resolve(realpathSync(target)) !== resolve(target) || dirname(resolve(OUTPUT)) !== resolve(target)) {
  throw new Error('Static output must stay inside the workspace .vercel directory');
}
const staging = mkdtempSync(join(target, 'hur-build-'));
try {
  cpSync(exported, join(staging, 'static'), {
    recursive: true,
    // Older checkouts may still have the ignored output of the previous TypeScript build.
    filter: path => !GENERATED.test('public/' + relative(exported, path).split(sep).join('/')),
  });
  writeFileSync(join(staging, 'config.json'), JSON.stringify(config, null, 2) + '\n');
  rmSync(OUTPUT, {recursive: true, force: true});
  renameSync(staging, OUTPUT);
} finally {
  rmSync(staging, {recursive: true, force: true});
}
console.log('Packaged ' + documents.size + ' HTML documents with build-time CSP hashes.');
