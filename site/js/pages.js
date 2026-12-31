// The pages of this game besides the settings.
import { miniature } from "./board.js";
import { Game, GOALS } from "./game.js";
import { newSeed } from "./random.js";
import { milestoneList } from "./settings-page.js";
import { store } from "./store.js";
import { date, duration, k, language, t } from "./texts.js";
import { el, figure, icon } from "./ui.js";

const BOARDS = [[4, k("Classic")], [5, k("Relaxed")], [3, k("Small")]];
/** What the cards of boards never played show. */
const SAMPLES = { 3: [2, 0, 0, 4, 8, 2, 64, 32, 16], 4: [0, 2, 0, 0, 4, 0, 2, 0, 16, 8, 32, 4, 256, 512, 1024, 128], 5: [0, 0, 0, 2, 0, 2, 0, 0, 0, 4, 4, 8, 0, 2, 16, 32, 64, 8, 32, 4, 128, 512, 1024, 256, 64] };

export const again = (game) => Game.create({ size: game.size, seed: newSeed() });

export function playPage({ open, begin }) {
  const results = store.results();
  return el("div", { class: "page" },
    el("p", { class: "note" }, t("Swipe to move all tiles. Two equal ones that meet become one.")),
    el("div", { class: "boards" }, ...BOARDS.map(([size, label]) => {
      const game = store.game(String(size)), best = Math.max(0, game?.score ?? 0, ...results.filter((r) => r.slot === String(size)).map((r) => r.score));
      return el("button", { type: "button", class: "board-card", "data-size": String(size), onclick: () => (game ? open(game) : begin(Game.create({ size, seed: newSeed() }))) },
        miniature(size, game?.cells ?? SAMPLES[size]),
        el("b", {}, `${t(label)} · ${size} × ${size}`), el("small", {}, t("Reach %lld", GOALS[size])),
        el("small", {}, best ? t("Best score: %lld", best) : "\u00a0"), el("span", { class: "go" }, game ? t("Continue") : t("New Game")));
    })));
}

export function milestones(results) {
  const made = (tile, test = () => true) => results.some((r) => r.best >= tile && test(r));
  return [[t("First 512"), made(512)], [t("First 1024"), made(1024)], [t("First 2048"), made(2048)], [t("2048 without undoing"), made(2048, (r) => r.undos === 0)], [t("4096 on one board"), made(4096)], [t("10 games"), results.length >= 10]];
}

export function resultsPage() {
  const results = store.results(), number = (n) => n.toLocaleString(language);
  if (!results.length) return el("div", { class: "empty" }, icon("trophy"), el("h2", {}, t("No results yet")), el("p", {}, t("Your results will appear here.")));
  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "figures" }, figure(number(results.length), t("Games played")), figure(number(Math.max(...results.map((r) => r.score))), t("Best score")), figure(number(Math.max(...results.map((r) => r.best))), t("Best tile")),
        figure(duration(results.reduce((sum, r) => sum + r.seconds, 0)), t("Time spent"))),
      el("h3", {}, t("Milestones")), milestoneList(milestones(results))),
    el("section", { class: "panel" }, el("table", { class: "results" },
      el("tr", {}, ...[t("Date"), t("Board"), t("Best tile"), t("Moves"), t("Score")].map((h) => el("th", {}, h))),
      ...results.slice(0, 100).map((r) => el("tr", { "data-result": r.id }, el("td", {}, date(r.finishedAt, { day: "numeric", month: "short" })), el("td", {}, `${r.slot} × ${r.slot}`), el("td", { class: r.won ? "won" : "" }, String(r.best)), el("td", {}, number(r.moves)), el("td", {}, number(r.score)))))));
}
