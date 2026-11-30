// Records marketing/featuring.mp4: the real demo game being played, filling the picture, with a card to open
// and close on. Reddit's limits for the featuring video: 3:2, 1000 to 1500 px wide, 6 to 15 seconds, under 3 MB.
//   npm run demo && node marketing/render.mjs && node marketing/video.mjs
// Needs Chrome or Edge, and ffmpeg (C:/ffmpeg/bin/ffmpeg.exe, on the path, or FFMPEG).
//
// The game is built for a tall phone. For this wide picture its own parts are laid side by side (WIDE below):
// the map on the left, and the riddle and the Dig button on the right, drawn large enough to read when the film
// is shown small. Nothing is drawn over it and no words are added: what is on screen is the game.
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { open } from '../scripts/serve.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const W = 1500;
const H = 1000;
/** The window the game runs in. The page draws it at twice its size. */
const GAME = { width: 750, height: 500 };
/**
 * Reddit shows the film in a wider shape in some places and cuts off its top and bottom. Everything that has to
 * be seen sits between these two heights of the picture: the riddle, the digs, the Dig button, the card that
 * comes up on a find, and the part of the map where the digging is done.
 */
const SAFE = [170, 830];
/** How far down the game's window the map's top edge is. Its top ruler and bottom border are what the cut takes. */
const MAP_TOP = 42;
const MAX_SECONDS = 14;
/**
 * Which of the demo's islands to film. This one is bright (a rainbow, a river, green ground), and its easy riddle
 * is short and can be worked out by looking: "It is fed letters all day long and has never read one" is the
 * red postbox on the map.
 */
const DAY = 4;
const ffmpeg = process.env.FFMPEG ?? (existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg');
// The map canvas, as in src/client/map.ts: its size in art pixels, where the map starts
// inside the border and margins, and how much of the island shows at once.
const TILE = 16;
const MAP_W = 182;
const MAP_H = 198;
const X0 = 13;
const Y0 = 11;
const VIEW_W = 166;

/**
 * The game's parts side by side, and its words made big enough to read where Reddit shows the film small.
 *
 * The map's box is given exactly the room the game needs to draw it at two screen pixels to one of its art
 * (src/client/game.tsx, useScale): the page then makes that four. Beside it are only the two things a viewer has
 * to read, each drawn larger than life: the riddle (letters 76 pixels high in the film) and the Dig button
 * (66). The small print goes, because at that size it is specks: the island's name and score, the line under
 * the map, the word of what a dig did, and on the card that comes up for a find, everything under the points.
 * The larger sizes are whole steps of the game's own pixel, so its drawn borders stay even.
 */
const WIDE = `
  .app { max-width: none !important; position: relative; padding: 0 18px 0 ${MAP_W * 2 + 12 + 22}px !important; justify-content: center; gap: 14px !important; }
  .map-wrap { position: absolute; left: 4px; top: ${MAP_TOP - 7}px; width: ${MAP_W * 2 + 12}px; height: ${MAP_H * 2 + 14}px; margin: 0 !important; }
  .top, .hint, nav.bar, .bulletin { display: none !important; }
  .riddle { zoom: 2; flex: none; grid-template-columns: 1fr !important; min-height: 0 !important; }
  .riddle .turn, .riddle .meta { display: none !important; }
  .btn.dig { zoom: 1.5; flex: none; }
  .found-card { zoom: 1.5; max-width: 280px !important; }
  .found-card .inside, .found-card .soft, .found-card .earned, .found-card .row { display: none !important; }
  /* The riddle is where to look first: a gold line round it comes and goes twice. */
  .riddle.look { outline: 2px solid transparent; outline-offset: 1px; animation: look 0.7s steps(2, jump-none) 2; }
  @keyframes look { from { outline-color: #f2bd48; } to { outline-color: transparent; } }
`;

const { browser, base, close } = await open();
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(pathToFileURL(join(here, 'video.html')).href);
await page.evaluate((url) => window.V.load(url), `${base}/game.html?s=fresh&day=${DAY}`);
const game = page.frameLocator('#game');
await game.locator('canvas').first().waitFor();
await page.evaluate(() => document.fonts.ready);
const frame = page.frames().find((f) => f.url().includes('game.html'));
await frame.waitForFunction(() => window.__demo?.plan);
await frame.addStyleTag({ content: WIDE });
const plan = await frame.evaluate(() => window.__demo.plan);
await page.waitForTimeout(1200);
const size = await frame.evaluate(() => {
  const r = document.querySelector('canvas').getBoundingClientRect();
  return [Math.round(r.width), Math.round(r.height)];
});
if (size[0] !== MAP_W * 2 || size[1] !== MAP_H * 2) console.log(`the map is ${size.join(' x ')}, not ${MAP_W * 2} x ${MAP_H * 2}: its pixels will not be even`);

/** The part of the map between the cuts, in the map's own art pixels from its top. */
const BAND = SAFE.map((y) => (y / (W / GAME.width) - MAP_TOP) / 2);
/** Says so if any of these parts of the game reaches past the cuts. */
const inBand = async (selectors) => {
  for (const selector of selectors) {
    const box = await frame.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [r.top, r.bottom];
    }, selector);
    if (!box) continue;
    const [top, bottom] = box.map((y) => Math.round(y * (W / GAME.width)));
    if (top < SAFE[0] || bottom > SAFE[1]) console.log(`${selector} runs from ${top} to ${bottom}, outside ${SAFE.join(' to ')}`);
  }
};

// A place in the game, as a place on the page.
const toPage = async (x, y) => {
  const box = await page.locator('#game').boundingBox();
  const k = box.width / GAME.width;
  return [box.x + x * k, box.y + y * k];
};
/** Where a cell of the island is inside the game now, and whether it is in the window, clear of the edges and the small chart. */
const where = (cell) =>
  frame.evaluate(
    ({ cell, TILE, MAP_W, X0, Y0, VIEW_W, lo, hi }) => {
      const canvas = document.querySelector('canvas');
      const box = canvas.getBoundingClientRect();
      const [cx, cy] = canvas.getAttribute('data-cam').split(',').map(Number);
      const { W } = window.__demo.grid;
      const k = box.width / MAP_W;
      const ax = X0 + (cell % W) * TILE + TILE / 2 - cx;
      const ay = Y0 + Math.floor(cell / W) * TILE + TILE / 2 - cy;
      const clear = ax >= X0 + 14 && ay >= lo && ax <= X0 + VIEW_W - 14 && ay <= hi && !(ax >= 120 && ay >= 132);
      return { x: box.x + ax * k, y: box.y + ay * k, ax, ay, k, mid: [box.x + box.width * 0.45, box.y + box.height * 0.45], clear, cam: `${cx},${cy}` };
    },
    { cell, TILE, MAP_W, X0, Y0, VIEW_W, lo: BAND[0] + 28, hi: BAND[1] - 24 }
  );
const mark = (x, y) =>
  frame.evaluate(({ x, y }) => {
    const el = document.createElement('div');
    el.className = 'demo-tap';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.append(el);
    setTimeout(() => el.remove(), 700);
  }, { x, y });
/** Drag the map by this many of the game's own pixels. */
const drag = async (dx, dy) => {
  const at = await where(0);
  const [x0, y0] = await toPage(at.mid[0] - dx / 2, at.mid[1] - dy / 2);
  const [x1, y1] = await toPage(at.mid[0] + dx / 2, at.mid[1] + dy / 2);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x1, y1, { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(300);
};
/** Drag the map until a cell is comfortably in view. */
const bring = async (cell) => {
  for (let i = 0; i < 8; i++) {
    const at = await where(cell);
    if (at.clear) return;
    const dx = Math.max(-170, Math.min(170, (X0 + VIEW_W * 0.42 - at.ax) * at.k));
    const dy = Math.max(-170, Math.min(170, ((BAND[0] + BAND[1]) / 2 + 6 - at.ay) * at.k));
    await drag(dx, dy);
    if ((await where(cell)).cam === at.cam) return; // the edge of the sheet: this is as far as it goes
  }
};
const tapCell = async (cell) => {
  const at = await where(cell);
  await mark(at.x, at.y);
  await page.waitForTimeout(250);
  const [px, py] = await toPage(at.x, at.y);
  await page.touchscreen.tap(px, py);
  await page.waitForTimeout(700);
};
const dig = async () => {
  const button = game.getByRole('button', { name: /^Dig here/ }).first();
  await button.waitFor();
  const at = await button.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await mark(at.x, at.y);
  await page.waitForTimeout(300);
  await button.evaluate((el) => el.click()); // a pointer click misses, because the game is drawn larger than life
};

// Behind the card: bring the two spots into view, so the film does not spend its seconds on dragging.
await bring(plan.keeper);
if (!(await where(plan.warm)).clear) await bring(plan.warm);
await page.waitForTimeout(400);
for (const [name, cell] of [['the first spot', plan.warm], ['the cache', plan.keeper]]) {
  const at = await where(cell);
  if (!at.clear) console.log(`${name} is not in view (${Math.round(at.ax)}, ${Math.round(at.ay)}, map at ${at.cam})`);
}

await inBand(['.riddle', '.btn.dig']);

// ---- record ----
const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  frames.push({ data, t: metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H });

await page.waitForTimeout(900); // the card, with the name
await page.evaluate(() => window.V.open());
await page.waitForTimeout(500);
// The riddle first.
await frame.evaluate(() => document.querySelector('.riddle').classList.add('look'));
await page.waitForTimeout(1700);
// A dig beside the cache: the hole says how many steps away it is.
await tapCell(plan.warm);
await dig();
await page.waitForTimeout(2300);
// Then the spot the riddle means.
await tapCell(plan.keeper);
await dig();
await page.waitForTimeout(700);
await page.evaluate(() => window.V.hit());
await game.locator('.found-card h2').waitFor({ timeout: 60000 });
await page.waitForTimeout(350);
await inBand(['.found-card']);
await page.waitForTimeout(1900);
await page.evaluate(() => window.V.close());
await page.waitForTimeout(2000);
const endT = Date.now() / 1000;
await cdp.send('Page.stopScreencast');
await close();

// ---- encode ----
const dir = join(tmpdir(), `undercache-feat-${process.pid}`);
mkdirSync(dir, { recursive: true });
const seconds = endT - frames[0].t;
const speed = Math.max(1, seconds / MAX_SECONDS); // only ever speeds up, and only to fit the limit
const lines = ['ffconcat version 1.0'];
frames.forEach((f, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`;
  writeFileSync(join(dir, name), Buffer.from(f.data, 'base64'));
  lines.push(`file '${name}'`, `duration ${Math.max(0.001, ((frames[i + 1]?.t ?? endT) - f.t) / speed).toFixed(4)}`);
});
lines.push(`file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'`);
writeFileSync(join(dir, 'list.txt'), lines.join('\n'));
const out = join(here, 'featuring.mp4');
const r = spawnSync(
  ffmpeg,
  ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-vf', `fps=30,scale=${W}:${H}:flags=neighbor`, '-t', String(MAX_SECONDS + 0.4),
    '-c:v', 'libx264', '-preset', 'veryslow', '-crf', process.env.CRF ?? '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out],
  { cwd: dir, encoding: 'utf8' }
);
rmSync(dir, { recursive: true, force: true });
if (r.status !== 0) throw new Error(r.stderr);
console.log(`${frames.length} frames, ${seconds.toFixed(1)}s recorded, x${speed.toFixed(2)}, ${(statSync(out).size / 1e6).toFixed(2)} MB`);
