# Tic Tac Toe (C++ → WebAssembly)

Status: **Step 2 of 3 done** (all screens built and connected to the C++ engine).
Step 3 (device-width checks, screenshot comparison, Vercel) comes next.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm run preview    # serve dist/ locally
```

## Folder layout

```
cpp/
  tictactoe_core.hpp          your Player + Board + the new GameEngine (no cin/cout)
  bindings.cpp                Embind: what JavaScript can call
  tictactoe_cli_original.cpp  your original console game, untouched
scripts/build-wasm.mjs        runs emcc (works on Windows, Mac, Linux)
src/wasm/                     tictactoe.js + tictactoe.wasm  (built output, commit it)
index.html                    Home, names, theme picker and game screen (your design's markup)
src/style.css                 your design's CSS + responsive rules
src/water.js                  your animated WebGL water, unchanged
src/app.js                    screens, routing, input/output (no game rules)
src/main.js                   loads the WebAssembly and starts the app
public/                       beach.jpg, seasons.jpg, fruits.jpg, tropical.jpg
tests/engine.test.mjs         31 engine tests, incl. every possible game
tests/ui.test.mjs             clicks through the real screens
package.json
```

Because `src/wasm/` is committed, Vercel does **not** need Emscripten.
You only need Emscripten when you change the C++.

## Install Emscripten (Windows)

1. Download https://github.com/emscripten-core/emsdk/archive/refs/heads/main.zip
   and unzip it to a short path such as `C:\emsdk` (or `git clone https://github.com/emscripten-core/emsdk.git C:\emsdk`).
2. Open **Command Prompt** (cmd) and run:
   ```
   cd C:\emsdk
   emsdk install latest
   emsdk activate latest
   emsdk_env.bat
   emcc --version
   ```
3. `emsdk_env.bat` only affects the terminal you ran it in. Run it again in any new
   terminal before `npm run build:wasm` (or use the VS Code terminal after running it
   once there). PowerShell: `.\emsdk_env.ps1` (needs the same execution-policy fix you used for npm).

Mac/Linux: same steps with `./emsdk install latest`, `./emsdk activate latest`, `source ./emsdk_env.sh`.

## Commands

```
npm run build:wasm   # rebuild src/wasm/tictactoe.js + .wasm for the web app
npm test             # rebuild a Node test build and run all tests
```

## Engine API (what the page will call)

| Call | Meaning |
|---|---|
| `new GameEngine()` | create the engine once |
| `newMatch(vsComputer, name1, name2)` | start a match, scores to 0. Blank names → Player 1 / Player 2. vs computer: opponent is "Computer" |
| `startRound()` | **Play again**: clears board only. Vs computer X/O are re-randomised, X starts |
| `play(position)` | human move, position 1-9 (your numbering). `false` if taken, round over, or computer's turn |
| `computerMove()` | computer plays a random empty cell, returns its position (0 if not its turn) |
| `isComputerTurn()` | true while the page should wait ~600 ms and block clicks |
| `status()` | `"playing"`, `"won"` or `"tie"` |
| `currentPlayer()` | 1 or 2 (0 when the round is over) |
| `winnerPlayer()` | 1, 2, or 0 |
| `name(1\|2)`, `wins(1\|2)`, `mark(1\|2)`, `ties()` | cards and scores |
| `boardString()` | 9 chars row by row: `X`, `O`, `-` |
| `positionForCell(i)`, `cellForPosition(p)` | map drawn cell 0-8 ↔ your position 1-9 |
| `resetAll()` | Home: forget everything |

Position numbers (your design): 1 top-left, 2 middle-left, 3 bottom-left, 4 bottom-middle,
5 bottom-right, 6 middle-right, 7 top-right, 8 top-middle, 9 centre.
