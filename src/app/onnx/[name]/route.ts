import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const files = ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm'] as const;

export function generateStaticParams() {
  return files.map(name => ({name}));
}

export async function GET(_request: Request, context: {params: Promise<{name: string}>}): Promise<Response> {
  const {name} = await context.params;
  if (!files.some(file => file === name)) return new Response('Not found', {status: 404});
  const bytes = await readFile(join(process.cwd(), 'node_modules', 'onnxruntime-web', 'dist', name));
  return new Response(bytes, {headers: {'Content-Type': name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript; charset=utf-8'}});
}
