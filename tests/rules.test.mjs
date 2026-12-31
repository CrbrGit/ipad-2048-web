import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { vectors } from "./vectors.mjs";
import { wordProblems } from "./words.mjs";
import { Game, GOALS } from "../site/js/game.js";
import { finishedResult, played, savedGame } from "./samples.mjs";

const damaged = [{ size: 6 }, { seed: 1.5 }, { moves: "LX" }, { moves: 3 }, { undos: -1 }];
const board = (cells) => Object.assign(new Game({ id: "a", size: 4, seed: 1 }), { cells });

test("tiles slide, join once, and count", () => {
  const { cells, points, paths, merged } = board([2, 2, 2, 2, 4, 0, 4, 8, 0, 0, 0, 2, 2, 4, 8, 16]).slide("L");
  assert.deepEqual(cells, [4, 4, 0, 0, 8, 8, 0, 0, 2, 0, 0, 0, 2, 4, 8, 16]);
  assert.equal(points, 16);
  assert.deepEqual(merged, [0, 1, 4]);
  assert.deepEqual(paths.slice(0, 4), [[0, 0], [1, 0], [2, 1], [3, 1]]);
  assert.deepEqual(board([2, 2, 2, 0, ...new Array(12).fill(0)]).slide("R").cells.slice(0, 4), [0, 0, 2, 4]);
  assert.deepEqual(board([2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0]).slide("U").cells.filter((_, i) => i % 4 === 0), [4, 8, 0, 0]);
  assert.deepEqual(board([2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0]).slide("D").cells.filter((_, i) => i % 4 === 0), [0, 0, 4, 8]);
});

test("a move that changes nothing is none, and a full board without pairs is lost", () => {
  const game = board([2, 4, 8, 16, ...new Array(12).fill(0)]);
  assert.equal(game.move("L"), null);
  assert.equal(game.moves, "");
  assert.equal(board([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]).isLost, true);
  assert.equal(board([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 4]).isLost, false);
});

test("undoing gives the same board and the same luck", () => {
  const game = played(new Game({ id: "a", size: 4, seed: 9 }), 50), cells = game.cells.slice(), { score } = game, last = game.moves.at(-1);
  assert.ok(game.undo());
  assert.notDeepEqual(game.cells, cells);
  game.move(last);
  assert.deepEqual([game.cells, game.score, game.undos], [cells, score, 1]);
  while (game.undo());
  assert.equal(game.cells.filter(Boolean).length, 2);
});

test("every size has a goal and is won there", () => {
  for (const [size, goal] of Object.entries(GOALS)) { const game = new Game({ id: "a", size: Number(size), seed: 1 }); game.cells[0] = goal / 2; assert.equal(game.isWon, false); game.cells[0] = goal; assert.equal(game.isWon, true); }
});

test("records come back as they were, and damaged ones are refused", () => {
  assert.deepEqual(new Game(JSON.parse(JSON.stringify(savedGame))).record(), savedGame);
  for (const wrong of [{ id: "A B" }, { id: undefined }, { seconds: -1 }, { seconds: null }, ...damaged]) assert.throws(() => new Game({ ...savedGame, ...wrong }), JSON.stringify(wrong));
  assert.deepEqual(Game.checkedResult({ ...finishedResult, more: 1 }), finishedResult);
  for (const wrong of [{ id: 5 }, { slot: "x" }, { won: 1 }, { seconds: "2" }, { finishedAt: undefined }]) assert.equal(Game.checkedResult({ ...finishedResult, ...wrong }), null);
  assert.equal(Game.checkedResult(null), null);
});

test("every text has a French version, and none is left over", () => assert.deepEqual(wordProblems(), { missing: [], unused: [] }));

test("the iPad app and this one agree", () => assert.deepEqual(JSON.parse(readFileSync(new URL("vectors.json", import.meta.url), "utf8")), JSON.parse(JSON.stringify(vectors())), "made by tests/vectors.mjs"));

