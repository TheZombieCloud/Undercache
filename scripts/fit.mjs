// Opens every screen of the demo build at several sizes (small phone, phone, big phone,
// desktop) and reports what doesn't fit: text that is cut off, things that lie over each
// other, and anything that sticks out of the window. A still of each goes to recordings/fit.
//   npm run demo && node scripts/fit.mjs            every screen at every size
//   node scripts/fit.mjs guide ranks                only these screens
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, root } from './serve.mjs';

const out = join(root, 'recordings', 'fit');
mkdirSync(out, { recursive: true });
const want = process.argv.slice(2);

const SIZES = [
  { name: 'small', width: 320, height: 568 },
  { name: 'phone', width: 390, height: 780 },
  { name: 'big', width: 430, height: 932 },
  { name: 'desk', width: 1280, height: 800 },
];
// The preview in the feed: as narrow as a small phone's feed, a phone's, and the wide one on a desktop.
const CARDS = [
  { name: 'small', width: 320, height: 512 },
  { name: 'phone', width: 390, height: 512 },
  { name: 'desk', width: 720, height: 512 },
];

const btn = (page, name, role = 'button') => page.getByRole(role, { name }).first();
const tap = (name, role) => async (page) => {
  await btn(page, name, role).click();
  await page.waitForTimeout(1100);
};
/** On your own island: click squares of the map until the buttons for a bare one come up. */
const bare = async (page) => {
  const box = await page.locator('canvas').first().boundingBox();
  for (const [fx, fy] of [[0.3, 0.3], [0.5, 0.2], [0.2, 0.55], [0.45, 0.45], [0.6, 0.6], [0.3, 0.75], [0.7, 0.3], [0.15, 0.2]]) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(450);
    if ((await btn(page, 'Place a thing').count()) > 0) return;
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(200);
  }
};
const guideTab = (which) => async (page) => {
  await btn(page, /^Me$/).click();
  await page.waitForTimeout(1100);
  if (which) await btn(page, which, 'tab').click();
  await page.waitForTimeout(1100);
};

const SCREENS = [
  { name: 'game', q: 's=fresh' },
  { name: 'mid', q: 's=mid' },
  { name: 'done', q: 's=done', steps: [tap(/No digs left/)] },
  { name: 'riddles', q: 's=fresh', steps: [tap(/^Riddles$/)] },
  { name: 'riddles-theirs', q: 's=past', steps: [tap(/^Riddles$/)] },
  { name: 'hunt', q: 's=past' },
  { name: 'logbook', q: 's=vet', steps: [guideTab('Caches'), tap(/^Logbook \(10\)/)] },
  { name: 'titles', q: 's=vet', steps: [guideTab(null)] },
  { name: 'titles-pick', q: 's=legend', steps: [guideTab(null), tap('Change')] },
  { name: 'keepsakes', q: 's=vet', steps: [guideTab('Keepsakes')] },
  { name: 'guide', q: 's=vet', steps: [guideTab('Guide')] },
  { name: 'guide-picked', q: 's=vet', steps: [guideTab('Guide'), async (page) => { await page.locator('.guide button.got').first().click(); await page.waitForTimeout(400); }] },
  { name: 'caches', q: 's=vet', steps: [guideTab('Caches')] },
  { name: 'ranks', q: 's=vet', steps: [tap(/^Me$/), tap(/^Leaderboards/)] },
  { name: 'ranks-all', q: 's=vet', steps: [tap(/^Me$/), tap(/^Leaderboards/), tap('All time', 'tab')] },
  { name: 'ranks-hiders', q: 's=vet', steps: [tap(/^Me$/), tap(/^Leaderboards/), tap('Hiders', 'tab')] },
  { name: 'ranks-riddles', q: 's=vet', steps: [tap(/^Me$/), tap(/^Leaderboards/), tap('Riddles', 'tab')] },
  { name: 'player', q: 's=vet', steps: [tap(/^Me$/), tap(/^Leaderboards/), tap('Hiders', 'tab'), tap('u/tidepool_tess')] },
  { name: 'map-keeper', q: 's=world', steps: [tap(/World map/)] },
  { name: 'map-players', q: 's=world', steps: [tap(/World map/), tap(/Players/, 'tab')] },
  { name: 'settle', q: 's=fresh', steps: [tap(/^My island$/)] },
  { name: 'home', q: 's=home' },
  { name: 'home-spot', q: 's=home', steps: [bare] },
  { name: 'pieces', q: 's=home', steps: [bare, tap('Place a thing'), async (page) => { await page.locator('.guide button').nth(3).click(); await page.waitForTimeout(400); }] },
  { name: 'write', q: 's=vet', steps: [tap(/^My island$/), bare, tap(/^Bury a cache$/)] },
  { name: 'royalty', q: 's=royalty' },
];
const CARD_SCREENS = [
  { name: 'card', q: 's=fresh' },
  { name: 'card-done', q: 's=done' },
  { name: 'card-cache', q: 's=cache' },
  { name: 'card-home', q: 's=home' },
];

/** Runs in the page: everything that doesn't fit, as short lines. */
const audit = () => {
  const found = [];
  const say = (what, el) => {
    const path = [];
    for (let e = el; e && e !== document.body && path.length < 4; e = e.parentElement) path.unshift(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''));
    found.push(`${what}: ${path.join(' > ')} “${(el.textContent ?? '').trim().slice(0, 50)}”`);
  };
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  };
  // The topmost layer is the one being looked at: a sheet if one is open, or else the screen.
  const layer = [...document.querySelectorAll('.sheet, .atlas, .found-card')].filter(shown).pop() ?? document.querySelector('.app, .card-screen') ?? document.body;
  const scrollers = new Set();
  for (const el of layer.querySelectorAll('*')) {
    if (!shown(el)) continue;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) scrollers.add(el);
  }
  const inScroller = (el) => [...scrollers].find((sc) => sc !== el && sc.contains(el));
  for (const el of layer.querySelectorAll('*')) {
    if (!shown(el) || el.tagName === 'CANVAS' || el.tagName === 'IMG') continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() !== '');
    // Text cut off by its own box, unless it is meant to end in an ellipsis or a set number of lines.
    if (hasText && !scrollers.has(el) && s.overflow !== 'visible' && s.textOverflow !== 'ellipsis' && s.webkitLineClamp === 'none') {
      if (el.scrollHeight - el.clientHeight > 2) say('text cut off below', el);
      if (el.scrollWidth - el.clientWidth > 2) say('text cut off at the side', el);
    }
    // Text that runs out of its parent, where the parent hides it or something else is drawn there.
    const parent = el.parentElement;
    if (hasText && parent && parent !== document.body) {
      const p = parent.getBoundingClientRect();
      const ps = getComputedStyle(parent);
      if (ps.overflow !== 'visible' && !scrollers.has(parent) && (r.bottom - p.bottom > 2 || r.right - p.right > 2) && s.position !== 'absolute') say('runs out of its box', el);
    }
    // Sticking out of the window sideways.
    if (!inScroller(el) && (r.right > innerWidth + 1 || r.left < -1) && s.position !== 'absolute' && s.position !== 'fixed') say('sticks out of the window', el);
    // Children of a column lying over each other.
    if (s.display === 'flex' && s.flexDirection === 'column') {
      const kids = [...el.children].filter((k) => shown(k) && !['absolute', 'fixed'].includes(getComputedStyle(k).position));
      for (let i = 1; i < kids.length; i++) {
        const a = kids[i - 1].getBoundingClientRect();
        const b = kids[i].getBoundingClientRect();
        // What a child holds may be taller than the child itself, if it was squeezed.
        const need = Math.max(a.bottom, a.top + kids[i - 1].scrollHeight, ...[...kids[i - 1].querySelectorAll('*')].filter(shown).map((k) => k.getBoundingClientRect().bottom));
        if (a.bottom - b.top > 2) say('lies over the next thing', kids[i - 1]);
        else if (need - b.top > 2 && getComputedStyle(kids[i - 1]).overflow === 'visible') say('spills onto the next thing', kids[i - 1]);
      }
    }
  }
  // A button whose words are too wide for it.
  for (const el of layer.querySelectorAll('button')) {
    if (!shown(el)) continue;
    if (el.scrollWidth - el.clientWidth > 2 && getComputedStyle(el).textOverflow !== 'ellipsis') say('button too narrow for its words', el);
  }
  return [...new Set(found)];
};

const { browser, base, close } = await open();
let total = 0;
const run = async (pageName, screens, sizes) => {
  for (const screen of screens) {
    if (want.length > 0 && !want.includes(screen.name)) continue;
    for (const size of sizes) {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}/${pageName}.html?${screen.q}`);
      await page.waitForSelector('canvas');
      await page.waitForTimeout(pageName === 'splash' ? 4200 : 1000);
      try {
        for (const step of screen.steps ?? []) await step(page);
      } catch (e) {
        console.log(`${screen.name} @ ${size.name}: couldn't get there (${String(e.message).split('\n')[0]})`);
      }
      const lines = await page.evaluate(audit);
      await page.screenshot({ path: join(out, `${screen.name}-${size.name}.png`) });
      for (const line of lines) console.log(`${screen.name} @ ${size.name}: ${line}`);
      total += lines.length;
      await context.close();
    }
  }
};
await run('game', SCREENS, SIZES);
await run('splash', CARD_SCREENS, CARDS);
await close();
console.log(total === 0 ? 'Everything fits.' : `${total} things don’t fit.`);
