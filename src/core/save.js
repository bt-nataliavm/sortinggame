/* The player's progress: one object in localStorage, and who listens to it. */
import { config } from "./config.js";
export const params = new URLSearchParams(location.search);
/** a frame (?frame=) is a fixed picture: nothing is saved, no sound */
export const still = params.has("frame");
const KEY = "sorting-game";
const b = config.start.boosters;
const fresh = () => ({
  level: 1,
  gems: config.start.gems,
  lives: config.start.lives,
  livesAt: 0,
  infinite: 0,
  shields: config.start.shields,
  streak: 0,
  best: 0,
  streakTaken: 0,
  safe: 0,
  stars: 0,
  bfly: 0,
  bflyStep: 0,
  starStep: 0,
  boosters: { magnet: b, hourglass: b, shuffle: b, wand: b, super: b, alarm: b },
  seen: {},
  cards: {},
  setsDone: [],
  newCards: {},
  packs: [],
  daily: { day: 0, last: "", shown: "" },
  wheel: "",
  tasks: { date: "", got: {}, claimed: [], gift: false },
  chapterGift: 0,
  noAds: false,
  limits: { date: "", n: {} },
  settings: { sound: true, music: true, haptics: true, lang: "en" },
});
const read = () => {
  try {
    const s = !still && JSON.parse(localStorage.getItem(KEY));
    if (s) {
      const f = fresh();
      return {
        ...f,
        ...s,
        settings: { ...f.settings, ...s.settings },
        boosters: { ...f.boosters, ...s.boosters },
        daily: { ...f.daily, ...s.daily },
      };
    }
  } catch (e) {
    /* no storage: play without it */
  }
  return fresh();
};

const listeners = new Set();
export const save = read();
let queued = false;
export function change(f) {
  if (f) f(save);
  if (!still)
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch (e) {
      /* no storage */
    }
  if (!queued) {
    queued = true;
    queueMicrotask(() => {
      queued = false;
      listeners.forEach((l) => l());
    });
  }
}
export const onSave = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export function reset() {
  Object.assign(save, fresh());
  change();
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
export const isInfinite = () => save.infinite > Date.now();
/** give back the lives that have grown since the last look */
export function growLives() {
  const { max, minutes } = config.lives,
    ms = minutes * 60000;
  if (save.lives >= max || !save.livesAt) return;
  if (save.livesAt > Date.now())
    return change((s) => {
      s.livesAt = Date.now();
    }); // the phone's clock was set back
  const n = Math.floor((Date.now() - save.livesAt) / ms);
  if (n > 0)
    change((s) => {
      s.lives = Math.min(max, s.lives + n);
      s.livesAt = s.lives >= max ? 0 : s.livesAt + n * ms;
    });
}
export const nextLife = () => Math.max(0, save.livesAt + config.lives.minutes * 60000 - Date.now());
export function loseLife() {
  if (!isInfinite())
    change((s) => {
      if (s.lives === config.lives.max || !s.livesAt) s.livesAt = Date.now();
      s.lives = Math.max(0, s.lives - 1);
    });
}
export const spend = (n) => {
  if (save.gems < n) return false;
  change((s) => {
    s.gems -= n;
  });
  return true;
};

/** Daily tasks, new every day. got counts what the player did today. */
export const TASKS = [
  { id: "match", text: "Match 60 items", goal: 60, reward: { pack: 1 } },
  { id: "level", text: "Win 3 levels", goal: 3, reward: { super: 1 } },
  { id: "combo", text: "Make 5 combos", goal: 5, reward: { gems: 20 } },
  { id: "star", text: "Collect 40 stars", goal: 40, reward: { alarm: 1 } },
  { id: "booster", text: "Use 2 boosters", goal: 2, reward: { magnet: 1 } },
];
export function dayTasks() {
  if (save.tasks.date !== today()) save.tasks = { date: today(), got: {}, claimed: [], gift: false };
  return save.tasks;
}
export const didTask = (id, n = 1) => {
  const t = dayTasks();
  t.got[id] = (t.got[id] || 0) + n;
};
/** a free offer (an ad) can be taken a few times a day */
export function limitLeft(id, max) {
  if (save.limits.date !== today()) save.limits = { date: today(), n: {} };
  return max - (save.limits.n[id] || 0);
}
export const useLimit = (id) =>
  change((s) => {
    s.limits.n[id] = (s.limits.n[id] || 0) + 1;
  });

/** how many streak chests are ready to open */
export const streakReady = () => Math.max(0, Math.min(20, Math.floor(save.streak / config.streakStep)) - save.streakTaken);
