import './style.css';
import { initWater } from './water.js';
import createTicTacToe from './wasm/tictactoe.js';
import { initApp } from './app.js';

const water = initWater(document.getElementById('water'));
createTicTacToe().then((M) => initApp(M, water));
