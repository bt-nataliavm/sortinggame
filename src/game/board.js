/* The shelves on screen: draws an Engine, lets the player drag or tap items, and plays every event as an animation. */
import { toStage } from "../core/stage.js";
import { spriteStyle } from "../ui/sprite.js";
import { sound, buzz } from "../core/sound.js";
import * as vfx from "./vfx.js";
import { still } from "../core/save.js";
import { TOPS } from "../data/items.js";

const COL = [4.6, 134.6, 264.6],
  ROW = 84,
  W = 124.4,
  IW = 38.4,
  IH = 75,
  FLOOR = 69;
const el = (cls, parent, html = "") => {
  const d = document.createElement("div");
  d.className = cls;
  d.innerHTML = html;
  parent.append(d);
  return d;
};
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const anim = (n, frames, o) => n.animate(frames, calm.matches ? { ...o, duration: 1, delay: 0 } : { fill: "both", ...o });

export class Board {
  constructor(root, engine, { chapter, onEvents, onAd, locked }) {
    Object.assign(this, { root, engine, onEvents, onAd, locked, els: new Map(), sel: null, drag: null });
    root.innerHTML = "";
    this.wrap = el("b-wrap", root);
    this.shelves = engine.shelves.map((sh, s) => {
      const d = el(`b-shelf ${sh.stack ? "b-single" : ""}`, this.wrap);
      d.style.backgroundImage = `url(art/ui/slot${chapter + 1}.webp)`;
      if (sh.stack) d.count = el("b-count", this.wrap, "<b></b>");
      if (sh.ice) {
        d.ice = el(
          "b-ice",
          this.wrap,
          `<img alt=""><b class="t-extrabold-14"></b><button aria-label="Remove the ice with an ad"><img src="art/ui/ads.webp" alt=""></button>`,
        );
        d.ice.querySelector("button").onclick = (e) => {
          e.stopPropagation();
          this.onAd(s);
        };
      }
      return d;
    });
    this.rows = Math.max(...engine.shelves.map((s) => s.row)) + 1;
    this.layout();
    this.sync(true);
    root.onpointerdown = (e) => this.down(e);
    root.onpointermove = (e) => this.moveTo(e);
    root.onpointerup = root.onpointercancel = (e) => this.up(e);
  }
  layout() {
    const h = this.root.offsetHeight,
      need = this.rows * ROW;
    this.k = Math.min(1, h / need);
    this.x0 = (393 - 393 * this.k) / 2;
    this.y0 = Math.max(0, (h - need * this.k) * 0.42);
    this.wrap.style.transform = `translate(${this.x0}px,${this.y0}px) scale(${this.k})`;
    this.shelves.forEach((d, s) => {
      const { x, y } = this.shelfAt(s),
        sh = this.engine.shelves[s];
      d.style.transform = `translate(${sh.stack ? x : x - 2.8}px,${y}px)`;
      if (d.count) d.count.style.transform = `translate(${x}px,${y + 68}px)`;
      if (d.ice) d.ice.style.transform = `translate(${x - 2}px,${y + 6}px)`;
    });
  }
  shelfAt(s) {
    const sh = this.engine.shelves[s];
    return { x: COL[sh.col] + (sh.stack ? 22 : 0), y: sh.row * ROW };
  }
  place(s, d, i) {
    const sh = this.engine.shelves[s],
      { x, y } = this.shelfAt(s),
      back = Math.min(1, d);
    return { x: sh.stack ? x + 21 : x + 4.6 + i * IW, y: y + FLOOR - IH - back * 5, d };
  }
  /** the middle of an item, in stage points */
  center(s, i, k) {
    const p = this.place(s, 0, i),
      top = k >= 0 ? TOPS[k] : 0.4;
    return this.toRoot(p.x + IW / 2, p.y + IH * (0.5 + top / 2));
  }
  toRoot(x, y) {
    return [this.x0 + x * this.k, this.root.offsetTop + this.y0 + y * this.k];
  }
  make(c) {
    const n = el("b-item", this.wrap);
    n.inner = el("b-in", n);
    if (c.gold) n.inner.innerHTML = `<img class="b-gold" src="art/ui/gtimer.webp" alt="">`;
    else {
      n.spr = el("b-spr", n.inner);
      n.spr.style.cssText = spriteStyle(c.k, IW);
      n.k = c.k;
    }
    if (c.cage) n.cage = el("b-cage", n.inner, `<img src="art/ui/cage1.webp" alt=""><b class="t-extrabold-14">${c.cage}</b>`);
    if (c.bfly) n.bfly = el("b-bfly", n.inner, `<img src="art/ui/bfly_cluster.webp" alt="">`);
    return n;
  }
  /** Bring the picture in line with the engine: every cell has its element, at its place. */
  sync(first = false) {
    const seen = new Set();
    for (const { s, d, i, c } of this.engine.cells()) {
      seen.add(c.id);
      let n = this.els.get(c.id);
      const p = this.place(s, d, i);
      if (!n) {
        n = this.make(c);
        this.els.set(c.id, n);
        n.classList.add("b-new");
      }
      if (n.spr && n.k !== c.k) {
        n.spr.style.cssText = spriteStyle(c.k, IW);
        n.k = c.k;
      }
      if (n.d !== undefined && n.d > 0 && d === 0) {
        anim(
          n.inner,
          [{ transform: "scale(.9) translateY(-4px)" }, { transform: "scale(1.09) translateY(-5px)", offset: 0.55 }, { transform: "none" }],
          { duration: 340, delay: i * 40, easing: "ease-out", fill: "none" },
        );
      }
      n.d = d;
      n.where = [s, i];
      n.className = `b-item d${Math.min(2, d)}${this.sel && this.sel.c === c ? " up" : ""}`;
      if (!(this.drag && this.drag.n === n)) this.put(n, p.x, p.y);
      n.style.zIndex = this.drag && this.drag.n === n ? 9 : d ? 1 : 3;
      if (first && !still && d < 2)
        anim(
          n.inner,
          [
            { transform: "translateY(-26px) scale(.7)", opacity: 0 },
            { transform: "translateY(2px) scale(1.05)", opacity: 1, offset: 0.7 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 380, delay: 120 + s * 45 + i * 25, easing: "ease-out", fill: "backwards" },
        );
    }
    for (const [id, n] of this.els)
      if (!seen.has(id)) {
        this.els.delete(id);
        n.remove();
      }
    this.engine.shelves.forEach((sh, s) => {
      const d = this.shelves[s];
      if (d.count) {
        d.count.firstChild.textContent = sh.stack.length;
        d.classList.toggle("empty", !sh.stack.length);
        d.count.classList.toggle("empty", !sh.stack.length);
      }
      if (d.ice) {
        if (sh.ice) {
          d.ice.firstChild.src = `art/ui/ice${Math.min(4, sh.ice)}.webp`;
          d.ice.children[1].textContent = sh.ice;
        } else {
          d.ice.remove();
          d.ice = null;
        }
      }
    });
  }
  put(n, x, y) {
    n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  hit(e) {
    const q = toStage(this.root, e.clientX, e.clientY),
      x = (q.x - this.x0) / this.k,
      y = (q.y - this.y0) / this.k;
    let best = null;
    this.engine.shelves.forEach((sh, s) => {
      const p = this.shelfAt(s),
        w = sh.stack ? 80 : W,
        dx = Math.max(0, p.x - x, x - p.x - w),
        dy = Math.max(0, p.y - y, y - p.y - ROW),
        d = Math.hypot(dx, dy);
      if (d < 26 && (!best || d < best.d)) best = { s, d, i: sh.stack ? 0 : Math.max(0, Math.min(2, Math.floor((x - p.x - 4.6) / IW))) };
    });
    return { x, y, cell: best };
  }
  holeNear(s, i) {
    return [i, i - 1, i + 1, i - 2, i + 2].find((j) => j >= 0 && j < 3 && this.engine.canPut(s, j));
  }
  down(e) {
    if (this.locked() || this.drag || e.button) return;
    const { x, y, cell } = this.hit(e);
    if (!cell) return this.unselect();
    const { s, i } = cell,
      E = this.engine,
      c = E.at(s, i);
    if (c && (c.bfly || c.gold) && !E.shelves[s].ice) {
      this.unselect();
      return this.act(E.tap(s, i));
    }
    if (this.sel && this.sel.c !== c) {
      const j = this.holeNear(s, i);
      if (!(c && E.canTake(s, i)) && j !== undefined) return this.doMove(this.sel.s, this.sel.i, s, j);
    }
    if (c && E.canTake(s, i)) {
      const again = this.sel && this.sel.c === c;
      this.unselect();
      const n = this.els.get(c.id);
      if (!n) return;
      this.sel = { s, i, c };
      this.drag = { n, x, y, moved: false, again, id: e.pointerId };
      n.className = "b-item d0 up";
      n.style.zIndex = 9;
      try {
        this.root.setPointerCapture(e.pointerId);
      } catch (err) {
        /* a pointer that is gone */
      }
      sound.pick();
      buzz(8);
    } else {
      this.unselect();
      if (c) {
        sound.no();
        const n = this.els.get(c.id);
        if (n)
          anim(
            n.inner,
            [{ transform: "none" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "none" }],
            { duration: 220, fill: "none" },
          );
      }
    }
  }
  moveTo(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const { x, y, cell } = this.hit(e);
    if (!d.moved && Math.hypot(x - d.x, y - d.y) < 6) return;
    d.moved = true;
    d.n.classList.add("drag");
    this.put(d.n, x - IW / 2, y - IH * 0.78);
    this.glow(cell && this.holeNear(cell.s, cell.i) !== undefined ? cell.s : -1);
  }
  glow(s) {
    this.shelves.forEach((d, j) => d.classList.toggle("target", j === s));
  }
  up(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    this.glow(-1);
    d.n.classList.remove("drag");
    if (!d.moved) {
      if (d.again) this.unselect();
      return;
    } // a tap: the item stays picked, the next tap puts it down
    const { cell } = this.hit(e),
      j = cell && e.type !== "pointercancel" ? this.holeNear(cell.s, cell.i) : undefined;
    if (j !== undefined && this.sel) this.doMove(this.sel.s, this.sel.i, cell.s, j);
    else {
      this.unselect();
      sound.drop();
    }
  }
  /** drop what is held or picked back in its place: a popup or a booster takes over */
  cancel() {
    if (this.drag) {
      this.drag.n.classList.remove("drag");
      this.drag = null;
      this.glow(-1);
    }
    this.unselect();
  }
  unselect() {
    if (!this.sel) return;
    this.sel = null;
    this.sync();
  }
  doMove(s, i, s2, i2) {
    const c = this.engine.at(s, i),
      ev = this.engine.move(s, i, s2, i2);
    this.sel = null;
    if (!ev) return this.sync();
    const n = this.els.get(c.id),
      p = this.place(s2, 0, i2);
    n.className = "b-item d0";
    n.style.zIndex = 8;
    this.put(n, p.x, p.y);
    anim(
      n.inner,
      [
        { transform: "scale(1.15)" },
        { transform: "scale(1.1,.88)", offset: 0.55 },
        { transform: "scale(.96,1.05)", offset: 0.8 },
        { transform: "none" },
      ],
      { duration: 300, delay: 60, easing: "ease-out", fill: "none" },
    );
    setTimeout(() => sound.drop(), 90);
    buzz(6);
    this.act(ev, 150);
  }
  /** Play events. The engine is already ahead, so the player never has to wait for an animation. */
  act(ev, wait = 0) {
    if (!ev) return;
    let hold = wait;
    for (const e of ev) {
      const at = hold;
      if (e.type === "match") {
        const [x, y] = this.center(e.s, 1, e.k),
          els = e.cells.map((c) => this.lift(c));
        e.at = [x, y];
        setTimeout(() => els.forEach((n, i) => n && this.popOut(n, i, (1 - i) * IW * 0.55)), at);
        setTimeout(() => {
          vfx.burst(x, y, e.combo || 1);
          buzz([14, 30, 14]);
          this.bounce(e.s);
        }, at + 210);
        hold = at + 260;
      } else if (e.type === "pull") {
        const to = [393 / 2, this.root.offsetTop + this.root.offsetHeight / 2];
        e.at = to;
        e.cells.forEach((c, i) => {
          const n = this.lift(c);
          if (n) this.pull(n, to, at + i * 60);
        });
        setTimeout(() => vfx.vortex(...to), at);
        setTimeout(() => vfx.burst(...to, 3), at + 520);
        hold = at + 420;
      } else if (e.type === "reveal") {
        setTimeout(() => sound.reveal(), at + 40);
      } else if (e.type === "ice") {
        const d = this.shelves[e.s],
          [x, y] = this.center(e.s, 1, -1);
        setTimeout(() => {
          sound.ice();
          vfx.shards(x, y, e.left ? 9 : 26);
          if (d.ice) anim(d.ice, [{ filter: "brightness(1.6)" }, { filter: "none" }], { duration: 250, fill: "none" });
        }, at + 120);
      } else if (e.type === "cage") {
        const n = this.els.get(e.c.id);
        if (n && n.cage) {
          const cage = n.cage;
          setTimeout(() => {
            sound.cage();
            if (e.left) {
              cage.lastChild.textContent = e.left;
              anim(cage, [{ transform: "none" }, { transform: "rotate(-7deg)" }, { transform: "rotate(7deg)" }, { transform: "none" }], {
                duration: 260,
                fill: "none",
              });
            } else
              anim(
                cage,
                [
                  { transform: "none", opacity: 1 },
                  { transform: "translateY(-46px) rotate(18deg)", opacity: 0 },
                ],
                { duration: 420, easing: "ease-in" },
              ).onfinish = () => cage.remove();
          }, at + 120);
          if (!e.left) n.cage = null;
        }
      } else if (e.type === "butterfly") {
        const n = this.els.get(e.c.id),
          [x, y] = this.center(e.s, e.i, e.c.k);
        e.at = [x, y];
        sound.butterfly();
        buzz(10);
        if (n && n.bfly) {
          const b = n.bfly;
          n.bfly = null;
          anim(
            b,
            [
              { opacity: 1, transform: "none" },
              { opacity: 0, transform: "scale(1.3) translateY(-10px)" },
            ],
            { duration: 260 },
          ).onfinish = () => b.remove();
        }
        vfx.sparkle(x, y, 10, 24, vfx.color("cyan-400"));
      } else if (e.type === "gold") {
        const [x, y] = this.center(e.s, e.i, -1);
        e.at = [x, y];
        const n = this.lift(e.c);
        if (n) this.popOut(n, 0, 0);
        vfx.burst(x, y, 2);
        sound.gold();
      } else if (e.type === "wand") {
        e.cells.forEach((c, i) => {
          const n = this.els.get(c.id);
          if (n)
            setTimeout(() => {
              anim(
                n.inner,
                [
                  { transform: "none", filter: "brightness(1)" },
                  { transform: "scale(1.25) rotate(180deg)", filter: "brightness(3)", offset: 0.5 },
                  { transform: "rotate(360deg)", filter: "brightness(1)" },
                ],
                { duration: 420, fill: "none" },
              );
              const r = this.toRoot(this.place(n.where[0], 0, n.where[1]).x + IW / 2, this.place(n.where[0], 0, 0).y + 45);
              vfx.sparkle(...r, 8, 16, vfx.color("purple-300"));
            }, i * 45);
        });
        hold = at + 480;
      } else if (e.type === "shuffle") {
        for (const n of this.els.values())
          anim(
            n.inner,
            [
              { transform: "none" },
              {
                transform: `translate(${(Math.random() - 0.5) * 90}px,${(Math.random() - 0.5) * 70}px) rotate(${(Math.random() - 0.5) * 220}deg) scale(.5)`,
                offset: 0.5,
              },
              { transform: "none" },
            ],
            { duration: 560, easing: "ease-in-out", fill: "none" },
          );
        setTimeout(() => this.sync(), 280);
        hold = at + 520;
      }
    }
    const matched = ev.some((e) => ["match", "pull", "wand", "shuffle"].includes(e.type));
    setTimeout(() => this.alive !== false && this.sync(), matched ? hold + 40 : hold ? 40 : 0);
    this.onEvents(ev);
  }
  lift(c) {
    const n = this.els.get(c.id);
    this.els.delete(c.id);
    if (n) {
      n.classList.remove("d1", "d2");
      n.classList.add("d0");
      n.style.zIndex = 8;
    }
    return n;
  }
  popOut(n, i, dx) {
    anim(
      n.inner,
      [
        { transform: "none" },
        { transform: `translate(${dx * 0.2}px,-15px) scale(1.12)`, offset: 0.35 },
        { transform: `translate(${dx}px,-9px) scale(1.2)`, offset: 0.62, filter: "brightness(1.35)" },
        { transform: `translate(${dx * 1.4}px,-9px) scale(0)`, filter: "brightness(2)" },
      ],
      { duration: 400, delay: i * 25, easing: "ease-in-out" },
    ).onfinish = () => n.remove();
    setTimeout(() => n.remove(), 700);
  }
  pull(n, to, delay) {
    const [s, i] = n.where,
      p = this.place(s, 0, i),
      a = this.toRoot(p.x, p.y),
      dx = (to[0] - a[0]) / this.k - IW / 2,
      dy = (to[1] - a[1]) / this.k - IH * 0.6;
    n.style.zIndex = 12;
    anim(
      n.inner,
      [
        { transform: "none" },
        { transform: `translate(${dx * 0.75}px,${dy * 0.75}px) scale(1.25) rotate(-12deg)`, offset: 0.6 },
        { transform: `translate(${dx}px,${dy}px) scale(.2) rotate(40deg)` },
      ],
      { duration: 560, delay, easing: "ease-in" },
    ).onfinish = () => n.remove();
    setTimeout(() => n.remove(), delay + 800);
  }
  bounce(s) {
    const d = this.shelves[s];
    anim(d, [{ filter: "brightness(1.25)" }, { filter: "none" }], { duration: 300, fill: "none" });
  }
  /** point at a good next move */
  hint() {
    const m = this.engine.suggest();
    if (!m) return null;
    const c = this.engine.at(m[0], m[1]),
      n = c && this.els.get(c.id);
    if (n)
      anim(
        n.inner,
        [
          { transform: "none" },
          { transform: "translateY(-8px) rotate(-7deg)" },
          { transform: "translateY(-8px) rotate(7deg)" },
          { transform: "none" },
        ],
        { duration: 520, iterations: 2, fill: "none" },
      );
    return { from: this.center(m[0], m[1], c ? c.k : -1), to: m.length > 2 ? this.center(m[2], m[3], c.k) : null };
  }
}
