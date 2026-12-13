import { createGame } from "./game.js";
import { GENERATORS, generators } from "./questions/index.js";

const game = createGame(document);

// The smoke tests read these names on the page, the same way the old
// classic script left them in scope.
window.currentState = game.state;
window.showMeme = game.showMeme;
window.serveHandsOn = game.previewQuestion;
for (const name of GENERATORS) {
    window[name] = generators[name];
}
