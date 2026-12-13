// tictactoe_core.hpp
// ---------------------------------------------------------------------------
// Game rules and state for Tic Tac Toe. NO input/output in this file: no cin,
// no cout, no colours. The web page (HTML/JS) does all input and output.
//
// What comes from your original tictactoe.cpp (logic unchanged):
//   - Player            (name + wins)
//   - Board             (cells, position numbering 1-9, wins(), canAnyoneWin())
//   - Round rules       (X starts, random X/O vs computer, random computer
//                        move, early tie as soon as canAnyoneWin() is false)
//
// What is different from the original:
//   - Board::rowOf / colOf are small helpers so the numbering table exists in
//     one place. Board::pos() uses them. Same numbers as before.
//   - The "wrong position skips your turn" rule is gone. Taken cells are
//     simply rejected and the turn does not change (GameEngine::play).
//   - GameEngine is new. It replaces the Game class' cin/cout flow with
//     functions the page can call.
// ---------------------------------------------------------------------------
#pragma once

#include <cstdlib>
#include <ctime>
#include <string>
#include <vector>

class Player {
    std::string name;
    int wins;
public:
    Player() : wins(0) {}
    void setName(const std::string &n) { name = n; }
    std::string getName() const { return name; }
    void addWin() { wins++; }
    int getWins() const { return wins; }
};

class Board {
    char cell[3][3];
public:
    Board() { reset(); }
    void reset() {
        for (int i = 0; i < 3; i++)
            for (int j = 0; j < 3; j++) cell[i][j] = '-';
    }
    char at(int r, int c) const { return cell[r][c]; }

    // Position numbering from your design: 1-8 go around the board, 9 is the centre.
    //   1 = top-left, 2 = middle-left, 3 = bottom-left, 4 = bottom-middle,
    //   5 = bottom-right, 6 = middle-right, 7 = top-right, 8 = top-middle, 9 = centre
    static int rowOf(int p) {
        static const int r[9] = {0, 1, 2, 2, 2, 1, 0, 0, 1};
        return r[p - 1];
    }
    static int colOf(int p) {
        static const int c[9] = {0, 0, 0, 1, 2, 2, 2, 1, 1};
        return c[p - 1];
    }
    char &pos(int p) { return cell[rowOf(p)][colOf(p)]; }

    bool isFree(int p) { return p >= 1 && p <= 9 && pos(p) == '-'; }
    bool place(int p, char mark) {
        if (!isFree(p)) return false;
        pos(p) = mark;
        return true;
    }
    bool wins(char m) const {
        for (int i = 0; i < 3; i++) {
            if (cell[i][0] == m && cell[i][1] == m && cell[i][2] == m) return true;
            if (cell[0][i] == m && cell[1][i] == m && cell[2][i] == m) return true;
        }
        return cell[1][1] == m && ((cell[0][0] == m && cell[2][2] == m) ||
                                   (cell[0][2] == m && cell[2][0] == m));
    }
    // Tries every possible continuation. false = nobody can win any more
    bool canAnyoneWin(char turn) {
        for (int p = 1; p <= 9; p++) {
            if (!isFree(p)) continue;
            pos(p) = turn;
            bool possible = wins(turn) || canAnyoneWin(turn == 'X' ? 'O' : 'X');
            pos(p) = '-';
            if (possible) return true;
        }
        return false;
    }
};

// Everything the page needs: setup, one human move, one computer move, state.
class GameEngine {
public:
    enum Status { PLAYING, WON, TIE };

private:
    Board board;
    Player p1, p2;
    bool vsComputer;
    bool ready;
    char mark1, mark2, turn;
    Status state;
    int winner;   // 0 = nobody yet, otherwise 1 or 2
    int draws;

    static std::string trim(const std::string &s) {
        size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n");
        return a == std::string::npos ? "" : s.substr(a, b - a + 1);
    }
    static std::string markString(char m) { return std::string(1, m); }

    Player &playerRef(int index) { return index == 2 ? p2 : p1; }
    const Player &playerRef(int index) const { return index == 2 ? p2 : p1; }
    int playerWithMark(char m) const { return m == mark1 ? 1 : 2; }

    bool applyMove(int p) {
        if (!board.place(p, turn)) return false;
        if (board.wins(turn)) {
            winner = playerWithMark(turn);
            playerRef(winner).addWin();
            state = WON;
            return true;
        }
        turn = (turn == 'X') ? 'O' : 'X';
        if (!board.canAnyoneWin(turn)) {   // nobody can win any more: tie right now
            draws++;
            state = TIE;
        }
        return true;
    }

public:
    GameEngine()
        : vsComputer(true), ready(false), mark1('X'), mark2('O'), turn('X'),
          state(PLAYING), winner(0), draws(0) {
        p1.setName("Player 1");
        p2.setName("Computer");
        srand(static_cast<unsigned>(time(0)));
    }

    // Makes the random choices repeatable (used by the tests).
    void seed(unsigned s) { srand(s); }

    // Starts a new match: scores back to 0, then the first round.
    // Blank names become "Player 1" / "Player 2". Against the computer the
    // second player is always "Computer" (name2 is ignored).
    void newMatch(bool againstComputer, const std::string &name1, const std::string &name2) {
        vsComputer = againstComputer;
        p1 = Player();
        p2 = Player();
        std::string n1 = trim(name1), n2 = trim(name2);
        p1.setName(n1.empty() ? "Player 1" : n1);
        p2.setName(vsComputer ? "Computer" : (n2.empty() ? "Player 2" : n2));
        draws = 0;
        ready = true;
        startRound();
    }

    // "Play again": clears only the board. Scores stay.
    // Against the computer X and O are handed out randomly each round; X starts.
    // Friends mode: Player 1 is X, Player 2 is O.
    void startRound() {
        board.reset();
        state = PLAYING;
        winner = 0;
        mark1 = (vsComputer && rand() % 2) ? 'O' : 'X';
        mark2 = (mark1 == 'X') ? 'O' : 'X';
        turn = 'X';
    }

    // Home: forget everything.
    void resetAll() {
        ready = false;
        newMatch(true, "", "");
        ready = false;
    }

    // A human move on position 1-9. Returns false (and changes nothing) if the
    // round is over, it is the computer's turn, or the cell is taken/invalid.
    bool play(int position) {
        if (!ready || state != PLAYING || isComputerTurn()) return false;
        return applyMove(position);
    }

    // The computer picks a random empty cell and plays it. Returns the
    // position (1-9), or 0 if it is not the computer's turn.
    int computerMove() {
        if (!ready || state != PLAYING || !isComputerTurn()) return 0;
        std::vector<int> freeCells;
        for (int p = 1; p <= 9; p++)
            if (board.isFree(p)) freeCells.push_back(p);
        if (freeCells.empty()) return 0;
        int p = freeCells[rand() % freeCells.size()];
        applyMove(p);
        return p;
    }

    // ---- read-only state for the page ------------------------------------
    bool isReady() const { return ready; }
    bool isVsComputer() const { return vsComputer; }
    bool isComputerTurn() const { return vsComputer && state == PLAYING && turn == mark2; }

    std::string status() const { return state == PLAYING ? "playing" : state == WON ? "won" : "tie"; }
    int winnerPlayer() const { return winner; }                 // 1, 2 or 0
    int currentPlayer() const { return state == PLAYING ? playerWithMark(turn) : 0; }
    std::string turnMark() const { return markString(turn); }

    std::string name(int player) const { return playerRef(player).getName(); }
    int wins(int player) const { return playerRef(player).getWins(); }
    std::string mark(int player) const { return markString(player == 1 ? mark1 : mark2); }
    int ties() const { return draws; }

    // 9 characters, row by row (top-left to bottom-right): 'X', 'O' or '-'.
    std::string boardString() const {
        std::string s;
        for (int r = 0; r < 3; r++)
            for (int c = 0; c < 3; c++) s += board.at(r, c);
        return s;
    }
};

// Maps between the board as drawn (row-major cell index 0-8, left to right,
// top to bottom) and your position numbers 1-9.
inline int positionForCell(int index) {
    for (int p = 1; p <= 9; p++)
        if (Board::rowOf(p) * 3 + Board::colOf(p) == index) return p;
    return 0;
}
inline int cellForPosition(int position) {
    if (position < 1 || position > 9) return -1;
    return Board::rowOf(position) * 3 + Board::colOf(position);
}
