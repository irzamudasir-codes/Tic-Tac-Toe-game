// Compiles cpp/bindings.cpp (+ tictactoe_core.hpp) to WebAssembly with Emscripten.
//   node scripts/build-wasm.mjs          -> src/wasm/tictactoe.js + tictactoe.wasm  (for the web app)
//   node scripts/build-wasm.mjs --node   -> build/test/tictactoe.mjs + .wasm         (for the tests)
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const forNode = process.argv.includes('--node');
const outFile = forNode ? 'build/test/tictactoe.mjs' : 'src/wasm/tictactoe.js';
mkdirSync(dirname(resolve(root, outFile)), { recursive: true });

const args = [
  'cpp/bindings.cpp',
  '-std=c++17', '-O2', '-lembind',
  '-sMODULARIZE=1', '-sEXPORT_ES6=1', '-sEXPORT_NAME=createTicTacToe',
  `-sENVIRONMENT=${forNode ? 'node' : 'web'}`,
  '-o', outFile,
];

console.log(`em++ ${args.join(' ')}`);
const run = spawnSync('em++', args, {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32', // emcc is emcc.bat on Windows
});

if (run.error || run.status !== 0) {
  console.error(
    '\nCould not run em++. Install Emscripten (see README.md, "Install Emscripten")\n' +
      'and run this command from a terminal where `emcc --version` works.'
  );
  process.exit(run.status || 1);
}
console.log(`\nBuilt ${outFile}`);
