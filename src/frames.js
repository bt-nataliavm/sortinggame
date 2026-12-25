/* Fixed pictures of every screen and state: ?frame=<id>. Nothing is saved and there is no sound. */
import { save } from "./core/save.js";
import { ui, open } from "./core/ui.js";
import { play, start } from "./game/play.js";
import { starReward } from "./core/rewards.js";
import { SETS } from "./data/cards.js";
const at = (level, more = {}) => Object.assign(save, { level, stars: 42, bfly: 4, streak: 5, streakTaken: 2, best: 9, safe: 2, ...more });
const cards = () => {
  SETS.forEach((s, i) =>
    s.cards.forEach((_, c) => {
      if ((i * 7 + c * 5) % 11 < 11 - i) save.cards[`${i}-${c}`] = 1 + ((i + c) % 3 === 0);
    }),
  );
};
const pop =
  (name, props, level = 12, more) =>
  () => {
    at(level, more);
    open(name, props);
  };
const inGame = (n, name, props) => () => {
  at(n);
  for (const k of ["bfly", "dispenser", "ice", "gold", "cage"]) save.seen["n" + k] = 1; // no first-time card over it
  for (const k in save.boosters) save.seen["b" + k] = 1;
  start(n);
  play.moved = true;
  if (name) open(name, props);
};
const homes = Object.fromEntries([...Array(10)].map((_, i) => [`home-${i + 1}`, () => at(i * 5 + 2 + (i % 3))]));
const games = Object.fromEntries([...Array(10)].map((_, i) => [`game-${i + 1}`, inGame(i * 5 + 5)]));
export const FRAMES = {
  "home-start": () => {},
  ...homes,
  "home-hard": () => at(9, { streakTaken: 0, streak: 0 }),
  "home-tier-3": () => at(27, { streakTaken: 9, streak: 19 }),
  "home-tier-5": () => at(47, { streakTaken: 17, streak: 34 }),
  ...games,
  "game-start": () => start(1),
  shop: () => {
    at(12);
    ui.tab = "shop";
  },
  cards: () => {
    at(12);
    cards();
    ui.tab = "coll";
  },
  chapters: pop("chapters", {}, 23),
  "card-set": () => {
    at(12);
    cards();
    open("cardset", { id: 0 });
  },
  pack: pop("pack", { tier: 3 }),
  "pack-open": () => {
    at(12);
    cards();
    save.cards["4-5"] = 1;
    open("pack", {
      tier: 3,
      cards: [
        [1, 2],
        [4, 5],
        [6, 7],
        [0, 8],
      ].map(([set, c]) => ({ set, c, id: `${set}-${c}`, r: 3 })),
    });
  },
  "level-start": pop("pre", { level: 12 }, 12),
  "level-hard": pop("pre", { level: 14 }, 14),
  "level-super": pop("pre", { level: 20 }, 20),
  safe: pop("safe"),
  pause: inGame(12, "pause"),
  "time-up": inGame(12, "timeup"),
  "no-moves": inGame(12, "nomoves"),
  sure: inGame(12, "sure", { back: "pause" }),
  "power-up": inGame(12, "powerup", { id: "magnet" }),
  "last-chance": inGame(12, "lastchance", {}),
  protected: pop("protected"),
  "new-booster": inGame(7, "news", { id: "shuffle" }),
  "new-ice": inGame(12, "news", { id: "ice" }),
  "new-dispenser": inGame(8, "news", { id: "dispenser" }),
  ad: pop("ad", {}),
  win: () => {
    at(13);
    ui.screen = "win";
    ui.props = { n: 12, gems: 10, stars: 31, bfly: 4, fresh: true, before: { stars: 11, bfly: 3 } };
  },
  settings: pop("settings"),
  languages: pop("languages"),
  privacy: pop("text", { id: "privacy" }),
  support: pop("support"),
  rate: pop("rate"),
  lives: pop("lives", {}, 12, { lives: 0, livesAt: Date.now() }),
  shields: pop("shields", {}, 12, { shields: 1 }),
  gems: pop("gems"),
  buy: pop("buy", { name: "Starter Pack", price: "$0.99" }),
  "no-ads": pop("noads"),
  "star-chest": pop("starchest"),
  "butterfly-chest": pop("bflychest", {}, 12, { bflyStep: 2 }),
  reward: pop("reward", { title: "Star Chest", art: "chest_star_l", open: "o1c", reward: starReward(0) }),
  "streak-chest": pop("streak"),
  chapter: pop("chapter", { to: 1 }),
  daily: pop("daily", {}, 12, { daily: { day: 2, last: "" } }),
  tasks: () => {
    at(12);
    save.tasks = { date: "", got: {}, claimed: [], gift: false };
    open("tasks");
  },
  wheel: pop("wheel"),
};
export function showFrame(id) {
  (FRAMES[id] || FRAMES["home-start"])();
}
