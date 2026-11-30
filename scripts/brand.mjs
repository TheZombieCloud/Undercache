// Renders the community's icon and banner with the game's own renderer and sprites (demo/brand.ts):
//   npm run demo && node scripts/brand.mjs
// Writes docs/brand/undercache-icon.png (512 x 512, drawn in demo/icon.ts) and undercache-banner.png (1920 x 384).
// What stands on the banner, and where, is the CAST list in demo/brand.ts.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const out = join(root, 'docs', 'brand');
mkdirSync(out, { recursive: true });
const { browser, base, close } = await open();
const page = await browser.newPage({ viewport: { width: 1960, height: 1000 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`${base}/brand.html`);
await page.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
await page.locator('#icon').screenshot({ path: join(out, 'undercache-icon.png') });
await page.locator('#banner').screenshot({ path: join(out, 'undercache-banner.png') });
await close();
console.log('wrote docs/brand/undercache-icon.png and undercache-banner.png');
