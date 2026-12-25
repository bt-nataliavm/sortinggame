# Sorting Game

A goods-sort puzzle: put three of the same item on one shelf to clear them, empty every shelf before the time runs out. 50 levels in
10 chapters, from a cafe to the Swiss Alps. Runs in any browser, made for a phone held upright. No build step to work on it.

    npm start            # http://localhost:8080
    npm run check        # a robot plays every level and reports how often it wins; then random games test the rules

    npm run look         # photographs every screen, popup and level into /tmp/look and measures them (needs Playwright)

    npm run dist         # the published game in dist/: the same files, and the service worker for offline play
    npm run pwa          # tests installing, offline play and moving to a new version (needs Playwright)

Every push to `main` publishes `dist/`. It installs from the browser (Android: Install app; iPhone: Share, Add to Home Screen) and plays
offline. A new version downloads in the background and is put on at the next opening, or when the game is left on the home screen.

`?level=20` opens a level. `?frame=<id>` opens a fixed picture of a screen or popup (the list is in `src/frames.js`), with nothing saved.

| Where | What |
| --- | --- |
| `src/core/config.js` | every number to tune: prices, unlock levels, times, rewards of a win |
| `src/core/rewards.js` | chests, daily bonus, lucky spin and card packs |
| `src/game/engine.js` | the rules, without a screen |
| `src/game/levels.js` | the 50 levels, written by `tools/levels.mjs` |
| `src/game/board.js`, `play.js`, `vfx.js` | the shelves on screen, one go at a level, the particles |
| `src/sw.js`, `src/core/pwa.js` | offline play and new versions, in the published game only |
| `src/screens`, `src/popups`, `src/ui/kit.js` | the interface; one function for each component |
| `styles/tokens.css` | the palette and the text styles |
| `styles/app.css` | buttons, popups and the rest of the kit; `home`, `collection`, `chests` and `game` style their screens |
| `art/` | the pictures, exported from the design file |

`.claude/agents/visual-check.md` is an agent for Claude Code that takes those pictures and lists the visual bugs in them: ask Claude to
run the visual-check agent.

Purchases and ads are stand-ins: no payment is taken and no ad is loaded. Progress is kept in the browser's local storage.
