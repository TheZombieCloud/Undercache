// Stills of building on your own island and of the two maps, into recordings/now.
//   npm run demo && node scripts/look-build.mjs
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const out = join(root, 'recordings', 'now');
const { browser, base, close } = await open();
const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true });
const page = await context.newPage();
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
const shot = async (name) => {
  await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 82 });
  console.log(name);
};
const button = (name) => page.getByRole('button', { name }).first();

await page.goto(`${base}/game.html?s=home`);
await page.waitForSelector('canvas');
await page.waitForTimeout(1200);
// Tap squares of the map until one is bare land: the two buttons for it come up.
const box = await page.locator('canvas').first().boundingBox();
const spots = [[0.3, 0.3], [0.5, 0.2], [0.2, 0.55], [0.45, 0.45], [0.6, 0.6], [0.3, 0.75], [0.7, 0.3], [0.15, 0.2]];
let placed = false;
let thing = false;
for (const [fx, fy] of spots) {
  await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * fy);
  await page.waitForTimeout(500);
  if (!thing && (await button(/stays here|^Move$/).count()) > 0) {
    thing = true;
    await shot('build-thing');
  }
  if (!placed && (await button('Place a thing').count()) > 0) {
    placed = true;
    await shot('build-spot');
    await button('Place a thing').tap();
    await page.waitForTimeout(900);
    await page.locator('.guide button').nth(3).tap();
    await page.waitForTimeout(400);
    await shot('build-pieces');
    await button(/^Place the/).tap();
    await page.waitForTimeout(900);
    await shot('build-hold');
    await button('Put it here').tap();
    await page.waitForTimeout(1500);
    await shot('build-placed');
    // The new thing is free to move: tap it again.
    await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(500);
    await shot('build-move');
  }
  // Let go of the square before trying the next.
  if (await button(/^Move$|Place a thing|stays|Dig up|Nothing goes/).count()) await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * fy);
  await page.waitForTimeout(250);
}

// The two maps.
await button(/World map/).tap();
await page.waitForTimeout(2200);
await shot('map-players');
await page.getByRole('tab', { name: /Keeper/ }).tap();
await page.waitForTimeout(1800);
await shot('map-keeper');
await close();
