/* The rules, without a screen: goods-sort. Three slots a shelf; three of a kind on one shelf clear; an empty shelf brings its next
   layer forward; clear everything to win. Every change returns events ({type, ...}) for the board to animate.

   A cell is null or { id, k (kind: an index in ITEMS), bfly, cage, gold }:
   - bfly: butterflies cover the item; tap to collect them and see it
   - cage: the item cannot move until this many matches are made
   - gold: a golden hourglass (no kind); tap for extra time
   A shelf is { type: "shelf", row, col, ice, layers: [[c,c,c], ...] } front layer first, or { type: "single", row, col, stack: [c, ...] }
   a dispenser that gives one item at a time and takes none. ice: the matches needed before the shelf thaws. */
export class Engine {
  constructor(level) {
    this.shelves = level.shelves.map((s) => ({
      ...s,
      layers: s.layers && s.layers.map((l) => l.map((c) => c && { ...c })),
      stack: s.stack && s.stack.map((c) => ({ ...c })),
    }));
    // a shelf whose front layer is empty starts with its next layer in front
    for (const sh of this.shelves) while (!sh.stack && sh.layers.length > 1 && sh.layers[0].every((c) => !c)) sh.layers.shift();
    this.total = this.count();
    this.matches = 0;
  }
  *cells() {
    for (let s = 0; s < this.shelves.length; s++) {
      const sh = this.shelves[s];
      if (sh.stack) for (let d = 0; d < sh.stack.length; d++) yield { s, d, i: 0, c: sh.stack[d], front: d === 0 };
      else
        for (let d = 0; d < sh.layers.length; d++)
          for (let i = 0; i < 3; i++) if (sh.layers[d][i]) yield { s, d, i, c: sh.layers[d][i], front: d === 0 };
    }
  }
  count() {
    let n = 0;
    for (const { c } of this.cells()) if (!c.gold) n++;
    return n;
  }
  at(s, i) {
    const sh = this.shelves[s];
    return sh.stack ? (i === 0 ? sh.stack[0] || null : null) : sh.layers[0][i];
  }
  canTake(s, i) {
    const c = this.at(s, i);
    return !!c && !c.bfly && !c.gold && !c.cage && !this.shelves[s].ice;
  }
  canPut(s, i) {
    const sh = this.shelves[s];
    return !sh.stack && !sh.ice && !sh.layers[0][i];
  }
  holes() {
    const out = [];
    this.shelves.forEach((sh, s) => {
      if (!sh.stack && !sh.ice) for (let i = 0; i < 3; i++) if (!sh.layers[0][i]) out.push([s, i]);
    });
    return out;
  }

  move(s, i, s2, i2) {
    if (!this.canTake(s, i) || !this.canPut(s2, i2)) return null;
    const from = this.shelves[s],
      c = this.at(s, i),
      ev = [];
    if (from.stack) {
      from.stack.shift();
      ev.push({ type: "dispense", s });
    } else from.layers[0][i] = null;
    this.shelves[s2].layers[0][i2] = c;
    this.settle([s, s2], ev);
    return ev;
  }
  /** tap a covered item, or a golden hourglass */
  tap(s, i) {
    const c = this.at(s, i),
      sh = this.shelves[s];
    if (!c || sh.ice) return null;
    if (c.bfly) {
      delete c.bfly;
      const ev = [{ type: "butterfly", c, s, i }];
      this.settle([s], ev);
      return ev;
    }
    if (c.gold) {
      sh.layers[0][i] = null;
      const ev = [{ type: "gold", c, s, i }];
      this.settle([s], ev);
      return ev;
    }
    return null;
  }
  settle(list, ev) {
    for (const s of new Set(list)) {
      const sh = this.shelves[s];
      if (sh.stack) continue;
      for (;;) {
        const f = sh.layers[0];
        if (!sh.ice && f.every((c) => c && !c.bfly && !c.gold && !c.cage) && f[0].k === f[1].k && f[1].k === f[2].k) {
          sh.layers[0] = [null, null, null];
          this.matches++;
          ev.push({ type: "match", s, cells: f, k: f[0].k });
          this.thaw(ev);
        }
        if (sh.layers.length > 1 && sh.layers[0].every((c) => !c)) {
          sh.layers.shift();
          ev.push({ type: "reveal", s });
          continue;
        }
        break;
      }
    }
  }
  thaw(ev) {
    this.shelves.forEach((sh, s) => {
      if (sh.ice) {
        sh.ice--;
        ev.push({ type: "ice", s, left: sh.ice });
        if (!sh.ice) this.settle([s], ev);
      }
    });
    const open = new Set();
    for (const { s, i, d, c } of this.cells())
      if (c.cage && d === 0 && !this.shelves[s].ice) {
        c.cage--;
        ev.push({ type: "cage", s, i, c, left: c.cage });
        if (!c.cage) {
          delete c.cage;
          open.add(s);
        }
      }
    if (open.size) this.settle([...open], ev);
  }
  won() {
    return this.count() === 0;
  }

  /** Items the player can use now, by kind. */
  open() {
    const by = new Map();
    for (const { s, i, c, front } of this.cells())
      if (front && !c.gold && !c.cage && !this.shelves[s].ice) {
        if (!by.has(c.k)) by.set(c.k, []);
        by.get(c.k).push([s, i, c]);
      }
    return by;
  }
  /** Out of moves. With one free slot any order of the open items can be reached, so three open items of a kind can always be brought
      together; without such three, three free slots empty a shelf that has more behind it; a dispenser needs one free slot. */
  stuck() {
    if (this.won()) return false;
    for (const { s, c, front } of this.cells()) if (front && (c.bfly || c.gold) && !this.shelves[s].ice) return false;
    const holes = this.holes().length;
    if (!holes) return true;
    for (const l of this.open().values()) if (l.length >= 3) return false;
    if (this.shelves.some((sh) => sh.stack && sh.stack.length)) return false;
    return !(
      holes >= 3 && this.shelves.some((sh) => !sh.stack && !sh.ice && sh.layers.length > 1 && !sh.layers[0].some((c) => c && c.cage))
    );
  }

  /* ---- Boosters ---- */
  removeCell(ref) {
    const sh = this.shelves[ref.s];
    if (sh.stack) sh.stack.splice(sh.stack.indexOf(ref.c), 1);
    else
      for (const l of sh.layers) {
        const i = l.indexOf(ref.c);
        if (i >= 0) l[i] = null;
      }
  }
  tidy(ev) {
    const all = [];
    this.shelves.forEach((sh, s) => {
      all.push(s);
      if (!sh.stack) for (let d = sh.layers.length - 1; d > 0; d--) if (sh.layers[d].every((c) => !c)) sh.layers.splice(d, 1);
    });
    this.settle(all, ev);
  }
  kindsByReach() {
    const by = new Map();
    for (const r of this.cells())
      if (!r.c.gold) {
        if (!by.has(r.c.k)) by.set(r.c.k, []);
        by.get(r.c.k).push(r);
      }
    const reach = (r) => (r.front ? 0 : 1 + r.d) + (this.shelves[r.s].ice ? 2 : 0) + (r.c.cage ? 1 : 0);
    const list = [...by.values()].map((l) => l.sort((a, b) => reach(a) - reach(b)).slice(0, 3)).filter((l) => l.length === 3);
    return list.sort((a, b) => a.reduce((n, r) => n + reach(r), 0) - b.reduce((n, r) => n + reach(r), 0));
  }
  /** Magnet: take three of a kind off the board; the super magnet does it for three kinds. */
  magnet(kinds = 1) {
    const ev = [];
    for (const refs of this.kindsByReach().slice(0, kinds)) {
      refs.forEach((r) => this.removeCell(r));
      this.matches++;
      ev.push({ type: "pull", cells: refs.map((r) => r.c), k: refs[0].c.k });
      this.thaw(ev);
    }
    this.tidy(ev);
    return ev;
  }
  /** Magic wand: nine items of three kinds become one kind. */
  wand() {
    const groups = this.kindsByReach().slice(0, 3);
    if (groups.length < 2) return null;
    const k = groups[0][0].c.k,
      cells = groups.flat().map((r) => r.c);
    cells.forEach((c) => {
      c.k = k;
    });
    const ev = [{ type: "wand", cells, k }];
    this.tidy(ev);
    return ev;
  }
  /** An ad takes the ice off a shelf. */
  melt(s) {
    const ev = [{ type: "ice", s, left: 0 }];
    this.shelves[s].ice = 0;
    this.settle([s], ev);
    return ev;
  }
  /** Shuffle: the items change places. If the board was full, three of a kind land together. They can uncover a full shelf, so it
      goes on until there is a next move. */
  shuffle(random = Math.random) {
    const ev = [];
    for (let i = 0; i < 20 && (!i || this.stuck()); i++) ev.push(...this.mix(random));
    return ev;
  }
  mix(random) {
    const refs = [...this.cells()].filter((r) => !r.c.gold),
      kinds = refs.map((r) => r.c.k),
      full = !this.holes().length;
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    refs.forEach((r, n) => {
      r.c.k = kinds[n];
    });
    // bring three of the most open kind to the front
    const target = this.shelves.findIndex((sh) => !sh.stack && !sh.ice && sh.layers[0].every((c) => c && !c.cage && !c.gold && !c.bfly));
    const best = this.kindsByReach()[0];
    const spots =
      full && target >= 0
        ? this.shelves[target].layers[0]
        : refs
            .filter((r) => r.front && !r.c.cage && !this.shelves[r.s].ice)
            .map((r) => r.c)
            .slice(0, 3);
    if (best && spots.length === 3) {
      const k = best[0].c.k;
      for (const c of spots)
        if (c.k !== k) {
          const other = refs.find((r) => r.c.k === k && !spots.includes(r.c));
          if (other) {
            other.c.k = c.k;
            c.k = k;
          }
        }
    }
    const ev = [{ type: "shuffle" }];
    this.tidy(ev);
    return ev;
  }

  /** A good next move [s, i, s2, i2], or a tap [s, i]: the hint, and how the levels are checked (tools/levels.mjs). */
  suggest(random = () => 0) {
    for (const { s, i, c, front } of this.cells()) if (front && (c.bfly || c.gold) && !this.shelves[s].ice) return [s, i];
    const holes = this.holes();
    if (!holes.length) return null;
    const opts = [];
    for (const [k, list] of this.open()) {
      if (list.length < 3) continue;
      this.shelves.forEach((sh, t) => {
        if (sh.stack || sh.ice || sh.layers[0].some((c) => c && c.cage)) return;
        const f = sh.layers[0],
          have = f.filter((c) => c && c.k === k).length,
          others = f.filter((c) => c && c.k !== k).length;
        const cost = 3 - have + others * 1.2 - (sh.layers.length > 1 ? 0.4 : 0) + random() * 0.8;
        const hole = f.findIndex((c) => !c);
        if (hole >= 0) {
          const src = list.filter(([s]) => s !== t).sort((a, b) => this.at2(a[0]) - this.at2(b[0]))[0];
          if (src) opts.push([cost, [src[0], src[1], t, hole]]);
        } else {
          const i = f.findIndex((c) => c.k !== k),
            out = holes.find(([s]) => s !== t);
          if (out && i >= 0) opts.push([cost, [t, i, ...out]]);
        }
      });
    }
    if (!opts.length) {
      this.shelves.forEach((sh, t) => {
        if (sh.stack) {
          if (sh.stack.length && !sh.stack[0].cage) opts.push([1.5 + random() * 2, [t, 0, ...this.bestHole(holes, sh.stack[0].k)]]);
        } else if (!sh.ice && sh.layers.length > 1 && !sh.layers[0].some((c) => c && c.cage)) {
          const n = sh.layers[0].filter(Boolean).length,
            away = holes.filter(([s]) => s !== t);
          if (n && away.length >= n) {
            const i = sh.layers[0].findIndex(Boolean);
            opts.push([n + random(), [t, i, ...this.bestHole(away, sh.layers[0][i].k)]]);
          }
        }
      });
    }
    // every shelf with more behind it is full and the free slots are spread out: gather them on one
    if (!opts.length) return null;
    return opts.sort((a, b) => a[0] - b[0])[0][1];
  }
  at2(s) {
    const sh = this.shelves[s];
    return sh.stack ? 0 : sh.layers[0].filter(Boolean).length;
  }
  bestHole(holes, k) {
    // next to its own kind, else on a shelf with nothing behind it
    const score = ([s]) => {
      const sh = this.shelves[s];
      return sh.layers[0].filter((c) => c && c.k === k).length * 3 - (sh.layers.length > 1 ? 1 : 0);
    };
    return [...holes].sort((a, b) => score(b) - score(a))[0];
  }
}
