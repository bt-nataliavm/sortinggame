/* Plays every level at random, boosters included, and checks that the rules hold: items stay in threes, no finished three is left on a
   shelf, an empty shelf shows its next layer, and a shuffle always frees a stuck board. */
import { Engine } from "../src/game/engine.js";
import { build } from "../src/game/build.js";
import { LEVELS } from "../src/game/levels.js";
let stuck = 0,
  still = 0,
  bad = {},
  wins = 0,
  never = 0,
  runs = 0,
  hist = {};
const note = (k, x) => {
  bad[k] = (bad[k] || 0) + 1;
  hist[k] ||= x;
};
const t0 = Date.now();
for (let r = 0; Date.now() - t0 < 8000; r++)
  for (const def of LEVELS) {
    const E = new Engine(build(def));
    runs++;
    let sh = 0,
      i = 0;
    while (!E.won() && i++ < 700) {
      if (E.stuck()) {
        stuck++;
        sh++;
        E.shuffle();
        if (E.stuck() && !E.won()) {
          still++;
          hist.still ||= def.n;
          if (sh > 30) {
            never++;
            hist.never ||= def.n;
            break;
          }
        }
        continue;
      }
      const x = Math.random();
      if (x < 0.012) E.magnet(1);
      else if (x < 0.02) E.wand();
      else if (x < 0.024) E.magnet(3);
      else {
        const m = x < 0.5 && E.suggest(Math.random);
        if (m) m.length > 2 ? E.move(...m) || note("suggested move refused", def.n) : E.tap(...m) || note("tap refused", def.n);
        else {
          const from = [...E.cells()].filter((c) => c.front);
          const f = from[Math.floor(Math.random() * from.length)],
            h = E.holes(),
            t = h[Math.floor(Math.random() * h.length)];
          if (f) E.tap(f.s, f.i) || (t && E.move(f.s, f.i, ...t));
          if (!m && x < 0.5 && !E.stuck() && !E.won()) note("no hint though not stuck", def.n);
        }
      }
      const by = {};
      let ids = new Set(),
        n = 0;
      for (const { c } of E.cells()) {
        if (ids.has(c.id)) note("dup id", def.n);
        ids.add(c.id);
        if (!c.gold) by[c.k] = (by[c.k] || 0) + 1;
      }
      if (Object.values(by).some((v) => v % 3)) note("not in threes", def.n);
      for (const sh of E.shelves)
        if (!sh.stack && !sh.ice) {
          const f = sh.layers[0];
          if (f.every((c) => c && !c.bfly && !c.gold && !c.cage) && f[0].k === f[1].k && f[1].k === f[2].k)
            note("three left on a shelf", def.n);
          if (sh.layers.length > 1 && f.every((c) => !c)) note("empty front not revealed", def.n);
        }
    }
    if (E.won()) wins++;
    else note("not finished", def.n);
  }
const wrong = still || never || Object.keys(bad).length;
console.log(`${runs} random games, ${wins} finished, ${stuck} shuffles`, wrong ? { still, bad, firstLevel: hist } : "ok");
if (wrong) process.exit(1);
