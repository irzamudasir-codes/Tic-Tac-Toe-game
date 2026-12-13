// All screens and input/output. The rules and the game state live in C++ (WebAssembly).
export function initApp(M, water = { pause() {}, resume() {} }, bgUrl = (name) => `/${name}.jpg`) {
  const $ = (id) => document.getElementById(id);
  const engine = new M.GameEngine();
  const PATTERN = { beach: false, seasons: false, fruits: true, tropical: true };
  let vsComputer = true;
  let timer = 0;

  // ---- board buttons (cells 0-8, row by row) ----
  const cells = [];
  for (let i = 0; i < 9; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => move(i));
    $('board').append(b);
    cells.push(b);
  }

  function render() {
    const st = engine.status(), cur = engine.currentPlayer(), board = engine.boardString();
    $('status').textContent =
      st === 'playing' ? `${engine.name(cur)}’s turn`
      : st === 'won' ? `${engine.name(engine.winnerPlayer())} wins this round!`
      : 'Tie! Nobody can win';
    const lit = st === 'playing' ? cur : engine.winnerPlayer();
    [1, 2].forEach((n) => {
      const card = $(n === 1 ? 'a' : 'b'), b = document.createElement('b');
      b.className = engine.mark(n);
      b.textContent = engine.wins(n);
      card.classList.toggle('on', lit === n);
      card.replaceChildren(engine.name(n), b, `plays ${engine.mark(n)}`);
    });
    const blocked = st !== 'playing' || engine.isComputerTurn();
    cells.forEach((btn, i) => {
      const ch = board[i];
      btn.className = ch === '-' ? '' : ch;
      btn.textContent = ch === '-' ? '' : ch;
      btn.setAttribute('aria-label', `Position ${M.positionForCell(i)}, ${ch === '-' ? 'empty' : ch}`);
      btn.setAttribute('aria-disabled', String(blocked || ch !== '-'));
    });
    $('again').hidden = st === 'playing';
    $('actions').classList.toggle('over', st !== 'playing');
  }

  function stopTimer() { clearTimeout(timer); timer = 0; }
  function schedule() { // the computer answers after about 600 ms
    if (timer || engine.status() !== 'playing' || !engine.isComputerTurn()) return;
    timer = setTimeout(() => { timer = 0; engine.computerMove(); afterMove(); }, 600);
  }
  function afterMove() {
    render();
    if (engine.status() === 'playing') schedule();
    else { stopTimer(); $('again').focus(); }
  }
  function move(i) {
    if (!engine.isReady() || engine.status() !== 'playing' || engine.isComputerTurn()) return;
    if (engine.play(M.positionForCell(i))) afterMove();
  }

  // ---- screens ----
  const go = (h) => { location.hash = h; };
  const redirect = (h) => location.replace('#' + h);

  function show(view) {
    $('home').hidden = view !== 'home';
    $('names').hidden = view !== 'names';
    $('theme').hidden = view !== 'theme';
    $('menu').hidden = view === 'play';
    $('game').hidden = view !== 'play';
    if (view === 'play') water.pause(); else water.resume();
  }

  function route() {
    const hash = location.hash.slice(1) || 'home';   // e.g. "home", "theme", "play-beach"
    const dash = hash.indexOf('-');
    const page = dash < 0 ? hash : hash.slice(0, dash);
    const arg = dash < 0 ? '' : hash.slice(dash + 1);
    const ready = engine.isReady();
    if (page === 'home') {
      stopTimer();
      if (ready) engine.resetAll();
      show('home');
    } else if (page === 'names' || page === 'friends') {
      vsComputer = page === 'names';
      $('names').reset();
      $('names').classList.toggle('two', !vsComputer);
      $('second').hidden = vsComputer;
      show('names');
      $('n1').focus();
    } else if (page === 'theme') {
      if (!ready) return redirect('home');
      show('theme');
    } else if (page === 'play') {
      if (!ready) return redirect('home');
      if (!(arg in PATTERN)) return redirect('theme');
      $('game').style.background = `url("${bgUrl(arg)}") center/${PATTERN[arg] ? 'auto 100% repeat' : 'cover'}`;
      show('play');
      render();
      schedule();
      $('game').scrollTop = 0;
    } else {
      redirect('home');
    }
  }

  // ---- events ----
  $('computer').addEventListener('click', () => go('names'));
  $('friends').addEventListener('click', () => go('friends'));
  $('names').addEventListener('submit', (e) => {
    e.preventDefault();
    stopTimer();
    engine.newMatch(vsComputer, $('n1').value, $('n2').value);
    go('theme');
  });
  document.querySelectorAll('[data-theme]').forEach((b) =>
    b.addEventListener('click', () => go('play-' + b.dataset.theme)));
  $('change').addEventListener('click', () => go('theme'));
  $('homeBtn').addEventListener('click', () => go('home'));
  $('again').addEventListener('click', () => {
    engine.startRound();
    render();
    schedule();
    cells[0].focus();
  });
  document.addEventListener('keydown', (e) => {
    if ($('game').hidden || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
    e.preventDefault();
    move(M.cellForPosition(Number(e.key)));
  });
  addEventListener('hashchange', route);
  route();
}
