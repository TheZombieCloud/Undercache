// Films and stills of how digs are counted, into recordings/digs.
//
//   npm run demo && node scripts/look-digs.mjs            # the rule as it is
//   npm run demo && node scripts/look-digs.mjs before     # only the first film, named "before" (run on the old build)
//   npm run demo && node scripts/look-digs.mjs summary    # only the sessions named (after, spare, card-back, summary)
//
// Each island gives three digs of its own. When they are used, a player can come back from the next day with a
// spare dig, two a day. The films show: three digs used and another island still open, then a spare dig a day later.
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { open, root } from './serve.mjs';

const before = process.argv.includes('before');
const named = process.argv.slice(2).filter((a) => a !== 'before');
/** True for a session that was asked for: any of them, when none is named. */
const want = (name) => named.length === 0 || named.includes(name);
const out = join(root, 'recordings', 'digs');
mkdirSync(out, { recursive: true });

const PHONE = { width: 390, height: 780 };
const CARD = { width: 390, height: 512 };
// The map canvas, as in src/client/map.ts.
const TILE = 16;
const MAP_W = 182;
const X0 = 13;
const Y0 = 11;
const VIEW_W = 166;
const VIEW_H = 184;

const { browser, base, close } = await open();

const session = async (name, url, viewport, video, run) => {
  const raw = join(out, `raw-${name}`);
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, ...(video ? { recordVideo: { dir: raw, size: viewport } } : {}) });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] page error: ${e.message}`));
  await page.goto(`${base}/${url}`);
  await page.waitForSelector('canvas');
  await page.waitForTimeout(1000);

  const mark = (x, y) =>
    page.evaluate(({ x, y }) => {
      const el = document.createElement('div');
      el.className = 'demo-tap';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      document.body.append(el);
      setTimeout(() => el.remove(), 700);
    }, { x, y });
  const a = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    demo: (fn, arg) => page.evaluate(fn, arg),
    async still(label) {
      await page.screenshot({ path: join(out, `${label}.png`) });
      console.log(`${label}.png`);
    },
    async tap(text, after = 800, role = 'button') {
      const target = page.getByRole(role, { name: text }).first();
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      if (!box) throw new Error(`No ${role} "${text}"`);
      await mark(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(250);
      await target.tap();
      await page.waitForTimeout(after);
    },
    async where(cell) {
      const canvas = page.locator('canvas').first();
      const box = await canvas.boundingBox();
      const [cx, cy] = (await canvas.getAttribute('data-cam')).split(',').map(Number);
      const { W } = await page.evaluate(() => window.__demo.grid);
      const k = box.width / MAP_W;
      const ax = X0 + (cell % W) * TILE + TILE / 2 - cx;
      const ay = Y0 + Math.floor(cell / W) * TILE + TILE / 2 - cy;
      const clear = ax >= X0 + 14 && ay >= Y0 + 14 && ax <= X0 + VIEW_W - 14 && ay <= Y0 + VIEW_H - 14 && !(ax >= 120 && ay >= 132);
      return { x: box.x + ax * k, y: box.y + ay * k, ax, ay, k, clear, cam: `${cx},${cy}` };
    },
    async drag(dx, dy, after = 350) {
      const box = await page.locator('canvas').first().boundingBox();
      const x = box.x + box.width * 0.45 - dx / 2;
      const y = box.y + box.height * 0.45 - dy / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 1; i <= 14; i++) {
        await page.mouse.move(x + (dx * i) / 14, y + (dy * i) / 14);
        await page.waitForTimeout(22);
      }
      await page.mouse.up();
      await page.waitForTimeout(after);
    },
    async bring(cell) {
      for (let i = 0; i < 8; i++) {
        const at = await a.where(cell);
        if (at.clear) return;
        const dx = Math.max(-170, Math.min(170, (X0 + VIEW_W * 0.42 - at.ax) * at.k));
        const dy = Math.max(-170, Math.min(170, (Y0 + VIEW_H * 0.42 - at.ay) * at.k));
        await a.drag(dx, dy);
        if ((await a.where(cell)).cam === at.cam) return;
      }
    },
    async cell(cell, after = 700) {
      await a.bring(cell);
      const at = await a.where(cell);
      await mark(at.x, at.y);
      await page.waitForTimeout(250);
      await page.touchscreen.tap(at.x, at.y);
      await page.waitForTimeout(after);
    },
    async dig(cell, after = 3600) {
      await a.cell(cell);
      await a.tap(/^Dig here/, after);
    },
  };
  await run(a);
  await context.close();
  if (video) {
    const webm = readdirSync(raw).find((f) => f.endsWith('.webm'));
    const ffmpeg = process.env.FFMPEG ?? (existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg');
    const mp4 = join(out, `${name}.mp4`);
    // The first second is the page loading: cut it.
    const done = spawnSync(ffmpeg, ['-y', '-ss', '0.9', '-i', join(raw, webm), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-an', mp4]);
    if (done.status === 0) console.log(`${name}.mp4`);
    else {
      renameSync(join(raw, webm), join(out, `${name}.webm`));
      console.log(`${name}.webm (ffmpeg not found, kept as webm)`);
    }
    rmSync(raw, { recursive: true, force: true });
  }
};

// ---- three digs used on today's island, then off to an island never dug on ----
if (before || want('after')) await session(before ? 'before' : 'after', 'game.html?s=done', PHONE, true, async (a) => {
  await a.wait(1400);
  await a.still(before ? 'before-today' : 'after-today');
  await a.tap(/^Map$/, 2400);
  if (!before) await a.still('after-map');
  await a.tap(/, island 8:/, 2800);
  await a.still(before ? 'before-island' : 'after-island');
  if (before) return void (await a.wait(1600));
  // Three digs of its own are waiting here: use one on its easy riddle.
  const [easy] = await a.demo(() => window.__demo.keepersOn(8));
  await a.dig(easy, 4400);
  await a.still('after-found');
  await a.wait(600);
});

if (!before) {
  // ---- the next day: back to yesterday's island with a spare dig ----
  if (want('spare')) await session('spare', 'game.html?s=back', PHONE, true, async (a) => {
    await a.wait(1400);
    await a.still('spare-ready');
    const left = await a.demo(() => window.__demo.unfound());
    await a.dig(left, 4400);
    await a.still('spare-found');
    await a.tap(/Keep going|^Close$/, 1400);
    await a.still('spare-after');
  });
  // The feed card of yesterday's island, a day later.
  if (want('card-back')) await session('card-back', 'splash.html?s=back', CARD, false, async (a) => {
    await a.wait(3400);
    await a.still('card-back');
  });
  // The end of an island's three digs: what it says, and where it sends the player next. Two digs are used
  // already, and the third finds the easy cache.
  if (want('summary')) await session('summary', 'game.html?s=mid', PHONE, false, async (a) => {
    const plan = await a.demo(() => window.__demo.plan);
    await a.dig(plan.keeper, 4400);
    await a.tap(/Keep going/, 1500);
    await a.still('summary');
  });
}

await close();
