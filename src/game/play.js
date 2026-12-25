/* One go at a level: the clock, stars, combos, boosters, winning and losing. The Game screen (screens/game.js) draws it. */
import { config, chapterOf } from "../core/config.js";
import { LEVELS } from "./levels.js";
import { build } from "./build.js";
import { Engine } from "./engine.js";
import { Board } from "./board.js";
import * as vfx from "./vfx.js";
import { save, change, loseLife, didTask, still } from "../core/save.js";
import { ui, open, go } from "../core/ui.js";
import { sound, buzz } from "../core/sound.js";

const subs = new Set();
export const play = { on: false };
export const onPlay = (f) => { subs.add(f); return () => subs.delete(f); };
const tell = () => subs.forEach((f) => f());
const stage = () => document.getElementById("stage");

export function levelDef(n) { return LEVELS[(n - 1) % LEVELS.length]; }

let count = 0;
export function start(n, picks = []) {
  const def = levelDef(n), extra = config.safeSeconds[Math.min(3, save.safe)] || 0;
  Object.assign(play, {
    timer0: ++count, on: true, n, def, chapter: chapterOf(n), engine: new Engine(build(def)), board: null, picks,
    time: def.noTimer ? null : def.time + (n > 5 ? extra : 0) + (picks.includes("alarm") ? config.boosters.alarm.seconds : 0), extra: n > 5 && !def.noTimer ? extra : 0,
    frozen: 0, stars: 0, bfly: 0, combo: 0, lastMatch: 0, moved: false, over: false, said: 0, cheer: null, idle: 0, tutorial: null, matches: 0,
  });
  go("game");
}
export function mount(root) {
  play.board = new Board(root, play.engine, {
    chapter: play.chapter, onEvents: heard,
    locked: () => play.over || !play.on || (play.tutorial && play.tutorial.lock) || ui.popups.length > 0,
    onAd: (s) => { if (!play.over) open("ad", { then: () => { const ev = []; play.engine.shelves[s].ice = 0; ev.push({ type: "ice", s, left: 0 }); play.engine.settle([s], ev); play.board.act(ev); } }); },
  });
  if (still) return;
  if (play.picks.includes("super")) setTimeout(() => { if (play.board) { sound.magnet(); play.board.act(play.engine.magnet(3)); } }, 1200);
  clearInterval(play.timer); play.timer = setInterval(second, 100);
}
export function leave() { clearInterval(play.timer); play.on = false; if (play.board) play.board.alive = false; play.board = null; }

const paused = () => play.over || ui.popups.length > 0 || document.hidden || (play.tutorial && play.tutorial.pause);
function second() {
  if (paused()) return;
  play.idle += 100;
  if (play.idle >= config.hintMs && play.idle % config.hintMs === 0 && play.board && !play.board.sel) play.board.hint();
  if (play.time === null) return;
  if (play.frozen > 0) { const was = Math.ceil(play.frozen); play.frozen -= 0.1; if (Math.ceil(play.frozen) !== was) tell(); return; }
  const was = Math.ceil(play.time); play.time = Math.max(0, play.time - 0.1);
  if (Math.ceil(play.time) !== was) { if (play.time <= 10 && play.time > 0) { sound.tick(); buzz(5); } tell(); }
  if (play.time <= 0 && play.moved !== null) { sound.lose(); open("timeup"); }
}
const CHEERS = ["Good!", "Nice!", "Great!", "Wow!", "Awesome!"];
function say(text) { play.cheer = { text, key: Math.random() }; tell(); setTimeout(() => { if (play.cheer && play.cheer.text === text) { play.cheer = null; tell(); } }, 1100); }

function heard(ev) {
  play.idle = 0; play.moved = true;
  let waits = 150;
  for (const e of ev) {
    if (e.type === "match" || e.type === "pull") {
      const now = performance.now();
      play.combo = now - play.lastMatch < config.comboMs || ev.filter((x) => x.type === "match").length > 1 ? play.combo + 1 : 1;
      play.lastMatch = now; play.matches++; e.combo = play.combo;
      const n = Math.min(5, play.combo), c = play.combo, at = waits; play.stars += n;
      setTimeout(() => sound.match(c), at + 60);
      for (let i = 0; i < n; i++) vfx.fly("star", e.at, [285, 74], { delay: (at + 230 + i * 70) / 1000, dur: 0.65, size: 24, done: () => { sound.star(); pulse(".hud-stars"); } });
      if (!still) { didTask("match", 3); didTask("star", n); if (play.combo === 2) didTask("combo"); }
      if (play.combo >= 2) { const k = Math.min(CHEERS.length, play.combo - 1); setTimeout(() => say(CHEERS[k - 1]), at + 200); }
      waits += 260;
    }
    if (e.type === "butterfly") { play.bfly++; for (let i = 0; i < 3; i++) vfx.fly("bfly_one", [e.at[0], e.at[1] + (i - 1) * 14], [38, 74], { delay: i * 0.06, dur: 0.9, size: 22, flap: true, trail: i === 1, done: i === 1 ? () => pulse(".hud-bfly") : null }); }
    if (e.type === "gold") { if (play.time !== null) { play.time += config.goldenSeconds; vfx.fly("gtimer", e.at, [196, 70], { dur: 0.7, size: 26, done: () => pulse(".hud-time") }); } }
  }
  const left = play.engine.count() / play.engine.total;
  if (play.said < 1 && left <= 0.5 && play.engine.total > 20) { play.said = 1; setTimeout(() => say("Half-Way!"), waits + 500); }
  if (play.said < 2 && left <= 0.15 && left > 0 && play.engine.total > 20) { play.said = 2; setTimeout(() => say("Almost there!"), waits + 500); }
  if (play.tutorial && play.tutorial.onMove) play.tutorial.onMove(ev);
  tell();
  if (play.engine.won()) return win(waits);
  const E = play.engine;
  if (E.stuck()) setTimeout(() => { if (play.engine === E && play.on && !play.over && play.engine.stuck()) { sound.lose(); open("nomoves"); } }, waits + 650);
}
const pulse = (q) => { const n = stage().querySelector(q); if (n) n.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 220 }); };

/* ---- Boosters ---- */
export const unlocked = (id, level = Math.max(save.level, play.on ? play.n : 0)) => level >= config.boosters[id].unlock;
export function use(id, free = false) {
  const { engine: E, board: B } = play; if (!B || play.over) return false;
  let ev = null;
  if (id === "magnet") { ev = E.magnet(1); sound.magnet(); }
  if (id === "wand") { ev = E.wand(); if (!ev) return false; sound.wand(); }
  if (id === "shuffle") { ev = E.shuffle(); sound.shuffle(); }
  if (id === "hourglass") {
    if (play.time === null) return false;
    play.frozen = config.boosters.hourglass.seconds; sound.freeze(); vfx.snow(393, stage().offsetHeight); tell();
  }
  buzz(20);
  change((s) => { if (!free) s.boosters[id]--; didTask("booster"); });
  if (ev) { B.unselect(); B.act(ev); }
  return true;
}
export function addTime(sec) { play.time += sec; play.over = false; tell(); }

/* ---- The end ---- */
function win(wait) {
  play.over = true;
  const n = play.n, fresh = n === save.level, seconds = play.time;
  const gems = fresh ? config.winGems[play.def.diff] : 5;
  setTimeout(() => { sound.win(); buzz([20, 40, 20, 40, 60]); const h = stage().offsetHeight; vfx.cannon(0, h * 0.75, 1); vfx.cannon(393, h * 0.75, -1); vfx.confetti(); }, wait + 350);
  const before = { stars: save.stars, bfly: save.bfly, level: save.level };
  if (!still) change((s) => {
    s.stars += play.stars; s.bfly += play.bfly; didTask("level");
    if (fresh) { s.level++; s.streak++; s.best = Math.max(s.best, s.streak); s.safe = Math.min(3, s.safe + 1); if ((s.level - 1) % config.perChapter === 0) s.chapterGift = chapterOf(n) + 1; }
  });
  const id = play.timer0;
  setTimeout(() => { if (play.timer0 !== id || !play.on) return; leave(); go("win", { n, gems, before, seconds, stars: play.stars, bfly: play.bfly, fresh }); }, wait + 1900);
}
/** The level is lost (or left): a life goes, and the streak too unless a shield saves it. */
export function giveUp(restart) {
  play.over = true;
  const n = play.n, fresh = n === save.level, had = save.streak;
  loseLife(); change((s) => { if (fresh) s.safe = 0; });
  const home = () => { leave(); if (restart && (save.lives > 0 || save.infinite > Date.now())) start(n); else { go("home"); if (restart) open("lives"); } };
  if (!fresh || !had) return home();
  if (save.shields > 0 && save.level >= config.unlock.streak) { change((s) => { s.shields--; }); home(); return open("protected"); }
  if (save.level >= config.unlock.streak) return open("lastchance", { home });
  dropStreak(); home();
}
export const dropStreak = () => change((s) => { s.streak = 0; s.streakTaken = 0; });
export { tell as tellPlay, say };
