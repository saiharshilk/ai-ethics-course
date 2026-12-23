// Copies the Spline runtime's files into public/rt so scenes are played from this site only.
// (Its code, wasm helpers and the Draco decoder otherwise load from other companies' servers.)
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const from = join(root, 'node_modules/@splinetool/runtime/build');
const to = join(root, 'public/rt');
if (!existsSync(from)) throw new Error('Run npm install first: @splinetool/runtime is missing.');
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
const skip = /\.(br|gz)$|^runtime\.standalone|^runtime\.cjs$/i;
cpSync(from, to, { recursive: true, filter: (src) => !skip.test(src.split(/[\/]/).pop()) });
for (const f of ['draco_wasm_wrapper.js', 'draco_decoder.wasm']) cpSync(join(root, 'node_modules/three/examples/jsm/libs/draco', f), join(to, f));
console.log('Spline runtime copied to public/rt');
