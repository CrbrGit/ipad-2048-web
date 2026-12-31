import assert from "node:assert/strict";
import { test } from "node:test";
import { moving, showMoves, stored, visit } from "./browser.mjs";
import { nearlyLost, nearlyWon, savedGame } from "./samples.mjs";

const KEYS = { L: "ArrowLeft", R: "ArrowRight", U: "ArrowUp", D: "ArrowDown" };
const saved = async (page) => (await stored(page, "2048-games"))[0];
const shown = (page) => page.$$eval(".grid2048 .tile b", (tiles) => tiles.map((b) => Number(b.textContent)).sort((a, b) => a - b));

test("a new game: swipes and keys move the tiles, undo takes back, it goes on after leaving", async (t) => {
  const { page, shot, problems } = await visit(t);
  await shot("play");
  await page.click('[data-size="4"]');
  await page.waitForSelector(".grid2048 .tile");
  assert.equal((await shown(page)).length, 2);
  const swipe = async (dx, dy) => { await page.mouse.move(556, 450); await page.mouse.down(); await page.mouse.move(556 + dx / 2, 450 + dy / 2); await page.mouse.move(556 + dx, 450 + dy); await page.mouse.up(); await page.waitForTimeout(160); };
  for (const [dx, dy] of [[-120, 0], [0, 120], [120, 0], [0, -120], [-120, 8], [6, 120]]) await swipe(dx, dy);
  const { moves } = await saved(page);
  assert.ok(moves.length >= 4 && /^[LDRU]+$/.test(moves), moves);
  for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowDown", "ArrowRight", "ArrowDown"]) { await page.keyboard.press(key); await page.waitForTimeout(30); }
  await page.waitForTimeout(250);
  assert.ok((await saved(page)).moves.length > moves.length);
  await shot("game");
  const before = (await saved(page)).moves;
  await page.click("#undo");
  assert.equal((await saved(page)).moves, before.slice(0, -1));
  const tiles = await shown(page);
  await page.click("#back");
  await page.reload();
  await page.click('[data-size="4"]');
  await page.waitForSelector(".grid2048 .tile");
  assert.deepEqual(await shown(page), tiles);
  assert.deepEqual(problems, []);
});

test("the tiles on the screen are always those of the game", async (t) => {
  const { page } = await visit(t, { data: { "2048-games": [savedGame] } });
  await page.click('[data-size="4"]');
  for (let i = 0; i < 60; i++) await page.keyboard.press(Object.values(KEYS)[i % 4]);
  await page.waitForTimeout(400);
  const tiles = await shown(page), { Game } = await import("../site/js/game.js");
  assert.deepEqual(tiles, new Game(await saved(page)).cells.filter(Boolean).sort((a, b) => a - b));
});

for (const animations of [true, false]) {
  test(`the tiles slide when the device asks for less motion, only the game's own switch stops them: ${animations}`, async (t) => {
    const { page } = await visit(t, { reduced: true, data: { "2048-games": [savedGame], "2048-settings": { animations } } });
    await page.click('[data-size="4"]');
    await page.waitForTimeout(400);
    const seen = [];
    for (const key of Object.values(KEYS)) seen.push(...await moving(page, (name) => document.dispatchEvent(new KeyboardEvent("keydown", { key: name })), key));
    assert.equal(seen.includes("transform"), animations, seen.join());
  });
}

test("reaching the goal is celebrated once, and one can keep going", async (t) => {
  const { game, direction } = nearlyWon();
  const { page, shot, problems } = await visit(t, { query: "?show=confetti", reduced: true, data: { "2048-games": [{ ...game.record(), updatedAt: 1 }] } });
  await page.click('[data-size="3"]');
  await page.keyboard.press(KEYS[direction]);
  await showMoves(page);
  await page.waitForSelector("#keep-going");
  await shot("won");
  assert.equal((await stored(page, "2048-results"))[0].best, 256);
  await page.click("#keep-going");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(700);
  assert.equal(await page.isVisible(".finish"), false);
  assert.ok((await saved(page)).moves.length > game.moves.length + 1);
  assert.deepEqual(problems, []);
});

test("the end: the last move can be taken back, or a new game begins", async (t) => {
  const { game, last } = nearlyLost();
  const { page, shot } = await visit(t, { data: { "2048-games": [{ ...game.record(), updatedAt: 1 }] } });
  await page.click('[data-size="3"]');
  await page.keyboard.press(KEYS[last]);
  await page.waitForSelector('[data-answer="undo"]');
  await shot("lost");
  assert.equal((await stored(page, "2048-results")).length, 1);
  await page.click('[data-answer="undo"]');
  assert.equal((await stored(page, "2048-results")).length, 0);
  await page.keyboard.press(KEYS[last]);
  await page.click('[data-answer="again"]');
  await page.waitForFunction(() => document.querySelectorAll(".grid2048 .tile").length === 2);
  assert.equal((await stored(page, "2048-results")).length, 1);
  assert.equal((await saved(page)).moves, "");
});

test("large board, upright and dark", async (t) => {
  const { page, shot } = await visit(t, { size: { width: 834, height: 1112 }, dark: true });
  await page.click('[data-size="5"]');
  for (let i = 0; i < 24; i++) await page.keyboard.press(Object.values(KEYS)[i % 4]);
  await page.click("#options");
  await page.click('.menu [data-value="slate"]');
  await page.waitForTimeout(300);
  await shot("upright-dark");
  await page.click("#new-game");
  await page.click('[data-answer="true"]');
  await page.waitForFunction(() => document.querySelectorAll(".grid2048 .tile").length === 2);
});
