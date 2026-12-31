// The rules of 2048. Stored are only the seed and the moves; the board follows from playing them again.
import { mixed, SeededRandom } from "./random.js";

export const APP = "2048";
/** The tile to reach on each size of board. */
export const GOALS = { 3: 256, 4: 2048, 5: 2048 };
export const DIRECTIONS = "LRUD";
const usable = (n) => Number.isFinite(n) && n >= 0;

export class Game {
  /** Throws when the record breaks the rules. */
  constructor({ id, size, seed, moves = "", undos = 0, seconds = 0, celebrated = false, updatedAt = 0 }) {
    if (typeof id !== "string" || !/^[a-z0-9-]{1,80}$/.test(id) || !Object.hasOwn(GOALS, size) || !Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF || typeof moves !== "string" || !Number.isInteger(undos) || undos < 0 || !usable(seconds) || !usable(updatedAt)) throw new Error("Not a game");
    Object.assign(this, { id, size: Number(size), seed, moves: "", undos, seconds, celebrated: Boolean(celebrated), updatedAt });
    this.cells = new Array(size * size).fill(0);
    this.score = 0;
    this.past = [];
    this.spawn(0);
    this.spawn(1);
    for (const direction of moves) if (!this.move(direction)) throw new Error("Not a move");
  }
  static create({ size, seed }) { return new Game({ id: crypto.randomUUID(), size, seed }); }
  static slots = Object.keys(GOALS);

  get slot() { return String(this.size); }
  get goal() { return GOALS[this.size]; }
  get best() { return Math.max(...this.cells); }
  get isWon() { return this.best >= this.goal; }
  get isLost() { return ![...DIRECTIONS].some((d) => this.slide(d).changed); }
  get started() { return this.moves.length > 0; }

  /** Tile number `turn` of the game. It depends only on the seed, the turn and the board, so undoing cannot change luck. */
  spawn(turn) {
    const random = new SeededRandom(mixed(this.seed, turn)), empty = this.cells.flatMap((v, i) => (v ? [] : [i]));
    const cell = empty[random.below(empty.length)];
    this.cells[cell] = random.below(10) === 0 ? 4 : 2;
    return cell;
  }

  /** What a move would do: the new cells, the points, and where each tile goes as [from, to]. */
  slide(direction) {
    const n = this.size, cells = new Array(n * n).fill(0), paths = [], merged = [];
    let points = 0, changed = false;
    for (let line = 0; line < n; line++) {
      const at = (i) => ({ L: line * n + i, R: line * n + n - 1 - i, U: i * n + line, D: (n - 1 - i) * n + line })[direction];
      let next = 0, open = false;
      for (let i = 0; i < n; i++) {
        const from = at(i), value = this.cells[from];
        if (!value) continue;
        // A tile made in this move does not join again.
        if (open && cells[at(next - 1)] === value) {
          const to = at(next - 1);
          cells[to] = value * 2;
          points += value * 2;
          merged.push(to);
          paths.push([from, to]);
          open = false;
          changed = true;
        } else {
          const to = at(next++);
          cells[to] = value;
          paths.push([from, to]);
          open = true;
          if (to !== from) changed = true;
        }
      }
    }
    return { cells, points, paths, merged, changed };
  }

  /** Plays a move. Returns what happened, for the animation, or null when nothing can move that way. */
  move(direction) {
    if (!DIRECTIONS.includes(direction)) return null;
    const step = this.slide(direction);
    if (!step.changed) return null;
    this.past.push([this.cells, this.score]);
    this.cells = step.cells;
    this.score += step.points;
    this.moves += direction;
    step.spawned = this.spawn(this.moves.length + 1);
    return step;
  }
  undo() {
    if (!this.past.length) return false;
    [this.cells, this.score] = this.past.pop();
    this.moves = this.moves.slice(0, -1);
    this.undos++;
    return true;
  }

  record() {
    const { id, size, seed, moves, undos, seconds, celebrated, updatedAt } = this;
    return { id, size, seed, moves, undos, seconds, celebrated, updatedAt };
  }
  result(finishedAt) {
    return { id: this.id, slot: this.slot, won: this.isWon, score: this.score, best: this.best, moves: this.moves.length, undos: this.undos, seconds: this.seconds, finishedAt };
  }
  /** A stored result with only what is known, or null. */
  static checkedResult(r) {
    const numbers = ["score", "best", "moves", "undos", "seconds", "finishedAt"];
    if (typeof r?.id !== "string" || !/^[a-z0-9-]{1,80}$/.test(r.id) || !Game.slots.includes(r.slot) || typeof r.won !== "boolean" || !numbers.every((n) => usable(r[n]))) return null;
    return { id: r.id, slot: r.slot, won: r.won, ...Object.fromEntries(numbers.map((n) => [n, r[n]])) };
  }
}
