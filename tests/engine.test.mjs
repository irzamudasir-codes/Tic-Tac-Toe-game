// Tests for the C++ game engine, running the real compiled WebAssembly.
//   npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import createTicTacToe from '../build/test/tictactoe.mjs';

const M = await createTicTacToe();

// ---- helpers --------------------------------------------------------------
// Board cells are numbered 0-8 row by row. Positions 1-9 are YOUR numbering.
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const pos = (cell) => M.positionForCell(cell);
const other = (m) => (m === 'X' ? 'O' : 'X');

function friends(a = 'Ann', b = 'Ben') {
  const g = new M.GameEngine();
  g.seed(1);
  g.newMatch(false, a, b);
  return g;
}
function vsComputer(name = 'Irza', seed = 1) {
  const g = new M.GameEngine();
  g.seed(seed);
  g.newMatch(true, name, '');
  return g;
}
// plays a list of board CELLS (0-8) alternately; every move must be accepted
function playCells(g, cells) {
  for (const c of cells) assert.equal(g.play(pos(c)), true, `move on cell ${c} should be accepted`);
}

// ---- position numbering -----------------------------------------------------
test('position numbers match the C++ design (1-8 around the board, 9 centre)', () => {
  // position -> cell index (row*3+col)
  const expected = { 1: 0, 2: 3, 3: 6, 4: 7, 5: 8, 6: 5, 7: 2, 8: 1, 9: 4 };
  for (const [p, cell] of Object.entries(expected)) {
    assert.equal(M.cellForPosition(Number(p)), cell, `position ${p}`);
    assert.equal(M.positionForCell(cell), Number(p), `cell ${cell}`);
  }
  assert.equal(M.cellForPosition(0), -1);
  assert.equal(M.cellForPosition(10), -1);
});

// ---- setup and names ----------------------------------------------------------
test('blank names become Player 1 / Player 2; computer mode names the opponent Computer', () => {
  let g = friends('', '   ');
  assert.equal(g.name(1), 'Player 1');
  assert.equal(g.name(2), 'Player 2');
  g = friends('  Sara  ', 'Ali');
  assert.equal(g.name(1), 'Sara');
  assert.equal(g.name(2), 'Ali');
  g = new M.GameEngine();
  g.newMatch(true, '', 'ignored');
  assert.equal(g.name(1), 'Player 1');
  assert.equal(g.name(2), 'Computer');
  assert.equal(g.isVsComputer(), true);
});

test('a new match starts empty with zero scores', () => {
  const g = friends();
  assert.equal(g.isReady(), true);
  assert.equal(g.boardString(), '---------');
  assert.equal(g.status(), 'playing');
  assert.deepEqual([g.wins(1), g.wins(2), g.ties()], [0, 0, 0]);
});

test('resetAll (Home) forgets the match', () => {
  const g = friends();
  playCells(g, [0, 4]);
  g.resetAll();
  assert.equal(g.isReady(), false);
  assert.equal(g.play(1), false);
  assert.equal(g.boardString(), '---------');
});

// ---- friends mode -------------------------------------------------------------
test('friends mode: Player 1 is X and starts, Player 2 is O, turns alternate', () => {
  const g = friends();
  assert.equal(g.mark(1), 'X');
  assert.equal(g.mark(2), 'O');
  assert.equal(g.turnMark(), 'X');
  assert.equal(g.currentPlayer(), 1);
  assert.equal(g.isComputerTurn(), false);
  assert.equal(g.play(pos(4)), true);
  assert.equal(g.turnMark(), 'O');
  assert.equal(g.currentPlayer(), 2);
  assert.equal(g.boardString(), '----X----');
  assert.equal(g.play(pos(0)), true);
  assert.equal(g.boardString(), 'O---X----');
  assert.equal(g.currentPlayer(), 1);
});

test('taken cells and invalid positions are rejected and do NOT skip the turn', () => {
  const g = friends();
  assert.equal(g.play(9), true); // X takes the centre
  for (const bad of [9, 0, 10, -1, 100]) {
    assert.equal(g.play(bad), false, `position ${bad}`);
    assert.equal(g.currentPlayer(), 2, 'still O to move');
    assert.equal(g.boardString(), '----X----');
  }
  assert.equal(g.play(1), true); // O can still move normally
});

// ---- wins ----------------------------------------------------------------------
for (const winnerMark of ['X', 'O']) {
  LINES.forEach((line, n) => {
    test(`${winnerMark} wins on line ${n + 1} (cells ${line.join(',')})`, () => {
      const g = friends();
      const rest = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c));
      // the loser's three throw-away cells must not form a line by accident
      const loserCells = [];
      for (const a of rest)
        for (const b of rest)
          for (const c of rest)
            if (a < b && b < c && !LINES.some((l) => l.every((x) => [a, b, c].includes(x))) && !loserCells.length)
              loserCells.push(a, b, c);
      let moves;
      if (winnerMark === 'X') {
        moves = [line[0], loserCells[0], line[1], loserCells[1], line[2]];
      } else {
        moves = [loserCells[0], line[0], loserCells[1], line[1], loserCells[2], line[2]];
      }
      playCells(g, moves.slice(0, -1));
      assert.equal(g.status(), 'playing');
      playCells(g, moves.slice(-1));

      const winnerPlayer = winnerMark === 'X' ? 1 : 2;
      assert.equal(g.status(), 'won');
      assert.equal(g.winnerPlayer(), winnerPlayer);
      assert.equal(g.wins(winnerPlayer), 1);
      assert.equal(g.wins(winnerPlayer === 1 ? 2 : 1), 0);
      assert.equal(g.ties(), 0);
      assert.equal(g.currentPlayer(), 0, 'nobody is "to move" after the round');
      // board is frozen
      const frozen = g.boardString();
      for (let p = 1; p <= 9; p++) assert.equal(g.play(p), false);
      assert.equal(g.boardString(), frozen);
    });
  });
}

// ---- early tie ------------------------------------------------------------------
test('early tie: round ends as soon as nobody can win, with empty cells left', () => {
  const g = friends();
  // X O X / . . . / O X O  -> the middle row can never give anyone three in a row
  playCells(g, [0, 1, 2, 6, 7]);
  assert.equal(g.status(), 'playing', 'still possible after 5 moves');
  playCells(g, [8]);
  assert.equal(g.status(), 'tie');
  assert.equal(g.boardString(), 'XOX---OXO');
  assert.equal(g.boardString().split('-').length - 1, 3, 'three cells are still empty');
  assert.equal(g.ties(), 1);
  assert.equal(g.winnerPlayer(), 0);
  assert.deepEqual([g.wins(1), g.wins(2)], [0, 0]);
  for (let p = 1; p <= 9; p++) assert.equal(g.play(p), false, 'no moves after the tie');
});

test('a drawn game is always called early, so the board never fills up without a winner', () => {
  const g = friends();
  // play every game that has no winner by filling empty cells in order; it must stop with a tie before cell 9
  playCells(g, [4, 0, 8, 2, 1, 7]);          // some mixed opening
  while (g.status() === 'playing') {
    const b = g.boardString();
    const next = [...b].findIndex((c) => c === '-');
    assert.equal(g.play(pos(next)), true);
  }
  assert.notEqual(g.status(), 'playing');
});

// ---- rounds and scores ------------------------------------------------------------
test('Play again clears only the board; wins and ties add up across rounds', () => {
  const g = friends('Ann', 'Ben');
  playCells(g, [0, 3, 1, 4, 2]); // X wins top row
  assert.equal(g.wins(1), 1);
  g.startRound();
  assert.equal(g.boardString(), '---------');
  assert.equal(g.status(), 'playing');
  assert.equal(g.turnMark(), 'X');
  assert.equal(g.name(1), 'Ann');
  assert.equal(g.wins(1), 1, 'score survives Play again');
  assert.equal(g.mark(1), 'X', 'friends mode keeps X for Player 1');
  playCells(g, [0, 1, 2, 6, 7, 8]); // early tie
  assert.equal(g.ties(), 1);
  g.startRound();
  playCells(g, [0, 3, 1, 4, 8, 5]); // O wins the middle row
  assert.equal(g.wins(2), 1);
  assert.deepEqual([g.wins(1), g.wins(2), g.ties()], [1, 1, 1]);
});

test('a new match resets scores', () => {
  const g = friends();
  playCells(g, [0, 3, 1, 4, 2]);
  g.newMatch(false, 'Cy', 'Di');
  assert.deepEqual([g.wins(1), g.wins(2), g.ties()], [0, 0, 0]);
  assert.equal(g.name(1), 'Cy');
});

// ---- computer mode ----------------------------------------------------------------
test('computer mode: X/O are random each round, X always starts', () => {
  const g = vsComputer('Irza', 7);
  const seen = { X: 0, O: 0 };
  for (let i = 0; i < 200; i++) {
    g.startRound();
    const humanMark = g.mark(1);
    seen[humanMark]++;
    assert.equal(g.mark(2), other(humanMark));
    assert.equal(g.turnMark(), 'X');
    assert.equal(g.isComputerTurn(), humanMark === 'O', 'computer starts only when it is X');
  }
  assert.ok(seen.X > 50 && seen.O > 50, `both assignments should happen often: ${JSON.stringify(seen)}`);
});

test('computer mode: clicks are blocked on the computer\'s turn; computerMove only works then', () => {
  const g = vsComputer();
  // force a round where the computer is X (starts)
  while (g.mark(1) !== 'O') g.startRound();
  assert.equal(g.isComputerTurn(), true);
  assert.equal(g.currentPlayer(), 2);
  for (let p = 1; p <= 9; p++) assert.equal(g.play(p), false, 'human click ignored while computer thinks');
  assert.equal(g.boardString(), '---------');

  const p = g.computerMove();
  assert.ok(p >= 1 && p <= 9);
  assert.equal(g.boardString().split('X').length - 1, 1);
  assert.equal(g.isComputerTurn(), false);
  assert.equal(g.computerMove(), 0, 'computer cannot move on the human turn');
  assert.equal(g.play(p), false, 'taken cell');
  assert.equal(g.currentPlayer(), 1);

  // human mark is O in this round
  const free = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((q) => q !== p);
  assert.equal(g.play(free), true);
  assert.equal(g.isComputerTurn(), true);
});

test('computer picks any empty cell (all 9 first moves happen) and never a taken one', () => {
  const firstMoves = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const g = vsComputer('H', seed);
    while (g.mark(1) !== 'O') g.startRound();
    firstMoves.add(g.computerMove());
  }
  assert.equal(firstMoves.size, 9);
});

test('computer mode: 500 full random rounds always finish with a consistent state', () => {
  const g = vsComputer('Irza', 42);
  let rounds = 0;
  let humanWins = 0, computerWins = 0, ties = 0;
  for (; rounds < 500; rounds++) {
    g.startRound();
    let guard = 0;
    while (g.status() === 'playing') {
      assert.ok(guard++ < 9, 'a round has at most 9 moves');
      const before = g.boardString();
      if (g.isComputerTurn()) {
        const p = g.computerMove();
        assert.ok(p >= 1 && p <= 9);
        assert.equal(before[M.cellForPosition(p)], '-', 'computer used an empty cell');
      } else {
        const freeCells = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((q) => before[M.cellForPosition(q)] === '-');
        assert.equal(g.play(freeCells[(rounds + guard) % freeCells.length]), true);
      }
      const b = g.boardString();
      const x = [...b].filter((c) => c === 'X').length;
      const o = [...b].filter((c) => c === 'O').length;
      assert.ok(x === o || x === o + 1, 'X always has the same or one more mark than O');
    }
    if (g.status() === 'tie') ties++;
    else if (g.winnerPlayer() === 1) humanWins++;
    else computerWins++;
  }
  assert.equal(g.wins(1), humanWins);
  assert.equal(g.wins(2), computerWins);
  assert.equal(g.ties(), ties);
  assert.equal(humanWins + computerWins + ties, 500);
});

// ---- exhaustive check against an independent reference ------------------------------
test('EVERY possible game: engine win/tie/continue decisions match an independent reference', () => {
  const wins = (b, m) => LINES.some((l) => l.every((i) => b[i] === m));
  const memo = new Map();
  const canAnyoneWin = (b, turn) => {
    const key = b.join('') + turn;
    if (memo.has(key)) return memo.get(key);
    let result = false;
    for (let i = 0; i < 9 && !result; i++) {
      if (b[i] !== '-') continue;
      b[i] = turn;
      result = wins(b, turn) || canAnyoneWin(b, other(turn));
      b[i] = '-';
    }
    memo.set(key, result);
    return result;
  };

  const g = new M.GameEngine();
  const counts = { xWins: 0, oWins: 0, earlyTies: 0, fullBoardTies: 0, positions: 0 };

  function visit(board, turn, moves) {
    // replay this exact move list in the C++ engine
    g.newMatch(false, 'A', 'B');
    for (const c of moves) assert.equal(g.play(pos(c)), true);
    counts.positions++;

    const last = moves.length ? board[moves[moves.length - 1]] : null;
    const justWon = last && wins(board, last);
    const emptyCount = board.filter((c) => c === '-').length;
    const expected = justWon ? 'won' : moves.length && !canAnyoneWin(board, turn) ? 'tie' : 'playing';

    assert.equal(g.status(), expected, `after moves [${moves}]`);
    assert.equal(g.boardString(), board.join(''));
    if (expected === 'playing') {
      assert.equal(g.turnMark(), turn);
      assert.equal(g.currentPlayer(), turn === 'X' ? 1 : 2);
    }
    if (expected === 'won') {
      assert.equal(g.winnerPlayer(), last === 'X' ? 1 : 2);
      last === 'X' ? counts.xWins++ : counts.oWins++;
      return;
    }
    if (expected === 'tie') {
      emptyCount > 0 ? counts.earlyTies++ : counts.fullBoardTies++;
      return;
    }
    for (let c = 0; c < 9; c++) {
      if (board[c] !== '-') continue;
      board[c] = turn;
      visit(board, other(turn), [...moves, c]);
      board[c] = '-';
    }
  }

  visit(Array(9).fill('-'), 'X', []);

  // Known totals for the normal game: 131184 X wins, 77904 O wins.
  // Early ties never remove a winning game, so the win counts must be identical.
  assert.equal(counts.xWins, 131184);
  assert.equal(counts.oWins, 77904);
  assert.ok(counts.earlyTies > 0);
  assert.equal(counts.fullBoardTies, 0, 'every draw is detected before the board is full');
  console.log('  exhaustive:', JSON.stringify(counts));
});
