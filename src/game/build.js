/* Turns a level's settings (levels.js) into its shelves: the same settings and seed always give the same level. */
import { rng } from "../core/rng.js";
import { ITEMS } from "../data/items.js";

const groups = (() => {
  // "Drinks_G5_A2" -> its shape "Drinks_G5"
  const by = new Map();
  ITEMS.forEach((n, i) => {
    const g = n.replace(/_[AB]\d$/, "");
    if (!by.has(g)) by.set(g, []);
    by.get(g).push(i);
  });
  return [...by.values()];
})();
/** The kinds of a level. Every level deals on from where the last one stopped, so 50 levels show all 295 items.
    alike: how many kinds come as colours of the same shape (harder to tell apart). */
export function kindsFor(n, count, alike, r) {
  const out = [],
    start = (n * 37) % ITEMS.length;
  if (alike) {
    const big = groups.filter((g) => g.length >= 3);
    for (let g = (n * 11) % big.length; out.length < alike; g = (g + 7) % big.length)
      for (const i of big[g]) if (out.length < alike && !out.includes(i)) out.push(i);
  }
  const seen = new Set(out.map((i) => groups.findIndex((g) => g.includes(i))));
  for (let j = 0, i = start; out.length < count && j < ITEMS.length * 2; j++, i = (i + 13) % ITEMS.length) {
    const g = groups.findIndex((x) => x.includes(i));
    if (!seen.has(g) || j >= ITEMS.length)
      if (!out.includes(i)) {
        out.push(i);
        seen.add(g);
      }
  }
  return r.shuffle(out);
}

export function build(def) {
  const r = rng(def.seed * 7919 + def.n);
  let id = 0;
  const shelves = [];
  def.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === "s")
        shelves.push({ type: "shelf", row: y, col: x, ice: 0, layers: Array.from({ length: def.layers }, () => [null, null, null]) });
      if (ch === "d") shelves.push({ type: "single", row: y, col: x, stack: Array(def.stack || 3).fill(null) });
    }),
  );
  // the places to fill, front first: some front slots stay free, and hidden layers hold two or three
  const spots = [],
    front = [];
  shelves.forEach((sh, s) => {
    if (sh.layers) for (let i = 0; i < 3; i++) front.push([s, 0, i]);
  });
  r.shuffle(front);
  const plain = front.slice();
  const free = new Set(plain.splice(0, def.free).map(String));
  const perShelf = {};
  for (const f of front)
    if (!free.has(String(f))) {
      spots.push([0, f]);
      perShelf[f[0]] = 1;
    }
  // no shelf starts empty with goods behind it
  shelves.forEach((sh, s) => {
    if (sh.stack) sh.stack.forEach((_, d) => spots.push([d * 0.8 + 0.2, [s, d, 0]]));
    else
      for (let d = 1; d < sh.layers.length; d++) {
        const n = r() < def.dense ? 3 : 2,
          order = r.shuffle([0, 1, 2]);
        for (let i = 0; i < n; i++) spots.push([d, [s, d, order[i]]]);
      }
  });
  while (spots.length % 3) {
    // threes only: drop a hidden one from a full layer
    const j = spots.findIndex(
      ([d, [s, dd]]) => dd > 0 && shelves[s].layers && spots.filter(([, p]) => p[0] === s && p[1] === dd).length === 3,
    );
    if (j >= 0) spots.splice(j, 1);
    else
      spots.splice(
        spots.findIndex(([d]) => d === 0),
        1,
      );
  }
  const triples = spots.length / 3,
    kinds = kindsFor(def.n, Math.min(def.kinds, triples), def.alike || 0, r);
  // threes of a kind lie at about the same depth; "spread" pulls them apart
  const seq = [];
  for (let t = 0; t < triples; t++) for (let j = 0; j < 3; j++) seq.push([t + r() * def.spread * triples, kinds[t % kinds.length]]);
  seq.sort((a, b) => a[0] - b[0]);
  spots.sort((a, b) => a[0] - b[0]);
  const put = ([s, d, i], c) => {
    const sh = shelves[s];
    if (sh.stack) sh.stack[d] = c;
    else sh.layers[d][i] = c;
  };
  spots.forEach(([, p], n) => put(p, { id: ++id, k: seq[n][1] }));
  // no layer starts as three of a kind
  const layers = shelves.flatMap((sh) => sh.layers || []);
  const three = (l) => l[0] && l[1] && l[2] && l[0].k === l[1].k && l[1].k === l[2].k;
  for (let guard = 0; guard < 200; guard++) {
    const bad = layers.find(three);
    if (!bad) break;
    const other = layers[r.int(layers.length)],
      i = r.int(3),
      j = r.int(3);
    if (other !== bad && other[j] && other[j].k !== bad[i].k) [bad[i].k, other[j].k] = [other[j].k, bad[i].k];
  }
  // blockers
  const full = shelves.filter((sh) => sh.layers);
  const iced = r.shuffle(full.slice()).slice(0, (def.ice || []).length);
  iced.forEach((sh, n) => {
    sh.ice = def.ice[n];
  });
  const cells = (d0) =>
    r.shuffle(
      full
        .filter((sh) => !sh.ice)
        .flatMap((sh) =>
          sh.layers
            .slice(0, d0)
            .flat()
            .filter((c) => c && !c.cage && !c.bfly),
        ),
    );
  cells(2)
    .slice(0, def.bfly || 0)
    .forEach((c) => {
      c.bfly = 1;
    });
  cells(1)
    .slice(0, (def.cage || []).length)
    .forEach((c, n) => {
      c.cage = def.cage[n];
    });
  // golden hourglasses take a free place in a hidden layer
  const gaps = r.shuffle(full.flatMap((sh) => sh.layers.slice(1).flatMap((l) => l.map((c, i) => (c ? null : [l, i])).filter(Boolean))));
  gaps.slice(0, def.gold || 0).forEach(([l, i]) => {
    l[i] = { id: ++id, k: -1, gold: 1 };
  });
  return { ...def, shelves };
}
