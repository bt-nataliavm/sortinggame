/* Tests the published game as an app, from a /sortinggame/ folder as on GitHub Pages: it can be installed, every file is kept, it
   plays offline, and a new version is put on at the next opening but never in a level. Needs Playwright. */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { appendFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require("playwright");
} catch {
  pw = require(join(execSync("npm root -g").toString().trim(), "playwright"));
}
const root = resolve(import.meta.dirname, ".."),
  dir = await mkdtemp(join(tmpdir(), "pwa-")),
  dist = () => execSync(`node ${join(root, "tools/dist.mjs")} ${dir}/site`).toString();
const TYPE = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
let up = true,
  stale = "", // a file the host still answers with an old copy
  asked = [];
const server = createServer(async (q, r) => {
  if (!up) return q.socket.destroy();
  const path = q.url
    .split("?")[0]
    .replace(/^\/sortinggame\//, "")
    .replace(/^$/, "index.html");
  asked.push(path);
  try {
    if (!q.url.startsWith("/sortinggame/")) throw 0;
    const b = await readFile(join(dir, "site", path));
    r.writeHead(200, { "content-type": TYPE[extname(path)] || "application/octet-stream", "cache-control": "max-age=600" });
    r.end(path === stale ? b + "/* old */" : b);
  } catch {
    r.writeHead(404).end();
  }
}).listen(0);
const url = `http://localhost:${server.address().port}/sortinggame/`;
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
const ready = (p) => p.waitForSelector("body[data-ready]");
const version = (p) => p.evaluate(() => document.documentElement.dataset.version);
const state = (p) =>
  p.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    return { active: !!r?.active, waiting: !!r?.waiting, installing: !!r?.installing };
  });
const until = async (p, f, what) => {
  for (let i = 0; i < 150; i++) {
    if (await f(await state(p))) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("waited too long: " + what);
};
const publish = async (n) => {
  dist();
  await appendFile(join(dir, "site/styles/app.css"), `/* ${n} */`);
  // stamp it again, as a real change would
  const list = join(dir, "site/sw.js"),
    { createHash } = await import("node:crypto"),
    { writeFile } = await import("node:fs/promises"),
    h = (b) => createHash("sha256").update(b).digest("hex").slice(0, 16);
  let sw = await readFile(list, "utf8");
  const page = (await readFile(join(dir, "site/index.html"), "utf8")).replace(/data-version="\w+"/, `data-version="${n}"`);
  await writeFile(join(dir, "site/index.html"), page);
  sw = sw.replace(/"styles\/app\.css":"\w+"/, `"styles/app.css":"${h(await readFile(join(dir, "site/styles/app.css")))}"`);
  sw = sw.replace(/"index\.html":"\w+"/, `"index.html":"${h(page)}"`);
  await writeFile(list, sw);
};
const ok = (t) => console.log("ok  " + t);
try {
  console.log(dist().trim());
  let page = await ctx.newPage();
  const errors = [];
  ctx.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await ready(page);
  await until(page, (s) => s.active, "the first install");
  const cdp = await ctx.newCDPSession(page);
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  assert.deepEqual(
    installabilityErrors.filter((e) => e.errorId !== "in-incognito"),
    [],
  );
  const man = await cdp.send("Page.getAppManifest");
  assert.deepEqual(man.errors, []);
  ok("the browser offers to install it");

  // offline: open it, and load every file of the game
  up = false;
  await page.close();
  page = await ctx.newPage();
  await page.goto(url + "?level=30");
  await ready(page);
  const missing = await page.evaluate(async () => {
    const files = (await (await caches.open("sorting-game")).keys()).map((r) => r.url.split("?")[0]);
    const bad = [];
    for (const f of files) if (!(await fetch(f).catch(() => ({}))).ok) bad.push(f);
    return { bad, n: files.length };
  });
  assert.deepEqual(missing.bad, []);
  assert.equal(await page.evaluate(() => game.ui.screen), "game");
  assert.ok(
    await page.evaluate(async () => {
      await Promise.all([...document.images].map((i) => i.decode()));
      return document.images.length > 5;
    }),
  );
  ok(`offline: level 30 opens, and all ${missing.n} files are there`);

  // a new version while in a level: it waits
  up = true;
  await publish("v2");
  asked = [];
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration()).update();
  });
  await until(page, (s) => s.waiting, "version 2 to download");
  assert.deepEqual(asked.filter((f) => f !== "sw.js").sort(), ["index.html", "styles/app.css"]);
  ok("a new version downloads only the files that changed");
  const hide = (p) =>
    p.evaluate(() => {
      Object.defineProperty(document, "hidden", { value: true, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
  await hide(page);
  await page.waitForTimeout(500);
  assert.notEqual(await version(page), "v2");
  assert.ok((await state(page)).waiting);
  ok("it does not interrupt a level");
  await page.close();
  page = await ctx.newPage();
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.version === "v2" && document.body.dataset.ready, null, {
    timeout: 8000,
  });
  assert.equal(await page.evaluate(() => game.save.level), 30);
  ok("the next opening has it, with the progress kept");

  // the host still answers with an old file: no half-updated game
  await publish("v3");
  stale = "styles/app.css";
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration()).update().catch(() => {});
  });
  await until(page, (s) => !s.installing, "version 3 to fail");
  assert.ok(!(await state(page)).waiting);
  stale = "";
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration()).update();
  });
  await until(page, (s) => s.waiting, "version 3 to download");
  ok("a release that is only half there is not used, and is fetched again later");
  await page.evaluate(() => game.go("home")); // closes the daily bonus
  await hide(page).catch(() => {});
  await page.waitForFunction(() => document.documentElement.dataset.version === "v3" && document.body.dataset.ready, null, {
    timeout: 8000,
  });
  ok("left on the home screen, it changes in the background");
  await page.waitForTimeout(500);
  const left = await page.evaluate(async () => (await (await caches.open("sorting-game")).keys()).length);
  assert.equal(left, missing.n);
  ok("the old files are cleared");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  await rm(dir, { recursive: true, force: true });
}
