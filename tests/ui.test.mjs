// Clicks through the real screens (jsdom) using the real compiled C++ engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import createTicTacToe from '../build/test/tictactoe.mjs';

const M = await createTicTacToe();
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<link[^>]*>/g, '');
const dom = new JSDOM(html, { url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;
Object.assign(globalThis, {
  document: window.document, location: window.location,
  addEventListener: window.addEventListener.bind(window),
});
const { initApp } = await import('../src/app.js');
initApp(M);

const $ = (id) => document.getElementById(id);
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const click = (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const submit = () => $('names').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
const key = (k) => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const visible = () => ['home', 'names', 'theme'].filter((id) => !$(id).hidden).concat($('game').hidden ? [] : ['game']);
const cell = (position) => document.querySelectorAll('#board button')[M.cellForPosition(position)];

test('game screen without names redirects to Home', async () => {
  location.hash = 'play-beach';
  await tick();
  assert.equal(location.hash, '#home');
  assert.deepEqual(visible(), ['home']);
});

test('friends flow: names (blank -> defaults), theme, game, keys 1-9, win, Play again', async () => {
  click($('friends')); await tick();
  assert.deepEqual(visible(), ['names']);
  assert.equal($('second').hidden, false);
  assert.equal($('n1').value, '');
  assert.equal($('n2').value, '');
  $('n1').value = '<b>Ann</b>';              // must be shown as plain text
  submit(); await tick();
  assert.deepEqual(visible(), ['theme']);
  click(document.querySelector('[data-theme="fruits"]')); await tick();
  assert.deepEqual(visible(), ['game']);
  assert.equal($('status').textContent, '<b>Ann</b>’s turn');
  assert.equal($('a').textContent, '<b>Ann</b>0plays X');
  assert.equal($('b').textContent, 'Player 20plays O');
  assert.equal($('a').classList.contains('on'), true);
  assert.equal($('again').hidden, true);

  // X: positions 1,2,3 (the left column); O: 9, 8
  key('1'); key('9'); key('2'); key('8');
  assert.equal(cell(1).textContent, 'X');
  assert.equal(cell(9).textContent, 'O');
  click(cell(1));                             // taken cell: nothing changes
  assert.equal($('status').textContent, '<b>Ann</b>’s turn');
  key('3');
  assert.equal($('status').textContent, '<b>Ann</b> wins this round!');
  assert.equal($('a').textContent, '<b>Ann</b>1plays X');
  assert.equal($('again').hidden, false);
  key('4');                                   // board is frozen
  assert.equal(cell(4).textContent, '');

  click($('change')); await tick();           // Change theme keeps board and scores
  assert.deepEqual(visible(), ['theme']);
  click(document.querySelector('[data-theme="beach"]')); await tick();
  assert.equal($('a').textContent, '<b>Ann</b>1plays X');
  assert.equal(cell(1).textContent, 'X');

  click($('again'));                          // Play again clears only the board
  assert.equal(cell(1).textContent, '');
  assert.equal($('a').textContent, '<b>Ann</b>1plays X');
  assert.equal($('again').hidden, true);
});

test('early tie message', () => {
  // X O X / . . . / O X O  -> tie with empty cells left
  for (const p of [1, 8, 7, 3, 4, 5]) key(String(p)); // cells 0,1,2,6,7,8 in your numbering
  assert.equal($('status').textContent, 'Tie! Nobody can win');
  assert.equal($('a').classList.contains('on') || $('b').classList.contains('on'), false);
});

test('Home resets everything', async () => {
  click($('homeBtn')); await tick();
  assert.deepEqual(visible(), ['home']);
  location.hash = 'theme'; await tick();
  assert.deepEqual(visible(), ['home'], 'no names -> back to Home');
});

test('computer flow: one name, computer replies after ~600 ms, clicks blocked meanwhile', async () => {
  click($('computer')); await tick();
  assert.equal($('second').hidden, true);
  $('n1').value = 'Irza';
  submit(); await tick();
  click(document.querySelector('[data-theme="tropical"]')); await tick();
  assert.deepEqual(visible(), ['game']);
  assert.equal($('b').textContent.startsWith('Computer'), true);

  const humanIsX = $('a').textContent.endsWith('plays X');
  const marks = () => [...document.querySelectorAll('#board button')].map((b) => b.textContent).join('');
  if (humanIsX) {
    key('9');
    assert.equal(marks().replace(/ /g, '').length, 1);
    key('1'); key('2'); key('3');             // blocked: computer is "thinking"
    assert.equal(marks().length, 1);
  } else {
    assert.equal($('status').textContent, 'Computer’s turn');
    key('9'); key('1');                       // blocked
    assert.equal(marks().length, 0);
  }
  await tick(300);
  assert.equal(marks().length, humanIsX ? 1 : 0, 'not yet: 600 ms has not passed');
  await tick(450);
  assert.equal(marks().length, humanIsX ? 2 : 1, 'computer has played');
  assert.equal($('status').textContent, 'Irza’s turn');
});
