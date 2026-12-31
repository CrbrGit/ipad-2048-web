// A game and a result as stored.
import { Game } from "../site/js/game.js";
/** Plays `count` moves, always the first possible of left, down, right, up. */
export function played(game, count) { for (let i = 0; i < count; i++) if (![..."LDRU"].some((d) => game.move(d))) break; return game; }
export const savedGame = { ...played(new Game({ id: "99999999-2222-4333-8444-555555555555", size: 4, seed: 12345 }), 60).record(), seconds: 75, updatedAt: 1798700000000 };
export const finishedResult = { id: "11111111-2222-4333-8444-555555555555", slot: "4", won: true, score: 20480, best: 2048, moves: 980, undos: 2, seconds: 1500, finishedAt: 1798600000000 };
/** Plays well enough to stand just before the goal of the small board. Gives the game and the move that reaches it. */
export function nearlyWon() {
  const value = (game, depth) => {
    if (!depth) return game.cells.filter((v) => !v).length * 40 + game.score + [8, 6, 4, 5, 3, 2, 1, 0.5, 0].reduce((sum, w, i) => sum + w * game.cells[i], 0);
    return Math.max(-1e6, ...[..."LURD"].map((d) => { if (!game.move(d)) return -1e6; const v = value(game, depth - 1); game.undo(); return v; }));
  };
  for (let seed = 1; ; seed++) {
    const game = new Game({ id: "77777777-2222-4333-8444-555555555555", size: 3, seed });
    while (!game.isLost) {
      const [, direction] = [..."LURD"].flatMap((d) => { if (!game.move(d)) return []; const v = value(game, 4); game.undo(); return [[v, d]]; }).sort((a, b) => b[0] - a[0])[0];
      if (Math.max(...game.slide(direction).cells) >= game.goal) { game.undos = 0; return { game, direction }; }
      game.move(direction);
    }
  }
}
/** A game one move before its end, and that move. */
export function nearlyLost() {
  const game = played(new Game({ id: "77777777-2222-4333-8444-555555555555", size: 3, seed: 4 }), 10_000), last = game.moves.at(-1);
  game.undo();
  game.undos = 0;
  return { game, last };
}
