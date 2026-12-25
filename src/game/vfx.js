/* Particles on one canvas over the stage: sparkles, stars, rings, confetti, ice shards, butterflies. Coordinates are stage points.
   Nothing runs while there is nothing to draw, and "reduce motion" keeps only the short fades. */
import { onStage } from "../core/stage.js";
import { still } from "../core/save.js";
const css = getComputedStyle(document.documentElement);
export const color = (name) => css.getPropertyValue(`--p-${name}`).trim();
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let canvas = null,
  g = null,
  list = [],
  last = 0,
  on = false,
  pics = {};
const rnd = (a, b) => a + Math.random() * (b - a);
const pic = (n) => {
  if (!pics[n]) {
    pics[n] = new Image();
    pics[n].src = `art/ui/${n}.webp`;
  }
  return pics[n];
};
export function mountVfx(el) {
  canvas = el;
  g = el.getContext("2d");
  const fit = () => {
    const k = Math.min(3, (devicePixelRatio || 1) * (el.getBoundingClientRect().width / el.offsetWidth || 1));
    el.width = el.offsetWidth * k;
    el.height = el.offsetHeight * k;
    g.setTransform(k, 0, 0, k, 0, 0);
  };
  fit();
  onStage(fit);
}
function add(p) {
  if (still) return;
  list.push({ life: 0, rot: 0, vr: 0, vx: 0, vy: 0, grav: 0, drag: 0.985, delay: 0, ...p });
  if (!on) {
    on = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
}
function star(r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.48 : r;
    g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
}
function spark(r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      q = i % 2 ? r * 0.22 : r;
    g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
}
function frame(now) {
  const dt = Math.max(0, Math.min(0.04, (now - last) / 1000));
  last = now;
  g.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
  list = list.filter((p) => {
    if (p.delay > 0) {
      p.delay -= dt;
      return true;
    }
    p.life += dt;
    const t = p.life / p.dur;
    if (t >= 1) {
      if (p.done) p.done();
      return false;
    }
    if (p.path) {
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
        u = 1 - e;
      [p.x, p.y] = [0, 1].map((i) => u * u * p.path[0][i] + 2 * u * e * p.path[1][i] + e * e * p.path[2][i]);
      if (p.trail && Math.random() < 0.6) sparkle(p.x, p.y, 1, 6);
    } else {
      p.vy += p.grav * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    p.rot += p.vr * dt;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = g.strokeStyle = p.c;
    g.globalAlpha = p.keep ? Math.min(1, (1 - t) * 6) : Math.min(1, (1 - t) * 2);
    const s = p.size * (p.grow ? 0.2 + t * p.grow : p.path ? 1 : Math.min(1, t * 8) * (p.keep ? 1 : 1 - t * 0.5));
    if (p.kind === "star") star(s);
    else if (p.kind === "spark") spark(s);
    else if (p.kind === "ring") {
      g.lineWidth = Math.max(0.5, 7 * (1 - t));
      g.beginPath();
      g.arc(0, 0, s, 0, 7);
      g.stroke();
    } else if (p.kind === "glow") {
      const q = g.createRadialGradient(0, 0, 0, 0, 0, s);
      q.addColorStop(0, p.c);
      q.addColorStop(1, "transparent");
      g.fillStyle = q;
      g.fillRect(-s, -s, s * 2, s * 2);
    } else if (p.kind === "paper") {
      g.scale(1, Math.cos(p.life * p.flip));
      g.fillRect(-s / 2, -s / 3, s, s * 0.66);
    } else if (p.kind === "shard") {
      g.beginPath();
      g.moveTo(-s * 0.5, -s * 0.4);
      g.lineTo(s * 0.6, -s * 0.2);
      g.lineTo(s * 0.1, s * 0.7);
      g.closePath();
      g.fill();
    } else if (p.kind === "pic") {
      const im = pic(p.pic);
      if (im.complete && im.width) {
        if (p.flap) g.scale(0.55 + 0.45 * Math.abs(Math.cos(p.life * 16)), 1);
        g.drawImage(im, -s / 2, (-s / 2) * (im.height / im.width), s, s * (im.height / im.width));
      }
    } else {
      g.beginPath();
      g.arc(0, 0, s, 0, 7);
      g.fill();
    }
    g.restore();
    return true;
  });
  if (list.length) requestAnimationFrame(frame);
  else {
    on = false;
    g.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
  }
}
const many = (n) => (calm.matches ? Math.ceil(n / 5) : n);
const PARTY = () => ["yellow-400", "pink-400", "green-400", "blue-300", "purple-400", "orange-400"].map(color);
export function sparkle(x, y, n = 6, spread = 26, c) {
  for (let i = 0; i < many(n); i++)
    add({
      kind: "spark",
      x: x + rnd(-spread, spread),
      y: y + rnd(-spread, spread),
      size: rnd(2, 6),
      dur: rnd(0.3, 0.7),
      delay: rnd(0, 0.12),
      vy: -12,
      vr: 2,
      c: c || (Math.random() < 0.5 ? color("white") : color("yellow-300")),
    });
}
export function burst(x, y, combo = 1) {
  add({ kind: "glow", x, y, size: 52 + combo * 6, dur: 0.35, c: color("yellow-200"), keep: 1 });
  add({ kind: "ring", x, y, size: 42, grow: 1.5, dur: 0.45, c: color("white") });
  if (combo > 2) add({ kind: "ring", x, y, size: 60, grow: 1.7, dur: 0.6, delay: 0.08, c: color("yellow-300") });
  const cs = PARTY();
  for (let i = 0; i < many(14 + combo * 4); i++) {
    const a = rnd(0, 6.28),
      v = rnd(70, 220 + combo * 15);
    add({
      kind: i % 3 ? "star" : "dot",
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      grav: 260,
      drag: 0.95,
      size: rnd(2.5, 6.5),
      vr: rnd(-6, 6),
      dur: rnd(0.5, 1),
      c: cs[i % cs.length],
    });
  }
  sparkle(x, y, 8, 40);
}
export function fly(name, from, to, { size = 26, delay = 0, dur = 0.7, trail = true, flap = false, done } = {}) {
  if (still) return;
  const mid = [(from[0] + to[0]) / 2 + rnd(-70, 70), Math.min(from[1], to[1]) + rnd(-20, 60)];
  add({
    kind: "pic",
    pic: name,
    path: [from, mid, to],
    x: from[0],
    y: from[1],
    size,
    dur: calm.matches ? 0.3 : dur,
    delay,
    trail,
    keep: 1,
    flap,
    c: color("white"),
    done,
  });
}
export function shards(x, y, n = 18, w = 60) {
  const cs = ["white", "ice-200", "ice-400"].map(color);
  for (let i = 0; i < many(n); i++)
    add({
      kind: "shard",
      x: x + rnd(-w, w),
      y: y + rnd(-25, 25),
      vx: rnd(-120, 120),
      vy: rnd(-160, 20),
      grav: 520,
      size: rnd(4, 11),
      vr: rnd(-9, 9),
      dur: rnd(0.5, 0.95),
      c: cs[i % 3],
    });
}
export function confetti(w = 393, n = 90) {
  const cs = PARTY();
  for (let i = 0; i < many(n); i++)
    add({
      kind: "paper",
      x: rnd(0, w),
      y: rnd(-120, -10),
      vx: rnd(-30, 30),
      vy: rnd(60, 190),
      grav: 60,
      drag: 0.995,
      size: rnd(7, 12),
      vr: rnd(-4, 4),
      flip: rnd(4, 11),
      dur: rnd(2, 3.6),
      delay: rnd(0, 0.9),
      keep: 1,
      c: cs[i % cs.length],
    });
}
export function cannon(x, y, dir) {
  const cs = PARTY();
  for (let i = 0; i < many(36); i++) {
    const a = -1.15 * dir + rnd(-0.35, 0.35) - (dir > 0 ? 0 : Math.PI),
      v = rnd(260, 620);
    add({
      kind: "paper",
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      grav: 420,
      drag: 0.972,
      size: rnd(6, 11),
      vr: rnd(-6, 6),
      flip: rnd(5, 12),
      dur: rnd(1.4, 2.6),
      keep: 1,
      c: cs[i % cs.length],
    });
  }
}
export function snow(w, h) {
  for (let i = 0; i < many(40); i++)
    add({
      kind: "spark",
      x: rnd(0, w),
      y: rnd(0, h),
      vy: rnd(10, 40),
      vx: rnd(-10, 10),
      size: rnd(3, 8),
      dur: rnd(0.8, 1.8),
      delay: rnd(0, 0.4),
      vr: 1,
      c: color("ice-200"),
    });
}
export function vortex(x, y) {
  for (let i = 0; i < many(26); i++) {
    const a = rnd(0, 6.28),
      d = rnd(60, 130);
    add({
      kind: "spark",
      path: [
        [x + Math.cos(a) * d, y + Math.sin(a) * d],
        [x + Math.cos(a + 1.2) * d * 0.7, y + Math.sin(a + 1.2) * d * 0.7],
        [x, y],
      ],
      x,
      y,
      size: rnd(3, 7),
      dur: rnd(0.4, 0.7),
      c: color(i % 2 ? "purple-300" : "white"),
    });
  }
}
/** the big one: a chest opens. y is a share of the stage's height */
export function boom(y = 0.45) {
  burst(196, canvas.offsetHeight * y, 5);
  confetti(393, 60);
}
