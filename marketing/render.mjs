// Renders the app catalog's stills from the icon's own drawing (demo/icon.ts, laid out in demo/brand.ts):
//   npm run demo && node marketing/render.mjs
// Writes marketing/icon.png (1024 x 1024), featuring.png (1500 x 1000), tile.png (1760 x 800)
// and video-card.png (what the video opens and closes on),
// and copies the icon to assets/icon.png, which devvit.json names as the app's icon.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, root } from '../scripts/serve.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const { browser, base, close } = await open();
const page = await browser.newPage({ viewport: { width: 1960, height: 1100 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`${base}/brand.html?only=catalog`);
await page.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
for (const [id, file] of [['icon-large', 'icon'], ['featuring', 'featuring'], ['tile', 'tile'], ['video-card', 'video-card']]) {
  await page.locator(`#${id}`).screenshot({ path: join(here, `${file}.png`) });
}
await close();
mkdirSync(join(root, 'assets'), { recursive: true });
copyFileSync(join(here, 'icon.png'), join(root, 'assets', 'icon.png'));
console.log('wrote marketing/icon.png, featuring.png, tile.png, video-card.png and assets/icon.png');
