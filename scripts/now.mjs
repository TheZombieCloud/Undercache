// Stills of the demo build as it is now, into recordings/now: the card, the game, and a row of islands.
//   npm run demo && node scripts/now.mjs            every still
//   node scripts/now.mjs day-3 open-5               only these
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const out = join(root, 'recordings', 'now');
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 780 };
const card = { width: 390, height: 512 };
const want = process.argv.slice(2);
// Twelve days by default, and any other day that is asked for by name (day-15, open--3).
const asked = want.flatMap((w) => (/^(?:day|open|land)-(-?\d+)$/.exec(w) ?? []).slice(1).map(Number));
const days = [...new Set([...Array.from({ length: 12 }, (_, i) => i + 1), ...asked])];
const SHOTS = [
  { name: 'card', page: 'splash', q: 's=fresh', size: card },
  { name: 'card-back', page: 'splash', q: 's=done', size: card },
  { name: 'game', page: 'game', q: 's=fresh' },
  { name: 'mid', page: 'game', q: 's=mid' },
  { name: 'done', page: 'game', q: 's=done' },
  { name: 'riddles', page: 'game', q: 's=vet', taps: [/^Riddles$/] },
  { name: 'titles', page: 'game', q: 's=vet', taps: [/^Me$/] },
  { name: 'world', page: 'game', q: 's=world', taps: [/World map/] },
  // Players' islands: your own, picking one, another player's, and the row under the world map.
  { name: 'home', page: 'game', q: 's=home' },
  { name: 'settle', page: 'game', q: 's=fresh', taps: [/^My island$/] },
  { name: 'visit', page: 'game', q: 's=cache' },
  { name: 'hunt', page: 'game', q: 's=hunt' },
  { name: 'world-home', page: 'game', q: 's=vet', taps: [/World map/] },
  { name: 'spent', page: 'game', q: 's=done', taps: [/No digs left/] },
  { name: 'card-cache', page: 'splash', q: 's=cache', size: card },
  { name: 'card-home', page: 'splash', q: 's=home', size: card },
  // One island for two riddles: as it was for the old one, as it is for the new one.
  { name: 'card-past', page: 'splash', q: 's=past', size: card },
  { name: 'card-pastnow', page: 'splash', q: 's=pastnow', size: card },
  { name: 'past', page: 'game', q: 's=past' },
  { name: 'past-riddles', page: 'game', q: 's=past', taps: [/^Riddles$/] },
  ...days.map((d) => ({ name: `day-${d}`, page: 'splash', q: `s=fresh&day=${d}`, size: card })),
  // The same islands with nothing under the fog: the whole island on the card, and a wide window onto the map.
  ...days.map((d) => ({ name: `open-${d}`, page: 'splash', q: `s=fresh&day=${d}&all=1`, size: card })),
  ...days.map((d) => ({ name: `land-${d}`, page: 'game', q: `s=fresh&day=${d}&all=1`, size: { width: 760, height: 900 } })),
];
const { browser, base, close } = await open();
for (const shot of SHOTS) {
  if (want.length > 0 && !want.includes(shot.name)) continue;
  const context = await browser.newContext({ viewport: shot.size ?? phone, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${shot.name}] page error: ${e.message}`));
  await page.goto(`${base}/${shot.page}.html?${shot.q}`);
  await page.waitForSelector('canvas');
  // The card types its riddle out before it settles.
  await page.waitForTimeout(shot.page === 'splash' ? 5000 : 1000);
  for (const name of shot.taps ?? []) {
    await page.getByRole('button', { name }).first().tap();
    await page.waitForTimeout(1300);
  }
  await page.screenshot({ path: join(out, `${shot.name}.jpg`), type: 'jpeg', quality: 82 });
  console.log(shot.name);
  await context.close();
}
await close();
