// Quick stills of the demo build, one per scenario, into recordings/look.
//
//   npm run demo && node scripts/look.mjs            # every scenario
//   node scripts/look.mjs mid cache                  # only these
//
// Needs Chrome or Edge (or CHROME_PATH).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const out = join(root, 'recordings', 'look');
mkdirSync(out, { recursive: true });
const want = process.argv.slice(2);

const SHOTS = [
  { name: 'fresh', page: 'game', s: 'fresh' },
  { name: 'mid', page: 'game', s: 'mid' },
  { name: 'done', page: 'game', s: 'done' },
  { name: 'hunt', page: 'game', s: 'hunt' },
  { name: 'cache', page: 'game', s: 'cache' },
  { name: 'royalty', page: 'game', s: 'royalty' },
  { name: 'world', page: 'game', s: 'world', tap: /World map/ },
  { name: 'titles', page: 'game', s: 'vet', taps: [[/^Me$/]] },
  { name: 'titles-end', page: 'game', s: 'vet', taps: [[/^Me$/]], scroll: true },
  { name: 'shelf', page: 'game', s: 'vet', taps: [[/^Me$/], ['Caches', 'tab']] },
  { name: 'choose', page: 'game', s: 'vet', taps: [[/^Me$/], ['Change']] },
  { name: 'ladder', page: 'game', s: 'vet', taps: [[/^Me$/], ['.ladder summary >> nth=2', 'css']] },
  { name: 'day-done', page: 'game', s: 'done', taps: [[/No digs left/]] },
  { name: 'book', page: 'game', s: 'vet', taps: [[/^Riddles$/], [/^Logbook/]] },
  { name: 'player', page: 'game', s: 'vet', taps: [[/^Ranks$/], ['Hiders', 'tab'], ['u/tidepool_tess']] },
  { name: 'player-titles', page: 'game', s: 'vet', taps: [[/^Ranks$/], ['Hiders', 'tab'], ['u/tidepool_tess'], ['Titles', 'tab']] },
  { name: 'ranks', page: 'game', s: 'vet', taps: [[/^Ranks$/], ['All time', 'tab']] },
  { name: 'keeps', page: 'game', s: 'vet', taps: [[/^Me$/], ['Keepsakes', 'tab']], scroll: true },
  { name: 'guide', page: 'game', s: 'vet', taps: [[/^Me$/], ['Guide', 'tab']] },
  { name: 'keeps-full', page: 'game', s: 'vet', taps: [[/^Ranks$/], ['All time', 'tab'], ['u/lantern_lou'], ['Keepsakes', 'tab']] },
  { name: 'riddles', page: 'game', s: 'vet', taps: [[/^Riddles$/]] },
  { name: 'card', page: 'splash', s: 'fresh', size: { width: 390, height: 512 } },
  { name: 'card-narrow', page: 'splash', s: 'fresh', size: { width: 330, height: 512 } },
  { name: 'fresh-narrow', page: 'game', s: 'fresh', size: { width: 330, height: 640 } },
  { name: 'card-wide', page: 'splash', s: 'fresh', size: { width: 700, height: 512 } },
  { name: 'card-back', page: 'splash', s: 'done', size: { width: 390, height: 512 } },
  { name: 'card-cache', page: 'splash', s: 'cache', size: { width: 390, height: 512 } },
  { name: 'desktop', page: 'game', s: 'mid', size: { width: 760, height: 620 } },
  { name: 'small', page: 'game', s: 'mid', size: { width: 360, height: 600 } },
];

const { browser, base, close } = await open();
for (const shot of SHOTS) {
  if (want.length > 0 && !want.includes(shot.name)) continue;
  const context = await browser.newContext({ viewport: shot.size ?? { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${shot.name}] page error: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && console.log(`[${shot.name}] console: ${m.text()}`));
  await page.goto(`${base}/${shot.page}.html?s=${shot.s}`);
  await page.waitForSelector('canvas');
  await page.waitForTimeout(900);
  if (shot.tap) {
    await page.getByRole('button', { name: shot.tap }).first().tap();
    await page.waitForTimeout(1500);
  }
  // Several taps in a row, each a button unless a role is given: [name, role]. With 'css', the name is a selector.
  for (const [name, role = 'button'] of shot.taps ?? []) {
    await (role === 'css' ? page.locator(name) : page.getByRole(role, { name })).first().tap();
    await page.waitForTimeout(1100);
  }
  if (shot.scroll) {
    await page.locator('.sheet .scroll').evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: join(out, `${shot.name}.png`) });
  console.log(`${shot.name}.png`);
  await context.close();
}
await close();
