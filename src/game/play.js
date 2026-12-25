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
import { watch } from "../popups/flow.js";

const subs = new Set();
export const play = { on: false };
export const onPlay = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
const tell = () => subs.forEach((f) => f());
const stage = () => document.getElementById("stage");
/** setTimeout that only fires while this go at the level is still on */
const later = (ms, f) => {
  const run = play.run;
  setTimeout(() => {
    if (play.on && play.run === run) f();
  }, ms);
};

export function levelDef(n) {
  return LEVELS[(n - 1) % LEVELS.length];
}

let count = 0;
export function start(n, picks = []) {
  const def = levelDef(n),
    extra = config.safeSeconds[Math.min(3, save.safe)] || 0;
  Object.assign(play, {
    run: ++count,
    on: true,
    n,
    def,
    chapter: chapterOf(n),
    engine: new Engine(build(def)),
    board: null,
    picks,
    time: def.noTimer ? null : def.time + (n > 5 ? extra : 0) + (picks.includes("alarm") ? config.boosters.alarm.seconds : 0),
    frozen: 0,
    stars: 0,
    bfly: 0,
    combo: 0,
    lastMatch: 0,
    moved: false,
    over: false,
    said: 0,
    cheer: null,
    idle: 0,
    tutorial: null,
    matches: 0,
    check: false,
  });
  go("game");
}
export function mount(root) {
  play.board = new Board(root, play.engine, {
    chapter: play.chapter,
    onEvents: heard,
    locked: () => play.over || !play.on || ui.popups.some((p) => !p.leaving),
    onAd: (s) => {
      if (!play.over) watch(() => play.board.act(play.engine.melt(s)));
    },
  });
  if (still) return;
  if (play.picks.includes("super"))
    later(1200, () => {
      sound.magnet();
      play.board.act(play.engine.magnet(3));
    });
  clearInterval(play.timer);
  play.timer = setInterval(second, 100);
}
export function leave() {
  clearInterval(play.timer);
  play.on = false;
  if (play.board) play.board.alive = false;
  play.board = null;
}

const paused = () => play.over || ui.popups.length > 0 || document.hidden || (play.tutorial && play.tutorial.pause);
function second() {
  if (paused()) return;
  play.idle += 100;
  if (play.idle >= config.hintMs && play.idle % config.hintMs === 0 && play.board && !play.board.sel) play.board.hint();
  if (play.check && play.idle >= 800) {
    play.check = false;
    if (play.engine.stuck()) {
      play.board.cancel();
      sound.lose();
      return open("nomoves");
    }
  }
  if (play.time === null) return;
  if (play.frozen > 0) {
    const was = Math.ceil(play.frozen);
    play.frozen -= 0.1;
    if (Math.ceil(play.frozen) !== was) tell();
    return;
  }
  const was = Math.ceil(play.time);
  play.time = Math.max(0, play.time - 0.1);
  if (Math.ceil(play.time) !== was) {
    if (play.time <= 10 && play.time > 0) {
      sound.tick();
      buzz(5);
    }
    tell();
  }
  if (play.time <= 0) {
    play.board.cancel();
    sound.lose();
    open("timeup");
  }
}
const CHEERS = ["Good!", "Nice!", "Great!", "Wow!", "Awesome!"];
function say(text) {
  play.cheer = { text, key: Math.random() };
  tell();
  setTimeout(() => {
    if (play.cheer && play.cheer.text === text) {
      play.cheer = null;
      tell();
    }
  }, 1100);
}

function heard(ev) {
  play.idle = 0;
  play.moved = play.check = true;
  let waits = 150;
  for (const e of ev) {
    if (e.type === "match" || e.type === "pull") {
      const now = performance.now();
      play.combo = now - play.lastMatch < config.comboMs || ev.filter((x) => x.type === "match").length > 1 ? play.combo + 1 : 1;
      play.lastMatch = now;
      play.matches++;
      e.combo = play.combo;
      const n = Math.min(5, play.combo),
        c = play.combo,
        at = waits;
      play.stars += n;
      later(at + 60, () => sound.match(c));
      for (let i = 0; i < n; i++)
        vfx.fly("star", e.at, [285, 74], {
          delay: (at + 230 + i * 70) / 1000,
          dur: 0.65,
          size: 24,
          done: () => {
            sound.star();
            pulse(".hud-stars");
          },
        });
      if (!still) {
        didTask("match", 3);
        didTask("star", n);
        if (play.combo === 2) didTask("combo");
      }
      if (play.combo >= 2) {
        const k = Math.min(CHEERS.length, play.combo - 1);
        later(at + 200, () => say(CHEERS[k - 1]));
      }
      waits += 260;
    }
    if (e.type === "butterfly") {
      play.bfly++;
      for (let i = 0; i < 3; i++)
        vfx.fly("bfly_one", [e.at[0], e.at[1] + (i - 1) * 14], [38, 74], {
          delay: i * 0.06,
          dur: 0.9,
          size: 22,
          flap: true,
          trail: i === 1,
          done: i === 1 ? () => pulse(".hud-bfly") : null,
        });
    }
    if (e.type === "gold") {
      if (play.time !== null) {
        play.time += config.goldenSeconds;
        vfx.fly("gtimer", e.at, [196, 70], { dur: 0.7, size: 26, done: () => pulse(".hud-time") });
      }
    }
  }
  const left = play.engine.count() / play.engine.total;
  if (play.said < 1 && left <= 0.5 && play.engine.total > 20) {
    play.said = 1;
    later(waits + 500, () => say("Half-Way!"));
  }
  if (play.said < 2 && left <= 0.15 && left > 0 && play.engine.total > 20) {
    play.said = 2;
    later(waits + 500, () => say("Almost there!"));
  }
  if (play.tutorial) {
    if (play.tutorial.onMove) play.tutorial.onMove(ev);
    else play.tutorial = null;
  } // a move ends the "free booster" tip, and time runs
  tell();
  if (play.engine.won()) return win(waits);
}
const pulse = (q) => {
  const n = stage().querySelector(q);
  if (n) n.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 220 });
};

/* ---- Boosters ---- */
export function use(id, free = false) {
  const { engine: E, board: B } = play;
  if (!B || play.over) return false;
  let ev = null;
  if (id === "magnet") {
    ev = E.magnet(1);
    sound.magnet();
  }
  if (id === "wand") {
    ev = E.wand();
    if (!ev) return false;
    sound.wand();
  }
  if (id === "shuffle") {
    ev = E.shuffle();
    sound.shuffle();
  }
  if (id === "hourglass") {
    if (play.time === null) return false;
    play.frozen = config.boosters.hourglass.seconds;
    sound.freeze();
    vfx.snow(393, stage().offsetHeight);
    tell();
  }
  play.moved = true;
  buzz(20);
  change((s) => {
    if (!free) s.boosters[id]--;
    didTask("booster");
  });
  B.cancel();
  if (ev) B.act(ev);
  return true;
}
export function addTime(sec) {
  play.time += sec;
  play.over = false;
  tell();
}

/* ---- The end ---- */
function win(wait) {
  play.over = true;
  const n = play.n,
    fresh = n === save.level;
  const gems = fresh ? config.winGems[play.def.diff] : 5;
  later(wait + 350, () => {
    sound.win();
    buzz([20, 40, 20, 40, 60]);
    const h = stage().offsetHeight;
    vfx.cannon(0, h * 0.75, 1);
    vfx.cannon(393, h * 0.75, -1);
    vfx.confetti();
  });
  const before = { stars: save.stars, bfly: save.bfly, level: save.level };
  if (!still)
    change((s) => {
      s.gems += gems;
      s.stars += play.stars;
      s.bfly += play.bfly;
      didTask("level");
      if (fresh) {
        s.level++;
        s.streak++;
        s.best = Math.max(s.best, s.streak);
        s.safe = Math.min(3, s.safe + 1);
        if ((s.level - 1) % config.perChapter === 0) s.chapterGift = chapterOf(n) + 1;
      }
    });
  later(wait + 1900, () => {
    leave();
    go("win", { n, gems, before, stars: play.stars, bfly: play.bfly, fresh });
  });
}
/** The level is lost (or left): a life goes, and the streak too unless a shield saves it. */
export function giveUp(restart) {
  play.over = true;
  const n = play.n,
    fresh = n === save.level,
    had = save.streak;
  loseLife();
  change((s) => {
    if (fresh) s.safe = 0;
  });
  const home = () => {
    leave();
    if (restart && (save.lives > 0 || save.infinite > Date.now())) start(n);
    else {
      go("home");
      if (restart) open("lives");
    }
  };
  if (!fresh || !had) return home();
  if (save.shields > 0 && save.level >= config.unlock.streak) {
    change((s) => {
      s.shields--;
    });
    home();
    return open("protected");
  }
  if (save.level >= config.unlock.streak) return open("lastchance", { home });
  dropStreak();
  home();
}
export const dropStreak = () =>
  change((s) => {
    s.streak = 0;
    s.streakTaken = 0;
  });
export { tell as tellPlay, say };
