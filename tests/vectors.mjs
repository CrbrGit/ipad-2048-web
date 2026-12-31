// What the iPad app must reproduce exactly. After changing the rules: node tests/vectors.mjs, and copy vectors.json to the tests of the iPad app.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { finishedResult, savedGame } from "./samples.mjs";
const backup = (app, settings) => ({ format: `${app}-backup`, version: 1, settings, games: [savedGame], results: [finishedResult] });
import { Game } from "../site/js/game.js";
import { played } from "./samples.mjs";

export const vectors = () => ({
  games: [3, 4, 5].flatMap((size) => [1, 77, 4_000_000_000].map((seed) => { const g = played(new Game({ id: "a", size, seed }), 400); return { size, seed, moves: g.moves, cells: g.cells, score: g.score, lost: g.isLost }; })),
  backup: backup("2048", { sounds: false, showTimer: true, table: "navy" }),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL("vectors.json", import.meta.url), `${JSON.stringify(vectors())}\n`);
