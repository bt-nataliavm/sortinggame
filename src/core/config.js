/* Every tunable number of the game. */
export const config = {
  levels: 50,
  perChapter: 5,
  start: { gems: 100, lives: 5, shields: 3, boosters: 2 },
  lives: { max: 5, minutes: 20, price: 10 },          // one life back every 20 minutes; a refill costs 10 gems
  shields: { max: 3, price: 10 },
  continuePrice: 10, continueSeconds: 60,             // Time is up: 60 more seconds
  winGems: { normal: 10, hard: 20, super: 30 },
  boosters: {                                         // unlock: the level that hands out the first one for free
    magnet: { unlock: 3, price: 10, count: 1, art: "b_magnet", text: "Clear 3 items." },
    hourglass: { unlock: 5, price: 10, count: 1, art: "b_hourglass", text: "Pause the timer for 15s.", seconds: 15 },
    shuffle: { unlock: 7, price: 10, count: 1, art: "b_shuffle", text: "Rearrange the board." },
    wand: { unlock: 9, price: 20, count: 1, art: "b_wand", text: "Transform 9 items into the same." },
    super: { unlock: 10, price: 20, count: 1, art: "b_super", text: "Clear 9 items at the start." },
    alarm: { unlock: 13, price: 10, count: 1, art: "b_alarm", text: "Add 60s to the timer.", seconds: 60 },
  },
  unlock: { daily: 3, cards: 4, wheel: 6, tasks: 8, streak: 5 },
  comboMs: 7000,                                      // matches this close together build a combo
  goldenSeconds: 15,                                  // a golden hourglass on a shelf
  safeSeconds: [0, 10, 20, 30],                       // Treasure Streak: extra seconds after 1, 2, 3 wins in a row
  starChest: 90,                                      // stars for a star chest
  butterfly: [6, 10, 14, 18, 22, 26],                 // butterflies for each reward of the butterfly chest
  streakStep: 2,                                      // first-try wins for each of the 20 streak chests
  wheel: { freePerDay: 1, price: 20 },
  hintMs: 9000,                                       // idle time before the game points at a move
  music: { volume: 0.55, duck: 0.45, homeBpm: 104, gameBpm: 112 },
};
export const CHAPTERS = [
  { name: "Cafe", place: "Home" }, { name: "View from Paris", place: "Paris" }, { name: "Maldives Escape", place: "Maldives" },
  { name: "Venice Reflections", place: "Venice" }, { name: "London Walk", place: "London" }, { name: "Kyoto Moments", place: "Kyoto" },
  { name: "Rabat Days", place: "Rabat" }, { name: "Santorini Skies", place: "Santorini" }, { name: "Wilds of Kenya", place: "Kenya" },
  { name: "Swiss Peaks", place: "Switzerland" },
];
export const chapterOf = (level) => Math.min(CHAPTERS.length - 1, Math.floor((Math.min(level, config.levels) - 1) / config.perChapter));
