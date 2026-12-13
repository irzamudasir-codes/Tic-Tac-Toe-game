// bindings.cpp: exposes GameEngine to JavaScript with Embind.
#if defined(__EMSCRIPTEN__)
#include <emscripten/bind.h>
#include "tictactoe_core.hpp"

using namespace emscripten;

EMSCRIPTEN_BINDINGS(tictactoe) {
    class_<GameEngine>("GameEngine")
        .constructor<>()
        .function("seed", &GameEngine::seed)
        .function("newMatch", &GameEngine::newMatch)
        .function("startRound", &GameEngine::startRound)
        .function("resetAll", &GameEngine::resetAll)
        .function("play", &GameEngine::play)
        .function("computerMove", &GameEngine::computerMove)
        .function("isReady", &GameEngine::isReady)
        .function("isVsComputer", &GameEngine::isVsComputer)
        .function("isComputerTurn", &GameEngine::isComputerTurn)
        .function("status", &GameEngine::status)
        .function("winnerPlayer", &GameEngine::winnerPlayer)
        .function("currentPlayer", &GameEngine::currentPlayer)
        .function("turnMark", &GameEngine::turnMark)
        .function("name", &GameEngine::name)
        .function("wins", &GameEngine::wins)
        .function("mark", &GameEngine::mark)
        .function("ties", &GameEngine::ties)
        .function("boardString", &GameEngine::boardString);

    function("positionForCell", &positionForCell);
    function("cellForPosition", &cellForPosition);
}
#endif
