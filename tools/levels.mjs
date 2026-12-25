/* Makes and checks the 50 levels. "node tools/levels.mjs" plays every level many times with a careful robot and fails if one cannot be
   won; "--write" picks the seeds and times again and writes src/game/levels.js. */
import { writeFileSync } from "node:fs";
import { build } from "../src/game/build.js";
import { Engine } from "../src/game/engine.js";
import { rng } from "../src/core/rng.js";
import { ITEMS } from "../src/data/items.js";

const TRIES = 12;
function play(def, seed) {
  const e = new Engine(build(def)),
    r = rng(seed);
  let moves = 0,
    low = 99;
  while (!e.won()) {
    const m = e.suggest(r);
    if (!m) return { won: false, moves, stuck: e.stuck() };
    const ev = m.length === 2 ? e.tap(...m) : e.move(...m);
    if (!ev) return { won: false, moves, bug: m };
    low = Math.min(low, e.holes().length);
    if (++moves > 900) return { won: false, moves, loop: true };
  }
  return { won: true, moves, low };
}
const check = (def) => {
  const runs = Array.from({ length: TRIES }, (_, i) => play(def, i + 1));
  const w = runs.filter((x) => x.won);
  return { wins: w.length / TRIES, moves: w.length ? w.reduce((n, x) => n + x.moves, 0) / w.length : 0, runs };
};

const LAYOUTS = [
  ["sss"],
  ["sss", ".s."],
  ["sss", "sss"],
  ["sss", "s.s", "sss"],
  ["sss", "sss", "s.s"],
  ["sss", "sds", "sss"],
  ["sss", "sss", "sss"],
  ["sss", "s.s", "s.s", "sss"],
  ["sss", "sds", "s.s", "sss"],
  ["sss", "sss", "sss", "s.s"],
  ["sss", "sds", "sss", "sss"],
  ["sss", "s.s", "sds", "s.s", "sss"],
  ["sss", "sss", "sds", "s.s", ".s."],
  ["sss", "sss", "sss", "sss"],
  ["sss", "sds", "sss", "sds", "sss"],
  ["sss", "sss", "sds", "sss", "sss"],
  ["sss", "sss", "sss", "sss", "sss"],
];
function plan(n) {
  const c = n % 5,
    t = (n - 1) / 49; // t: 0 at level 1, 1 at level 50
  const diff = n >= 10 && c === 0 ? "super" : n >= 9 && c === 4 ? "hard" : "normal";
  const bump = diff === "super" ? 2 : diff === "hard" ? 1 : 0;
  let l = Math.min(LAYOUTS.length - 1, Math.round(1.5 + t * 12) + bump);
  if (n === 1) l = 0;
  if (n === 2) l = 1;
  if (n === 3) l = 2;
  if (n === 8) l = 5;
  const rows = LAYOUTS[l],
    shelves = rows.join("").split("s").length - 1;
  const def = { n, diff, rows, layers: n < 3 ? 1 : n < 7 ? 2 : n < 24 ? 2 + (bump ? 1 : 0) : 3 + (bump === 2 && n > 34 ? 1 : 0) };
  def.free = n === 1 ? 3 : n === 2 ? 3 : Math.max(4, Math.round(shelves * (0.62 - t * 0.12)));
  def.dense = 0.45 + t * 0.25;
  def.spread = n < 4 ? 0.25 : 0.3 + t * 0.28 + bump * 0.05;
  def.kinds = Math.min(26, Math.round(3 + n * 0.55 + bump * 2));
  if (n === 1) def.kinds = 2;
  if (bump) def.alike = 3 * bump + (n > 25 ? 3 : 0);
  if (n >= 6 && n % 3 === 0) def.bfly = Math.min(6, 2 + Math.floor(n / 10));
  if (n >= 11 && n % 4 !== 1) def.ice = [[1], [1, 2], [2, 3], [1, 3, 4], [2, 3, 4]][Math.min(4, Math.floor((n - 11) / 8) + (bump ? 1 : 0))];
  if (n >= 14 && n % 2 === 0) def.gold = 1 + Math.floor(n / 25);
  if (n >= 21 && n % 4 !== 2) def.cage = n < 35 ? [1, 2] : [1, 2, 3];
  if (n % 10 === 7 && n > 10) def.noTimer = true;
  for (const k of ["dense", "spread"]) def[k] = +def[k].toFixed(2);
  return def;
}
let levels;
if (process.argv.includes("--write")) {
  levels = [];
  for (let n = 1; n <= 50; n++) {
    let def = plan(n),
      best = null;
    for (let seed = 1; seed <= 60; seed++) {
      const d = { ...def, seed },
        k = check(d);
      if (!best || k.wins > best.k.wins) best = { d, k };
      if (k.wins === 1) break;
    }
    const d = best.d,
      pace = { normal: 4.2, hard: 3.6, super: 3.1 }[d.diff];
    if (!d.noTimer) d.time = Math.max(60, Math.round((25 + best.k.moves * pace) / 15) * 15);
    levels.push(d);
  }
  writeFileSync(
    new URL("../src/game/levels.js", import.meta.url),
    `/* The 50 levels, written by "node tools/levels.mjs --write". rows: s a shelf, d a dispenser, . a gap; layers: how deep a shelf is; free: empty
   front slots; kinds: different items (alike: colours of one shape); spread: how far apart a three lies; bfly, ice, gold, cage: the
   blockers (build.js); time: seconds, or noTimer. */
export const LEVELS = [\n${levels.map((d) => "  " + JSON.stringify(d)).join(",\n")},\n];\n`,
  );
} else levels = (await import("../src/game/levels.js")).LEVELS;

let bad = 0;
const used = new Set();
for (const d of levels) {
  const k = check(d),
    b = build(d),
    items = new Engine(b).total,
    f = k.runs.find((x) => !x.won);
  for (const { c } of new Engine(b).cells()) used.add(c.k);
  const ok = k.wins >= 0.75;
  if (!ok) bad++;
  console.log(
    `${ok ? "ok " : "BAD"} ${String(d.n).padStart(2)} ${d.diff.padEnd(6)} shelves ${b.shelves.length} items ${String(items).padStart(3)} kinds ${d.kinds} moves ${k.moves.toFixed(0).padStart(3)} time ${d.time || "none"} robot wins ${(k.wins * 100).toFixed(0)}%${f ? " " + JSON.stringify(f) : ""}`,
  );
}
used.delete(-1);
console.log(`${used.size} of ${ITEMS.length} items used`);
process.exit(bad ? 1 : 0);
