/* What the player can be given: { gems, lives, shields, infinite (minutes of endless lives), pack (1-5: a card pack), <booster>: n }. */
import { config } from "./config.js";
import { save, change } from "./save.js";
import { SETS, rarity } from "../data/cards.js";
export const ART = {
  gems: "gem",
  lives: "heart_pop",
  shields: "shield_pop",
  infinite: "heart_pop",
  ...Object.fromEntries(Object.entries(config.boosters).map(([k, b]) => [k, b.art])),
};
export const NAMES = {
  gems: "Gems",
  lives: "Lives",
  shields: "Shields",
  infinite: "Endless lives",
  pack: "Card pack",
  magnet: "Magnet",
  hourglass: "Hourglass",
  shuffle: "Shuffle",
  wand: "Magic Wand",
  super: "Super Magnet",
  alarm: "Alarm Clock",
};
export const PACKS = ["", "Snowy Pack", "Frosty Pack", "Merry Pack", "Magic Pack", "Golden Pack"];
export const parts = (r, times = 1) =>
  Object.entries(r).map(([id, n]) => ({
    id,
    n,
    art: id === "pack" ? `pack${n}` : ART[id],
    label: id === "infinite" ? `${n * times}m` : id === "pack" ? `x${times}` : `x${n * times}`,
    name: id === "pack" ? PACKS[n] : NAMES[id],
  }));
export function drawPack(tier) {
  // tier + 1 cards; better packs find rarer cards, and at least one of the pack's rarity
  const all = SETS.flatMap((s) => s.cards.map((name, c) => ({ set: s.id, c, name, r: rarity(s.id, c), id: `${s.id}-${c}` }))),
    out = [];
  for (let i = 0; i <= tier; i++) {
    const pool = all.filter((x) => !out.includes(x) && (i === 0 ? x.r === tier : x.r <= tier + 1));
    const w = pool.map((x) => (save.cards[x.id] ? 1 : 2.2) / x.r);
    let t = Math.random() * w.reduce((a, b) => a + b, 0);
    out.push(pool[w.findIndex((v) => (t -= v) <= 0)] || pool[0]);
  }
  return out.reverse();
}
/** Put a reward in the save. A pack waits in save.packs until the player opens it (popups/flow.js). */
export function give(r) {
  change((s) => {
    for (const [id, n] of Object.entries(r)) {
      if (id === "gems") s.gems += n;
      else if (id === "lives") s.lives = Math.max(s.lives, Math.min(config.lives.max, s.lives + n));
      else if (id === "shields") s.shields = Math.max(s.shields, Math.min(config.shields.max, s.shields + n));
      else if (id === "infinite") s.infinite = Math.max(Date.now(), s.infinite) + n * 60000;
      else if (id === "pack") s.packs.push(n);
      else s.boosters[id] += n;
    }
  });
}
const tiers = ["Purple", "Royal", "Red", "Green", "Rainbow"],
  metals = ["Wooden", "Silver", "Golden", "Crowned"];
/** the 20 streak chests, from the bottom of the ladder */
export const STREAK = tiers.flatMap((t, i) =>
  metals.map((m, j) => {
    const n = i * 4 + j,
      r = { gems: 10 + n * 5 },
      b = ["magnet", "hourglass", "shuffle", "wand", "super", "alarm"];
    r[b[n % 6]] = 1 + Math.floor(n / 7);
    if (n % 2) r.pack = 1 + Math.floor(n / 4.1);
    if (n % 4 === 3) r.infinite = 15 * (i + 1);
    return { name: `${m} ${t} Chest`, art: `c${i + 1}${"abcd"[j]}`, open: `o${i + 1}${"abcd"[j]}`, reward: r };
  }),
);
export const DAILY = [
  { gems: 10 },
  { magnet: 1 },
  { hourglass: 1, gems: 5 },
  { pack: 1 },
  { shuffle: 1, gems: 10 },
  { infinite: 15 },
  { gems: 50, super: 1, pack: 2 },
];
export const MILESTONES = { 8: { gems: 30, alarm: 1 }, 15: { gems: 50, wand: 1 }, 22: { gems: 80, super: 2 }, 30: { gems: 150, pack: 5 } };
export const BFLY = [
  { gems: 10, alarm: 1 },
  { infinite: 15, pack: 1 },
  { hourglass: 1, magnet: 1, gems: 20 },
  { pack: 2, wand: 1 },
  { infinite: 30, super: 1, gems: 30 },
  { gems: 60, pack: 4, wand: 2 },
];
export const starReward = (n) =>
  [
    { gems: 20, magnet: 1, pack: 1 },
    { gems: 25, shuffle: 1, alarm: 1 },
    { gems: 30, wand: 1, pack: 2 },
    { gems: 35, super: 1, infinite: 15 },
  ][n % 4];
/** the wheel's sectors, clockwise from the top */
export const WHEEL = [
  { gems: 10 },
  { magnet: 1 },
  { gems: 30 },
  { hourglass: 1 },
  { pack: 2 },
  { shuffle: 1 },
  { gems: 100 },
  { alarm: 1 },
];
