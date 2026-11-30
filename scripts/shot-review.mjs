// A look at recordings/review.html (the page published as the demo artifact) at desktop and phone width.
//   node scripts/review.mjs && node scripts/shot-review.mjs      ->  recordings/look/review-wide.png, review-phone.png
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open, root } from './serve.mjs';

const { browser, close } = await open();
for (const [name, width] of [['wide', 1100], ['phone', 400]]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(join(root, 'recordings', 'review.html')).href);
  await page.waitForTimeout(2500);
  // Only the top of the page: what changed this round.
  await page.screenshot({ path: join(root, 'recordings', 'look', `review-${name}.png`), clip: { x: 0, y: 0, width, height: name === 'wide' ? 2600 : 3400 }, fullPage: true });
  console.log(`review-${name}.png`);
  await page.close();
}
await close();
