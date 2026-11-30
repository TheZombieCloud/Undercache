// Stills of the scenes the Keeper set on the islands, each with its hard riddle showing, into recordings/scenes.
// The islands are shown with nothing under the fog, to see the scene in colour, each with the riddle that is about its scene.
//   npm run demo && node scripts/look-scenes.mjs
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const out = join(root, 'recordings', 'scenes');
mkdirSync(out, { recursive: true });
const TILE = 16, X0 = 13, Y0 = 11, MAP_W = 182, VIEW_W = 166, VIEW_H = 184;
const { browser, base, close } = await open();
const seen = new Set();
for (let day = -20; day <= 20; day++) {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log(`day ${day}: ${e.message}`));
  await page.goto(`${base}/game.html?s=fresh&day=${day}&all=1`);
  await page.waitForSelector('canvas');
  await page.waitForTimeout(900);
  const info = await page.evaluate(() => ({ name: window.__demo.name, scene: window.__demo.scene, W: window.__demo.grid.W }));
  const key = `${info.name}-${info.scene.length}`;
  if (seen.has(key) || info.scene.length === 0) {
    await page.close();
    continue;
  }
  seen.add(key);
  const canvas = page.locator('canvas').first();
  const where = async (x, y) => {
    const box = await canvas.boundingBox();
    const [cx, cy] = (await canvas.getAttribute('data-cam')).split(',').map(Number);
    const k = box.width / MAP_W;
    const ax = X0 + x * TILE + 8 - cx, ay = Y0 + y * TILE + 8 - cy;
    return { ax, ay, k, box };
  };
  // The middle of the scene, brought to the middle of the window.
  const xs = info.scene.map((c) => c % info.W), ys = info.scene.map((c) => Math.floor(c / info.W));
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
  for (let i = 0; i < 12; i++) {
    const at = await where(mx, my);
    const dx = Math.max(-160, Math.min(160, (X0 + VIEW_W * 0.42 - at.ax) * at.k));
    const dy = Math.max(-160, Math.min(160, (Y0 + VIEW_H * 0.45 - at.ay) * at.k));
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) break;
    const x = at.box.x + at.box.width * 0.45 - dx / 2, y = at.box.y + at.box.height * 0.45 - dy / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let s = 1; s <= 8; s++) await page.mouse.move(x + (dx * s) / 8, y + (dy * s) / 8);
    await page.mouse.up();
    await page.waitForTimeout(220);
  }
  // The riddle that is about the scene: the one whose cache lies in or right beside it. If none does (the scene sends the player elsewhere), the hard one.
  const truth = await page.evaluate(() => window.__demo.truth().map((t) => t.cell));
  const inScene = truth.findIndex((c) => c % info.W >= Math.min(...xs) - 1 && c % info.W <= Math.max(...xs) + 1 && Math.floor(c / info.W) >= Math.min(...ys) - 1 && Math.floor(c / info.W) <= Math.max(...ys) + 1);
  const turns = inScene < 0 ? 2 : inScene;
  for (let i = 0; i < turns; i++) {
    await page.getByRole('button', { name: 'Next riddle' }).click();
    await page.waitForTimeout(250);
  }
  const file = `${info.name.toLowerCase().replace(/[^a-z]+/g, '-')}-${info.scene.length}.png`;
  await page.screenshot({ path: join(out, file) });
  console.log(`${file}  ${(await page.locator('.riddle .text').innerText()).replace(/\n/g, ' ')}`);
  await page.close();
}
await close();
