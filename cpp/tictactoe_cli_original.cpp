#include <iostream>
#include <string>
#include <cstdlib>
#include <ctime>
using namespace std;

class Player {
    string name;
    int wins;
public:
    Player() : wins(0) {}
    void setName(const string &n) { name = n; }
    string getName() const { return name; }
    void addWin() { wins++; }
    int getWins() const { return wins; }
};

// Game logic only (no input/output), so a frontend can reuse it
class Board {
    char cell[3][3];
public:
    Board() { reset(); }
    void reset() {
        for (int i = 0; i < 3; i++)
            for (int j = 0; j < 3; j++) cell[i][j] = '-';
    }
    char at(int r, int c) const { return cell[r][c]; }

    // Same numbering as your design: 1-8 go around the board, 9 is the centre
    char &pos(int p) {
        static const int r[9] = {0, 1, 2, 2, 2, 1, 0, 0, 1};
        static const int c[9] = {0, 0, 0, 1, 2, 2, 2, 1, 1};
        return cell[r[p - 1]][c[p - 1]];
    }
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

string readLine() {
    string s;
    if (!getline(cin, s)) exit(0);
    size_t a = s.find_first_not_of(" \t\r"), b = s.find_last_not_of(" \t\r");
    return a == string::npos ? "" : s.substr(a, b - a + 1);
}

int readChoice(const string &prompt, int low, int high) {
    while (true) {
        cout << prompt;
        string s = readLine();
        if (s.size() == 1 && s[0] - '0' >= low && s[0] - '0' <= high) return s[0] - '0';
        cout << "Please enter a number from " << low << " to " << high << ".\n";
    }
}

class Game {
    Board board;
    Player p1, p2;
    bool vsComputer;
    int theme, draws;

    string askName(const string &prompt, const string &fallback) {
        cout << "\n\033[1;34;47m" << prompt << "\033[0m\n";
        string n = readLine();
        return n.empty() ? fallback : n;
    }
    void chooseTheme() {
        cout << "\nChoose a theme:\n1) Beach  2) Four Seasons  3) Fruits  4) Tropical\n";
        theme = readChoice("Theme: ", 1, 4);
    }
    void show() {
        const char *colour[4] = {"\033[1;36m", "\033[1;32m", "\033[1;31m", "\033[1;33m"};
        const string line = colour[theme - 1], off = "\033[0m";
        cout << "\n" << p1.getName() << ": " << p1.getWins() << "   "
             << p2.getName() << ": " << p2.getWins() << "   Ties: " << draws << "\n\n";
        cout << "          8)\n";
        for (int i = 0; i < 3; i++) {
            cout << i + 1 << ")    " << board.at(i, 0) << line << " | " << off
                 << board.at(i, 1) << line << " | " << off << board.at(i, 2)
                 << "    " << 7 - i << ")\n";
            if (i < 2) cout << line << "     -----------\n" << off;
        }
        cout << "          4)            9 (centre)\n";
    }
    void playRound() {
        board.reset();
        // Against the computer, X and O are handed out randomly; X starts
        char mark1 = (vsComputer && rand() % 2) ? 'O' : 'X';
        char mark2 = mark1 == 'X' ? 'O' : 'X';
        char turn = 'X';
        cout << "\n" << p1.getName() << " is " << mark1 << ", " << p2.getName() << " is " << mark2 << "\n";

        while (true) {
            Player &current = (turn == mark1) ? p1 : p2;
            if (vsComputer && turn == mark2) {
                int p;
                do { p = rand() % 9 + 1; } while (!board.isFree(p));
                board.place(p, turn);
                cout << "\nComputer chose position " << p << "\n";
            } else {
                show();
                cout << "\n" << current.getName() << "'s turn (" << turn << "). Enter position (1-9): ";
                string s = readLine();
                int p = (s.size() == 1) ? s[0] - '0' : 0;
                if (!board.place(p, turn))
                    cout << "\nWrong position! Your turn is skipped.\n";
            }

            if (board.wins(turn)) {
                current.addWin();
                show();
                cout << "\nCONGRATULATIONS! WINNER IS: " << current.getName() << "\n";
                return;
            }
            turn = (turn == 'X') ? 'O' : 'X';
            if (!board.canAnyoneWin(turn)) {
                draws++;
                show();
                cout << "\nIt's a tie! Nobody can win this round.\n";
                return;
            }
        }
    }
public:
    Game(bool computer) : vsComputer(computer), theme(1), draws(0) {}
    void run() {
        p1.setName(askName("Enter Name of Player #01:", "Player 1"));
        p2.setName(vsComputer ? "Computer" : askName("Enter Name of Player #02:", "Player 2"));
        chooseTheme();
        while (true) {
            playRound();
            cout << "\nPlay more? (y = yes, t = change theme, n = quit): ";
            string s = readLine();
            if (s == "t" || s == "T") chooseTheme();
            else if (s != "y" && s != "Y") break;
        }
        cout << "\nFinal score: " << p1.getName() << " " << p1.getWins() << " - "
             << p2.getWins() << " " << p2.getName() << " (Ties: " << draws << ")\n";
    }
};

int main() {
    srand(static_cast<unsigned>(time(0)));
    cout << "\033[1;34m=== TIC TAC TOE ===\033[0m\n"
         << "If you enter a wrong position, your turn is skipped!\n\n"
         << "1) Play Now (vs Computer)\n2) Play with Friends\n";
    Game game(readChoice("Choose: ", 1, 2) == 1);
    game.run();
    return 0;
}