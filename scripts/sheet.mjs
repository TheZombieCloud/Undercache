// A screenshot of the sprite sheet (every hand-drawn sprite, enlarged): recordings/look/sprites.png
//   npm run demo && node scripts/sheet.mjs
//   node scripts/sheet.mjs keeps     # only the keepsakes, big, with names: recordings/look/keepsakes.png
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const keeps = process.argv.includes('keeps');
const out = join(root, 'recordings', 'look');
mkdirSync(out, { recursive: true });
const { browser, base, close } = await open();
const page = await browser.newPage({ viewport: { width: keeps ? 1000 : 1500, height: 900 } });
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
await page.goto(`${base}/sprites.html${keeps ? '?keeps' : ''}`);
await page.waitForSelector('canvas');
const file = keeps ? 'keepsakes.png' : 'sprites.png';
await page.screenshot({ path: join(out, file), fullPage: true });
console.log(file);
await close();
