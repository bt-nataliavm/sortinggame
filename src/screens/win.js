import { html, Pic, Bar, Button, Ribbon, t, useStore } from "../ui/kit.js";
import { useEffect, useState } from "../../vendor/htm-preact.js";
import { config } from "../core/config.js";
import { save, still } from "../core/save.js";
import { ui, go } from "../core/ui.js";
import { give } from "../core/rewards.js";
import { watch, starGoal, bflyGoal } from "../popups/flow.js";
import * as vfx from "../game/vfx.js";
import { sound } from "../core/sound.js";

export function Win() {
  useStore();
  const p = ui.props,
    [on, set] = useState(still),
    [gone, leave] = useState(false),
    per = config.perChapter,
    done = ((p.n - 1) % per) + 1;
  const mid = () => document.getElementById("stage").offsetHeight / 2;
  useEffect(() => {
    if (still) return;
    const a = setTimeout(() => {
      set(true);
      for (let i = 0; i < Math.min(8, p.stars); i++)
        vfx.fly("star", [196, 220], [276, mid() + 90], { delay: i * 0.07, done: () => sound.star() });
      for (let i = 0; i < Math.min(6, p.bfly); i++)
        vfx.fly("bfly_one", [196, 220], [112, mid() + 90], { delay: 0.2 + i * 0.08, flap: true });
      vfx.confetti(393, 40);
    }, 700);
    return () => clearTimeout(a);
  }, []);
  const claim = (k) => {
    if (gone) return;
    leave(true);
    if (k > 1) give({ gems: p.gems });
    sound.coin();
    const y = document.getElementById("stage").offsetHeight - 170;
    for (let i = 0; i < 8; i++) vfx.fly("gem", [196, y], [225, 45], { delay: i * 0.05, size: 30, done: i % 3 ? null : () => sound.coin() });
    setTimeout(() => go("home"), 1100);
  };
  const S = (n) => (on ? n.now : n.was),
    stars = { was: p.before.stars, now: p.before.stars + p.stars },
    bf = { was: p.before.bfly, now: p.before.bfly + p.bfly };
  return html`<div class="win"><div class="paws"></div><div class="top end"><span class="pill gems"><${Pic} n="gem" h="34"/><b class="t-extrabold-16">${save.gems - (gone ? 0 : p.gems)}</b></span></div>
    <div class="winhead"><${Pic} n="flare_gold" w="300" cls="flare"/><${Pic} n="corgi_tongue" h="150" cls="float"/><${Ribbon} tone="blue" w="356">${t("Level Complete!")}<//>${p.fresh && html`<${Bar} value=${on ? done : done - 1} max=${per} end="giftbox" w="170" h="30"/>`}</div>
    <div class="winchests"><div><${Pic} n="chest_bfly" w="122"/><${Bar} value=${S(bf)} max=${bflyGoal()} icon="butterfly" tone="pink" w="120" h="28"/>${p.bfly > 0 && html`<b class="t-extrabold-20 out plus">+${p.bfly}</b>`}</div><div><${Pic} n="chest_star" w="122"/><${Bar} value=${S(stars)} max=${starGoal()} icon="star" w="120" h="28"/><b class="t-extrabold-20 out plus">+${p.stars}</b></div></div>
    <div class="winbtns"><${Button} size="xl" disabled=${gone} onClick=${() => claim(1)}>${t("Claim")} <${Pic} n="gem" h="36"/>${p.gems}<//>${p.fresh && html`<${Button} size="s" kind="green" ad disabled=${gone} onClick=${() => watch(() => claim(2))}>Double <${Pic} n="gem" h="26"/>${p.gems * 2}<//>`}</div></div>`;
}
