# 🎮 Tic Tac Toe

A colourful, responsive Tic Tac Toe web app with animated water effects and four hand-picked themes. It started as a C++ console project in my second semester and grew into a fully designed game.

**▶ Play it live:** https://tic-tac-toe-game-seven-dun.vercel.app/

## ✨ Features

- **Play Now:** play against the computer, which picks random moves. X and O are assigned randomly each round.
- **Play with Friends:** two players on one device, each with their own name.
- **Round scores:** wins add up across rounds until you go back home or refresh.
- **Smart tie detection:** a round ends in a tie as soon as neither player can possibly win, without waiting for the board to fill.
- **Four themes:** Beach, Four Seasons, Fruits and Tropical. Switch any time without losing your game.
- **Opaque board over a clear theme:** the board stays easy to read while the artwork shows around it.
- **Animated home screen:** a live WebGL water-and-light effect behind the logo and buttons.
- **Responsive design:** built for phones, tablets and desktops.
- **Keyboard friendly:** keys 1-9 place a move.

## 🕹️ How to play

1. Choose **Play Now** or **Play with Friends**.
2. Enter your name(s) and pick a theme.
3. Get three in a row (across, down or diagonally) to win the round.
4. Use **Play again** for another round, **Change theme** to swap the background, or **Home** to start fresh.

## 🧰 Tech stack

| Part | Technology |
| --- | --- |
| Game logic | C++ (OOP: `Game` class composed of `Player` objects, plus a `Board` class) |
| Frontend | HTML, CSS, JavaScript |
| Water effect | WebGL fragment shader |
| Design | Custom colour palette, tile logo and four hand-picked themes |
| Hosting | Vercel |

<!-- Check before publishing: if the C++ logic is compiled to WebAssembly (Emscripten), add that to the table. -->

## 🚀 Run it locally

**Web app**

```bash
git clone https://github.com/irzamudasir-codes/Tic-Tac-Toe-game.git
cd Tic-Tac-Toe-game
npm install
npm run dev
```

<!-- Replace these commands with the ones your project really uses. -->

**Original C++ console version**

```bash
g++ -std=c++11 tictactoe.cpp -o tictactoe
./tictactoe
```

## 📖 The story behind it

I wrote the first version in my second semester, right after learning **composition in OOP**. It began as logic scribbles in a small notebook and became a console game with a `Game` class that manages `Player` objects. Now that the semester is over, I rebuilt it as a web app to try my UI/UX design skills: a custom tile logo, a colour palette, four themes I searched for and chose myself, and animated water behind the menu.

### What I learned

- Composition and clean class design in C++
- Detecting a draw early by checking every possible remaining move
- Designing a consistent visual system (colour, type, spacing) across screens
- Making a game feel good on both phones and desktops

## 🗺️ Ideas for the future

- Smarter computer opponent with difficulty levels
- Sound effects
- Win highlight animation
- Online multiplayer

## 👩‍💻 Author

**Irza Mudasir**, CIS student at NED University, passionate about web development, UI/UX and design.
[GitHub](https://github.com/irzamudasir-codes) · [LinkedIn](https://www.linkedin.com/in/irza-mudasir-539b79379)
