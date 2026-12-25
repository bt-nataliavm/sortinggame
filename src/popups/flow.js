/* What happens around the popups: giving rewards, opening packs, paying, and what opens by itself on the home screen. */
import { config } from "../core/config.js";
import { save, change, spend, today, still, streakReady } from "../core/save.js";
import { ui, open } from "../core/ui.js";
import { give, STREAK, BFLY, starReward } from "../core/rewards.js";
import { sound } from "../core/sound.js";

/** pay, or go to the gem shop */
export function pay(price, then) {
  if (spend(price)) {
    sound.coin();
    then();
    return true;
  }
  open("gems");
  return false;
}
/** a rewarded ad: a stand-in clip, or straight to the reward with No Ads */
export function watch(then) {
  if (save.noAds) return then();
  open("ad", { then });
}
/** give a reward and show it; its card packs open after it */
export function reward(props, then) {
  give(props.reward);
  open("reward", { ...props, then: () => openPacks(then) });
}
/** open the packs that wait in the save, one after another */
export function openPacks(then = homeNext) {
  if (!save.packs.length) return then();
  open("pack", { tier: save.packs[0], then: () => openPacks(then) });
}
export const starGoal = () => config.starChest;
export function claimStars() {
  const n = save.starStep;
  change((s) => {
    s.stars -= config.starChest;
    s.starStep++;
  });
  reward({ title: "Star Chest", art: "chest_star_l", open: "o1c", reward: starReward(n) });
}
export const bflyGoal = () => config.butterfly[save.bflyStep % config.butterfly.length];
export function claimBfly() {
  const i = save.bflyStep % BFLY.length,
    g = bflyGoal();
  change((s) => {
    s.bfly -= g;
    s.bflyStep++;
  });
  reward({ title: "Butterfly Chest", art: "chest_bfly", open: "o1d", reward: BFLY[i] });
}
export function claimStreak() {
  const c = STREAK[save.streakTaken];
  change((s) => {
    s.streakTaken++;
    if (s.streakTaken >= 20) {
      s.streakTaken = 0;
      s.streak = 0;
    }
  });
  reward({ title: c.name, art: c.art, open: c.open, reward: c.reward });
}

/** On the home screen: the new chapter, the chests that are full, the bonus of the day; one after another. */
export function homeNext() {
  if (still) return;
  setTimeout(() => {
    if (ui.screen !== "home" || ui.popups.some((p) => !p.leaving)) return;
    if (save.chapterGift) return open("chapter", { to: save.chapterGift });
    if (save.packs.length) return openPacks();
    if (save.stars >= starGoal()) return claimStars();
    if (save.bfly >= bflyGoal()) return claimBfly();
    if (save.level >= config.unlock.streak && streakReady() > 0) return claimStreak();
    if (save.level >= config.unlock.daily && save.daily.last !== today() && save.daily.shown !== today()) {
      change((s) => {
        s.daily.shown = today();
      });
      return open("daily");
    }
    if (save.level === 10 && !save.seen.rate) {
      change((s) => {
        s.seen.rate = 1;
      });
      return open("rate");
    }
  }, 350);
}
