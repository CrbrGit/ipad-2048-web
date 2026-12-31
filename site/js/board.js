// The board on the screen: swipes, keys and moving tiles.
import { store } from "./store.js";
import { calm } from "./play.js";
import { play } from "./sounds.js";
import { t } from "./texts.js";
import { ask, el } from "./ui.js";

const KEYS = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D" }, SLIDE = 110, REACH = 22;
/** The look of a tile: larger numbers than those with a colour of their own share the last. */
export const tileClass = (value) => `tile v${Math.min(value, 8192)} d${String(value).length}`;

/** A small board as a picture. */
export function miniature(size, cells) {
  const grid = el("span", { class: "mini", "aria-hidden": "true" }, ...cells.map((value) => el("i", { class: value ? tileClass(value) : "" }, value ? String(value) : "")));
  grid.style.setProperty("--n", size);
  return grid;
}

export function createBoard(game, host) {
  const n = game.size, grid = el("div", { class: "grid2048", role: "img" }), element = el("div", { class: "surface" }, grid);
  grid.style.setProperty("--n", n);
  for (let i = 0; i < n * n; i++) { const hole = el("div", { class: "hole" }); place(hole, i); grid.append(hole); }
  /** The tile lying in each cell. */
  let tiles = new Map();
  function place(tile, cell) { tile.style.setProperty("--x", cell % n); tile.style.setProperty("--y", Math.floor(cell / n)); }
  const create = (cell, value, more = "") => { const tile = el("div", { class: `${tileClass(value)} ${more}` }, el("b", {}, String(value))); place(tile, cell); grid.append(tile); tiles.set(cell, tile); return tile; };
  const describe = () => grid.setAttribute("aria-label", game.cells.map((v, i) => t("Row %lld, column %lld: %@", Math.floor(i / n) + 1, i % n + 1, v ? String(v) : t("Empty"))).join(". "));
  const draw = () => {
    for (const tile of grid.querySelectorAll(".tile")) tile.remove();
    tiles = new Map();
    game.cells.forEach((value, cell) => { if (value) create(cell, value); });
    describe();
  };

  function move(direction) {
    if (host.over || document.querySelector("dialog")) return;
    const before = tiles, step = game.move(direction);
    if (!step) return;
    tiles = new Map();
    const pause = calm.matches ? 0 : SLIDE;
    for (const [from, to] of step.paths) {
      const tile = before.get(from), earlier = tiles.get(to);
      place(tile, to);
      if (earlier) setTimeout(() => earlier.remove(), pause);
      tiles.set(to, tile);
    }
    for (const cell of step.merged) {
      const tile = tiles.get(cell), value = step.cells[cell];
      setTimeout(() => { tile.className = `${tileClass(value)} joined`; tile.firstChild.textContent = String(value); }, pause);
    }
    create(step.spawned, game.cells[step.spawned], "new");
    if (step.merged.length) play("snap");
    describe();
    host.changed();
    if (game.isWon && !game.celebrated) { game.celebrated = true; store.record(game); setTimeout(won, pause + 250); } else setTimeout(check, 500);
  }

  function won() {
    host.complete({ keep: true, detail: t("You made the tile %lld! You can keep going for more.", game.goal), figures: [[game.score.toLocaleString(), t("Score")], [String(game.moves.length), t("Moves")]],
      buttons: [[t("Keep Going"), "keep-going", () => { host.update(); check(); }]] });
  }
  let asking = false;
  /** When nothing can move any more, the result counts, unless the player takes the last move back. */
  async function check() {
    if (asking || host.over || !game.isLost) return;
    asking = true;
    store.record(game);
    const answer = await ask(t("No more moves"), t("Score %lld, best tile %lld", game.score, game.best), [[t("Undo"), "undo", ""], [t("New Game"), "again", "main"]]);
    asking = false;
    if (answer === "again") host.close("again");
    else if (answer === "undo") { game.undo(); host.changed(); draw(); store.unrecord(game); }
  }

  // One move per swipe, as soon as its direction is clear.
  let from = null;
  host.on(element, "pointerdown", (e) => { from = [e.clientX, e.clientY]; element.setPointerCapture?.(e.pointerId); });
  host.on(element, "pointermove", (e) => {
    if (!from) return;
    const x = e.clientX - from[0], y = e.clientY - from[1];
    if (Math.max(Math.abs(x), Math.abs(y)) < REACH) return;
    from = null;
    move(Math.abs(x) > Math.abs(y) ? (x > 0 ? "R" : "L") : y > 0 ? "D" : "U");
  });
  for (const type of ["pointerup", "pointercancel"]) host.on(element, type, () => { from = null; });
  host.on(document, "keydown", (e) => { if (KEYS[e.key]) { e.preventDefault(); move(KEYS[e.key]); } });

  const best = () => Math.max(game.score, ...store.results().filter((r) => r.slot === game.slot).map((r) => r.score));
  return {
    element, buttons: [],
    status: () => [["score", t("Score %lld", game.score)], ["best", t("Best score: %lld", best())]],
    layout({ left, top, width, height }) {
      const side = Math.floor(Math.min(width - 28, height - 20, 820));
      grid.style.setProperty("--side", `${side}px`);
      grid.style.left = `${left + (width - side) / 2}px`;
      grid.style.top = `${top + (height - side) / 2}px`;
    },
    start() { draw(); setTimeout(check, 300); },
    undone() { draw(); if (!game.isLost) store.unrecord(game); },
  };
}
