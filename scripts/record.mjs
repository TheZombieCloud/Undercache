// Plays the demo build (demo/ + in-memory engine) through a whole day in a phone-sized
// headless Chrome: a video of the session, plus a still of every screen.
//
//   npm run record        # build the demo, then record
//
// Output: recordings/play.mp4 (or .webm without ffmpeg), recordings/stills/*.png and
// recordings/index.html to look at them all. Needs Chrome or Edge; ffmpeg is optional.
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { open, root } from './serve.mjs';

const out = join(root, 'recordings');
const stills = join(out, 'stills');
rmSync(stills, { recursive: true, force: true });
mkdirSync(stills, { recursive: true });

const PHONE = { width: 390, height: 780 };
// The map canvas, as in src/client/map.ts: its size in art pixels, where the map
// starts inside the border and margins, and how much of the island shows at once.
const TILE = 16;
const MAP_W = 182;
const MAP_H = 198;
const X0 = 13;
const Y0 = 11;
const VIEW_W = 166;
const VIEW_H = 184;

const { browser, base, close } = await open();
const shots = [];

const session = async (name, url, viewport, video, run) => {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    hasTouch: true,
    ...(video ? { recordVideo: { dir: join(out, 'raw'), size: viewport } } : {}),
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] page error: ${e.message}`));
  await page.goto(`${base}/${url}`);
  await page.waitForSelector(url.startsWith('flair') ? '.flair-sheet' : 'canvas');
  await page.waitForTimeout(1000);

  const mark = async (x, y) => {
    await page.evaluate(({ x, y }) => {
      const el = document.createElement('div');
      el.className = 'demo-tap';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      document.body.append(el);
      setTimeout(() => el.remove(), 700);
    }, { x, y });
  };
  const a = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    demo: (fn) => page.evaluate(fn),
    async still(label, caption) {
      const file = `${String(shots.length + 1).padStart(2, '0')}-${label}.png`;
      await page.screenshot({ path: join(stills, file) });
      shots.push({ file, caption });
      console.log(file);
    },
    async tap(text, after = 800, role = 'button') {
      const target = page.getByRole(role, { name: text }).first();
      const box = await target.boundingBox();
      if (!box) throw new Error(`No button "${text}"`);
      await mark(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(250);
      await target.tap();
      await page.waitForTimeout(after);
    },
    /** Where a cell is on screen now, and whether it is in the window, clear of the edges and the small chart. */
    async where(cell) {
      const canvas = page.locator('canvas').first();
      const box = await canvas.boundingBox();
      const [cx, cy] = (await canvas.getAttribute('data-cam')).split(',').map(Number);
      const { W } = await page.evaluate(() => window.__demo.grid);
      const k = box.width / MAP_W;
      const ax = X0 + (cell % W) * TILE + TILE / 2 - cx;
      const ay = Y0 + Math.floor(cell / W) * TILE + TILE / 2 - cy;
      const clear = ax >= X0 + 14 && ay >= Y0 + 14 && ax <= X0 + VIEW_W - 14 && ay <= Y0 + VIEW_H - 14 && !(ax >= 120 && ay >= 132);
      return { x: box.x + ax * k, y: box.y + ay * k, ax, ay, k, box, clear, cam: `${cx},${cy}` };
    },
    /** Drag the map by this many screen pixels, with a dot on the video where the finger is. */
    async drag(dx, dy, after = 350) {
      const box = await page.locator('canvas').first().boundingBox();
      const x = box.x + box.width * 0.45 - dx / 2;
      const y = box.y + box.height * 0.45 - dy / 2;
      await page.evaluate(({ x, y }) => {
        const el = document.createElement('div');
        el.className = 'demo-finger';
        el.id = 'demo-finger';
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        document.body.append(el);
      }, { x, y });
      await page.mouse.move(x, y);
      await page.mouse.down();
      const steps = 14;
      for (let i = 1; i <= steps; i++) {
        const px = x + (dx * i) / steps;
        const py = y + (dy * i) / steps;
        await page.mouse.move(px, py);
        await page.evaluate(({ px, py }) => {
          const el = document.getElementById('demo-finger');
          if (el) {
            el.style.left = `${px}px`;
            el.style.top = `${py}px`;
          }
        }, { px, py });
        await page.waitForTimeout(22);
      }
      await page.mouse.up();
      await page.evaluate(() => document.getElementById('demo-finger')?.remove());
      await page.waitForTimeout(after);
    },
    /** Drag the map until a cell is comfortably in view. */
    async bring(cell) {
      for (let i = 0; i < 8; i++) {
        const at = await a.where(cell);
        if (at.clear) return;
        // Aim to put it a little up and left of the middle, away from the small chart.
        const dx = Math.max(-170, Math.min(170, (X0 + VIEW_W * 0.42 - at.ax) * at.k));
        const dy = Math.max(-170, Math.min(170, (Y0 + VIEW_H * 0.42 - at.ay) * at.k));
        await a.drag(dx, dy);
        if ((await a.where(cell)).cam === at.cam) return; // the edge of the sheet: this is as far as it goes
      }
    },
    /** Tap one cell of the map, dragging it into view first. */
    async cell(cell, after = 700) {
      await a.bring(cell);
      const at = await a.where(cell);
      await mark(at.x, at.y);
      await page.waitForTimeout(250);
      await page.touchscreen.tap(at.x, at.y);
      await page.waitForTimeout(after);
    },
    // A find is acted out on the map before its card comes up, so a dig is given time for both.
    async dig(cell, after = 3600) {
      await a.cell(cell);
      await a.tap(/^Dig here/, after);
    },
  };
  await run(a);
  await context.close();
  if (video) {
    const raw = join(out, 'raw');
    const webm = readdirSync(raw).find((f) => f.endsWith('.webm'));
    const ffmpeg = process.env.FFMPEG ?? (existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg');
    const mp4 = join(out, `${name}.mp4`);
    const done = spawnSync(ffmpeg, ['-y', '-i', join(raw, webm), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-an', mp4]);
    if (done.status === 0) console.log(`${name}.mp4`);
    else {
      renameSync(join(raw, webm), join(out, `${name}.webm`));
      console.log(`${name}.webm (ffmpeg not found, kept as webm)`);
    }
    rmSync(raw, { recursive: true, force: true });
  }
};

// ---- the feed cards ----
// The feed gives a post's preview up to 512 pixels of height.
const CARD = { width: 390, height: 512 };
await session('card', 'splash.html?s=fresh', CARD, false, async (a) => {
  // The riddle is written out as you watch: wait for the end of it.
  await a.wait(3000);
  await a.still('feed-card', 'The daily post in the feed: the island as the old chart draws it, with everything that stands on it, and one riddle.');
});
await session('card-cache', 'splash.html?s=cache', CARD, false, async (a) => {
  await a.wait(3600);
  await a.still('cache-post', 'A cache a player hid is its own post, and what it shows is that player’s own island. The riddle is the title, and the comments are where people work it out.');
});

// ---- two short films: the preview as it arrives in the feed, and a dig ----
// Where a cell is on the preview's chart, on screen. The canvas says where the island's corner is and how big an art pixel is.
const onCard = async (a, cell) => {
  const canvas = a.page.locator('canvas').first();
  const box = await canvas.boundingBox();
  const [ox, oy, k] = (await canvas.getAttribute('data-at')).split(',').map(Number);
  const { W } = await a.demo(() => window.__demo.grid);
  return { x: box.x + (ox + (cell % W) * 6 + 3) * k, y: box.y + (oy + Math.floor(cell / W) * 6 + 3) * k };
};
const tapCard = async (a, cell, after) => {
  const at = await onCard(a, cell);
  await a.page.evaluate(({ x, y }) => {
    const el = document.createElement('div');
    el.className = 'demo-tap';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    document.body.append(el);
    setTimeout(() => el.remove(), 700);
  }, at);
  await a.wait(250);
  await a.page.touchscreen.tap(at.x, at.y);
  await a.wait(after);
};
// The riddle is written out, then a tap on the island marks the spot. (On Reddit the game opens at once; here the card stays, to show the mark.)
await session('preview', 'splash.html?s=fresh', CARD, true, async (a) => {
  const plan = await a.demo(() => window.__demo.plan);
  await a.wait(3600);
  await tapCard(a, plan.keeper, 3200);
});
// The preview on four other days, each a different world, to show the island moving: snow, embers, parrots, a river.
for (const [world, day] of [['frost', 9], ['volcano', 3], ['jungle', 1], ['desert', 15]]) {
  await session(`preview-${world}`, `splash.html?s=fresh&day=${day}`, CARD, true, async (a) => {
    await a.wait(7000);
  });
}
// What that tap opens: the game, looking at the spot, with it picked and one tap from a dig.
await session('picked', 'splash.html?s=fresh', PHONE, false, async (a) => {
  const plan = await a.demo(() => window.__demo.plan);
  await tapCard(a, plan.keeper, 300);
  await a.page.goto(a.page.url().replace('splash.html', 'game.html'));
  await a.page.waitForSelector('canvas');
  await a.wait(1500);
  await a.still('picked-in-feed', 'A spot tapped on the preview: the game opens looking at it, with it picked.');
});
await session('dig', 'game.html?s=fresh', PHONE, true, async (a) => {
  const plan = await a.demo(() => window.__demo.plan);
  await a.wait(400);
  await a.dig(plan.warm, 1700);
  await a.dig(plan.keeper, 4200);
});

// ---- players' islands in one short film: a visit to somebody's, then an island of your own and a cache on it ----
await session('isles', 'game.html?s=done', PHONE, true, async (a) => {
  const plan = await a.demo(() => window.__demo.plan);
  await a.wait(700);
  // Players' islands have a map of their own, a tab away from the Keeper's.
  await a.tap(/^Map$/, 2200);
  await a.tap('Players’ islands', 2200, 'tab');
  await a.tap(/u\/moss_wrangler’s island/, 2600);
  await a.dig(plan.theirs.cell, 3800);
  await a.tap(/Keep going/, 900);
  await a.tap(/^My island$/, 2600);
  await a.tap('Next island', 1700);
  await a.tap('Next island', 1700);
  await a.tap('Previous island', 1400);
  await a.tap(/^Settle on/, 2800);
  const where = await a.demo(() => window.__demo.yourSpot());
  await a.cell(where.cell);
  await a.tap('Place a thing', 1200);
  await a.page.locator('.guide button').nth(3).tap();
  await a.wait(600);
  await a.tap(/^Place the/, 1100);
  await a.drag(40, -32, 500);
  await a.tap('Put it here', 2000);
  const spot = await a.demo(() => window.__demo.yourSpot());
  await a.cell(spot.cell);
  await a.tap(/^Bury a cache$/, 900);
  await a.page.getByLabel('Your riddle').pressSequentially(spot.riddle, { delay: 14 });
  await a.wait(600);
  await a.tap(/Bury the cache/, 3000);
});

// ---- a whole day, from a first visit ----
await session('play', 'game.html?s=fresh', PHONE, true, async (a) => {
  const plan = await a.demo(() => window.__demo.plan);
  await a.wait(600);
  await a.still('first-visit', 'A first visit. The ground is uncharted, but the old chart draws what stands on the island: most of its things, in ink. Every island gives three digs.');

  // The island is bigger than the screen: drag it about.
  await a.drag(-150, -110, 500);
  await a.bring(plan.middle);
  await a.wait(500);
  await a.still('look-around', 'Every island is a different handful of the 284 kinds of thing there are: a piano, a rocket, whale bones, a cannon. Drag to look around. The small chart in the corner dots each one.');

  // The first riddle names a thing the roundabout way. Find it and tap it.
  await a.cell(plan.thing, 1400);
  await a.still('name-it', 'A riddle names the things it means. Tap anything on the map and the line under it says what it is.');

  // A dig near one of the Keeper's caches shows how far it is.
  await a.cell(plan.warm);
  await a.still('pick-a-spot', 'Tap a spot to select it, then press Dig here. Digs are scarce, so nothing happens by accident.');
  await a.tap(/^Dig here/, 1500);
  await a.still('first-dig', 'Each dig uncovers the ground around it. A hole within 3 steps of one of the Keeper’s caches shows how far away it is. Further than that, it shows nothing.');

  // Solve the first riddle: dig where it points.
  await a.dig(plan.keeper);
  await a.still('found', 'A find: the chest comes up out of the hole and throws its lid back, then the card shows what it was worth and turns what was inside face up.');
  // Sign its logbook: one of the ready lines.
  await a.tap('Sign the logbook', 1300);
  await a.still('logbook', 'The logbook: who found the cache, in order, each with the title they wear and the line they left. A finder signs with a ready line or their own words.');
  await a.tap('Thanks for the cache!', 500);
  await a.tap(/^Sign$/, 1300);
  await a.still('signed', 'Signed: your line is in the book with your name. Tap any name to see that player.');
  await a.tap(/^Close$/);

  // The riddles on the island: the Keeper's three, and nothing else.
  await a.tap(/^Riddles$/, 1000);
  await a.still('riddles', 'Every riddle on the day’s island: the Keeper’s three, an easy one, a tricky one and a hard one. Each links to the comments where it is talked over.');
  await a.tap(/^Close$/, 700);

  // The third dig is a miss, and that is the island's three digs.
  await a.cell(plan.keeper, 500); // tap the selected spot again to let go of it
  await a.cell(plan.cold);
  await a.tap(/^Dig here/, 2400);
  await a.still('day-done', 'When an island’s three digs are used: how it went, the next title in reach, and where there is more to dig. Every other island has three digs of its own, and a spare dig brings you back here from tomorrow.');
  // The button opens the Keeper's map: every island you have not dug on still has its three digs.
  await a.tap(/more islands?/, 2600);
  await a.still('map-digs', 'The Keeper’s map after a first island: a shovel for each dig an island still has for you.');
  // Players' islands have a map of their own, a tab away: your own island, and a few of other players' picked for you.
  await a.tap('Players’ islands', 2400, 'tab');
  await a.still('world-row', 'Players’ islands have a map of their own, apart from the Keeper’s: your island, and a few of other players’ picked for you today, the ones with a riddle nobody has solved first. “Sail further” shows others.');
  await a.tap(/u\/moss_wrangler’s island/, 2600);
  await a.still('hunting', 'On a player’s island your digs look for the cache whose riddle is showing. They come out of the two for players’ islands, drawn in blue, not out of the Keeper’s three.');
  await a.dig(plan.theirs.cell, 3600);
  await a.still('found-theirs', 'Work a player’s riddle out and the cache is yours. If the riddle was a good one you can give it your star. It is one button, and nobody has to.');
  await a.tap(/your star/, 1600);
  await a.still('star-given', 'A star is worth a second royalty to whoever wrote the riddle, and the riddle given the most stars in a day is crowned riddle of the day.');
  // Sign this one in your own words, and put the line under the riddle's post.
  await a.tap('Sign the logbook', 1300);
  await a.page.getByLabel('Your line in the logbook').pressSequentially('Rested on that step too. Lovely spot.', { delay: 22 });
  await a.tap(/^Sign$/, 1300);
  await a.still('sign-post', 'A cache hidden by a player has a post of its own. With one more tap, the line you signed with goes under it as your comment, so the riddle’s post fills with the people who solved it.');
  await a.tap(/under the riddle/, 1700);
  await a.tap(/^Close$/, 900);

  // An island of your own: pick one of three, then bury a cache on it.
  await a.tap(/^My island$/, 2200);
  await a.still('settle', 'Your own island. Three to choose from, each a different world, each shown whole and moving. “Three others” deals three more.');
  await a.tap('Next island', 1400);
  await a.still('settle-next', 'Whichever you settle on is yours for good.');
  await a.tap(/^Settle on/, 2800);
  await a.still('your-island', 'Your island: nothing on it is under fog for you, so any of it can go into a riddle. Everybody else sees it through the fog.');
  // Build on it: put a thing where you like.
  const where = await a.demo(() => window.__demo.yourSpot());
  await a.cell(where.cell);
  await a.still('build-spot', 'Tap any spot on your island: place a thing there, or bury a cache.');
  await a.tap('Place a thing', 1100);
  await a.page.locator('.guide button').nth(3).tap();
  await a.wait(500);
  await a.still('build-pieces', 'What you can place is what you know: the kinds in your field guide, and the kinds your island came with. Exploring other islands unlocks more.');
  await a.tap(/^Place the/, 1100);
  await a.still('build-hold', 'The thing is in your hand over the map: drag it where you want it. Green squares mean it fits there.');
  await a.tap('Put it here', 1800);
  await a.still('build-placed', 'Placed. Everything on your island is yours to move or take away, always. A riddle you wrote earlier goes on showing its finders the island as it was then.');
  const spot = await a.demo(() => window.__demo.yourSpot());
  await a.cell(spot.cell);
  await a.still('hide-pick', 'Burying a cache: tap any spot on your island.');
  await a.tap(/^Bury a cache$/, 900);
  await a.page.getByLabel('Your riddle').pressSequentially(spot.riddle, { delay: 22 });
  await a.wait(500);
  await a.still('hide-riddle', 'Then write the riddle. The sheet shows what stands near the spot, and marks in red anything a finder can’t see until they uncover it.');
  await a.tap(/Bury the cache/, 1800);
  await a.still('hidden', 'Your cache is on your island with your flag on it, and its riddle is a post. One a day. The first 50 players to bury one earn the Founder title.');
  await a.wait(1600);

  await a.tap(/^Me$/, 1100);
  await a.tap(/^Leaderboards/, 1300);
  await a.still('ranks-today', 'The finders’ boards, for today and for all time: points come from finding, and nothing else. Every name wears a title.');
  await a.tap('All time', 1200, 'tab');
  await a.still('ranks-all', 'The all-time board. The tag beside a name is the title that player wears. The higher its tier the more is made of it: a trim, then a silver frame with a moving sheen, then gold with a crown.');
  await a.tap('Hiders', 1200, 'tab');
  await a.still('ranks-hiders', 'Hiders have a board of their own, ranked by royalties: one for each different player who finds a cache of theirs, once a week. Hiding can’t move anyone up the finders’ boards.');
  await a.tap('Riddles', 1400, 'tab');
  await a.still('ranks-riddles', 'The riddles board: yesterday’s riddle of the day on top, then the riddles finders gave the most stars this week. It is where a good riddle gets read.');
  await a.tap('Hiders', 1200, 'tab');
  await a.tap('u/tidepool_tess', 1500);
  await a.still('player', 'Tap any name to see that player. This one wrote yesterday’s riddle of the day and wears Laureate for it: a top-tier title, so it is gold.');
  await a.tap(/^Close$/);

  await a.tap(/^Me$/, 1300);
  await a.still('titles', 'Your page: the title you wear, and eight ladders, one short row each, with the rung you hold and the next one.');
  await a.tap('Change', 900);
  await a.tap(/^Wear Finder/, 1700);
  await a.still('wear', 'You choose which title to wear. It is shown beside your name in the game, and it is your flair on Reddit.');
  await a.tap(/^Close$/, 900);
});

// ---- the world map, a few days in ----
await session('world', 'game.html?s=world', PHONE, false, async (a) => {
  await a.tap(/World map/, 2200);
  await a.still('world-map', 'The world map: the Keeper’s archipelago, which grows by an island a day. Each island shows how much of it you have charted, how many of its caches you have found, and a shovel for each dig it still has for you. An island gets your seal when you have found all three of the Keeper’s caches on it, and a gold tag while something rare is still buried there.');
  await a.tap(/, island 10:/, 2200);
  await a.still('older-island', 'Sail to any island. What you charted there is still charted, its caches are still buried, and it has three digs of its own for you.');
});

// ---- your own island, a week in ----
await session('home', 'game.html?s=home', PHONE, false, async (a) => {
  await a.wait(600);
  await a.still('home-week', 'Your island a week in: three caches, each with your flag. A red cross is a square where a visitor dug for one of them and didn’t find it, so you can see how your riddles are read.');
  await a.tap(/^Riddles$/, 1100);
  await a.still('home-riddles', 'How your caches are doing: who found each, and how many digs it has cost.');
  await a.tap(/^Close$/, 700);
  // Move a thing that was there when your caches were buried.
  const thing = await a.demo(() => window.__demo.yourThing());
  const to = await a.demo(() => window.__demo.yourSpot());
  await a.cell(thing);
  await a.still('build-thing', 'Tap a thing on your island: move it or take it away.');
  await a.tap(/^Move$/, 700);
  await a.cell(to.cell);
  await a.tap('Put it here', 900);
  await a.still('build-moved', 'Moved, although a cache was buried while it stood there. Your older riddles still show their finders where it was.');
});

// ---- the same island for two riddles: one written before its owner rearranged it, one after ----
await session('card-past', 'splash.html?s=past', CARD, false, async (a) => {
  await a.wait(3600);
  await a.still('past-then', 'An old riddle’s post: the island as it was when the riddle was written.');
});
await session('card-pastnow', 'splash.html?s=pastnow', CARD, false, async (a) => {
  await a.wait(3600);
  await a.still('past-now', 'The same island on her newest riddle’s post: as it is now, after she moved, removed and added things.');
});
await session('past', 'game.html?s=past', PHONE, false, async (a) => {
  await a.wait(900);
  await a.still('asit', 'Hunting the old riddle in the game: one line under it says the island is shown as it was.');
  await a.tap(/^Riddles$/, 1100);
  await a.page.getByRole('button', { name: /Older riddles/ }).scrollIntoViewIfNeeded();
  await a.wait(500);
  await a.still('riddles-older', 'A player’s island lists three riddles: the ones you can still find, newest first. The rest are one tap away, and none is ever removed.');
});
await session('card-home', 'splash.html?s=home', CARD, false, async (a) => {
  await a.wait(3000);
  await a.still('home-post', 'The post of a cache you buried, as you see it yourself in the feed: your island, and how many have found it.');
});

// ---- coming back to a royalty ----
await session('royalty', 'game.html?s=royalty', PHONE, false, async (a) => {
  await a.still('royalty', 'Coming back later: other players found the cache you hid, one of them gave its riddle a star, and the royalties earned you a title.');
});

// ---- a week in: the titles you hold, and the shelf of your own caches ----
await session('vet', 'game.html?s=vet', PHONE, false, async (a) => {
  await a.tap(/^Me$/, 1300);
  await a.still('week-in', 'A week in. The flair carries the number that earned it, and there is always a next rung close by: one more find, one more day.');
  // Open one ladder to see every rung.
  await a.page.locator('.ladder summary').nth(2).tap();
  await a.wait(600);
  await a.still('ladder-open', 'Tap a ladder and it opens to show every rung as the tag it gives, so the gold one at the top is always in sight.');
  await a.tap('Keepsakes', 1300, 'tab');
  await a.page.locator('.sheet .tabs').first().evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await a.wait(600);
  await a.still('keepsakes', 'Keepsakes: each of the Keeper’s caches holds one of 24, the same one for everybody who finds it. The ones you are missing show only their shape, so you know what to ask around for.');
  await a.tap('Guide', 1300, 'tab');
  await a.page.locator('.sheet .tabs').first().evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await a.wait(600);
  await a.still('guide', 'The field guide: every kind of thing you have uncovered anywhere. What is in it is what you can place on your own island.');
  await a.tap('Caches', 1400, 'tab');
  // The tab opens on the riddles you solved. The caches you hid are beside it.
  await a.tap(/^Hidden/, 1000, 'tab');
  await a.page.locator('.sheet .tabs').first().evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await a.wait(600);
  await a.still('your-caches', 'Every cache you hid stays on your shelf, with the last line signed in its logbook, for good.');
  await a.tap(/^Logbook \(10\)/, 1500);
  await a.still('full-logbook', 'A full page of a logbook: ten names in the order they found it, each with their title and their line. A logbook has no last line: a found cache stays buried for good.');
  await a.tap(/^Close$/, 900);
  // Somebody else's page: the whole set.
  await a.tap(/^Me$/, 1100);
  await a.tap(/^Leaderboards/, 1300);
  await a.tap('All time', 1200, 'tab');
  await a.tap('u/lantern_lou', 1500);
  await a.tap('Keepsakes', 1300, 'tab');
  await a.still('full-set', 'Anyone’s page shows what they hold. This player has all 24: common ones turn up everywhere, and the rare four mostly behind the hardest riddles.');
});

// ---- a season in: what the top of a ladder looks like ----
await session('legend', 'game.html?s=legend', PHONE, false, async (a) => {
  await a.tap(/^Me$/, 1500);
  await a.still('gold', 'A season in. The top rung of a ladder is gold whatever it was earned for: the crest gets rays, the tag shimmers, and on Reddit the flair turns gold with a crown.');
  await a.tap('Change', 1000);
  await a.still('gold-choose', 'Every title you could wear, each in its tier.');
});

// ---- every title by tier: filmed, because the upper tiers move. The still is the film's first frame. ----
await session('flair', 'flair.html', { width: 900, height: 1740 }, true, async (a) => {
  await a.wait(1200);
  await a.still('every-title', 'Every title by tier. Left: the tag in the game. Right: the same title as flair on Reddit, which can only be one colour and one line of text, so the tier is stars and, at the top, a crown on gold.');
  await a.wait(4200);
});
{
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/sprites.html?things`);
  await page.waitForSelector('canvas');
  const file = `${String(shots.length + 1).padStart(2, '0')}-things.png`;
  await page.screenshot({ path: join(stills, file), fullPage: true });
  shots.push({ file, caption: 'Things that can stand on an island, in colour and as the old chart draws them in ink. There are 284 kinds, and an island gets 27 to 50 of them.' });
  console.log(file);
  await page.close();
}

// ---- the art on its own ----
{
  const page = await browser.newPage({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/sprites.html`);
  await page.waitForSelector('canvas');
  const file = `${String(shots.length + 1).padStart(2, '0')}-sprites.png`;
  await page.screenshot({ path: join(stills, file), fullPage: true });
  shots.push({ file, caption: 'Every sprite, enlarged. Each is drawn by hand as rows of colours, shown on grass, on sand, and as the ink drawing used for things seen through the fog.' });
  console.log(file);
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/sprites.html?keeps`);
  await page.waitForSelector('canvas');
  const file = `${String(shots.length + 1).padStart(2, '0')}-keepsake-art.png`;
  await page.screenshot({ path: join(stills, file), fullPage: true });
  shots.push({ file, caption: 'All 24 keepsakes, enlarged, with how common each is.' });
  console.log(file);
  await page.close();
}

await close();

const page = `<!doctype html>
<meta charset="utf-8" />
<title>Undercache recordings</title>
<style>
  body { margin: 0; padding: 24px; background: #1f3533; color: #fff3d6; font: 16px/1.4 system-ui, sans-serif; }
  h1 { margin: 0 0 4px; }
  p { margin: 0 0 16px; max-width: 70ch; }
  video { width: 390px; max-width: 100%; display: block; border: 3px solid #2b2118; background: #000; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; margin-top: 24px; }
  figure { margin: 0; }
  img { width: 100%; display: block; border: 3px solid #2b2118; }
  figcaption { margin-top: 6px; font-size: 14px; color: #d5e3da; }
</style>
<h1>Undercache</h1>
<p>Recorded from the demo build: the real client and the real game rules, with made-up players. One whole day, from a first visit.</p>
<video src="play.mp4" controls muted playsinline></video>
<div class="grid">
${shots.map((s) => `  <figure><img src="stills/${s.file}" alt="" /><figcaption>${s.caption}</figcaption></figure>`).join('\n')}
</div>
`;
writeFileSync(join(out, 'index.html'), page);
writeFileSync(join(out, 'shots.json'), JSON.stringify(shots, null, 2));
console.log('recordings/index.html');
