// Builds recordings/review.html from the last recording (npm run record): a short page
// for looking at the game without Reddit. What changed last comes first, as before and
// after. Then one whole day on film with a handful of screens. Everything else is
// folded away. This is the page published as the review artifact.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'recordings');
const shots = JSON.parse(readFileSync(join(out, 'shots.json'), 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const labelOf = (s) => s.file.replace(/^\d+-/, '').replace(/\.png$/, '');
const named = (label) => shots.find((s) => labelOf(s) === label);
const has = (file) => existsSync(join(out, file));

/** A few words for each screen. The recorder's own captions are sentences, and this page is for looking. */
const WORDS = {
  'feed-card': 'The preview in the feed',
  'cache-post': 'A player’s cache as a post',
  'picked-in-feed': 'Opened from a tap on the preview',
  'first-visit': 'A first visit',
  'look-around': 'Looking around',
  'name-it': 'Tap a thing to name it',
  'pick-a-spot': 'Picking a spot',
  'first-dig': 'A dig',
  found: 'A find',
  logbook: 'A logbook',
  signed: 'Signed',
  riddles: 'The riddles',
  hunting: 'On another player’s island',
  visit: 'A visit from the end of the day',
  'world-row': 'The players’ map',
  'build-spot': 'Your island: a spot picked',
  'build-pieces': 'The things you can place',
  'build-placed': 'A thing placed',
  'build-thing': 'A thing picked',
  'build-moved': 'Moved',
  'past-then': 'The island for her old riddle',
  'past-now': 'The island for her newest riddle',
  asit: 'Hunting an old riddle',
  'riddles-older': 'Three riddles, the rest behind Older',
  guide: 'The field guide',
  settle: 'Picking your island',
  'settle-next': 'Another of the three',
  'your-island': 'Your island',
  'home-week': 'Your island a week in',
  'home-riddles': 'How your caches are doing',
  'home-post': 'Your cache’s post, as you see it',
  looked: 'A wrong guess',
  'found-theirs': 'Finding a player’s cache',
  'star-given': 'A star given',
  'sign-post': 'A line posted as a comment',
  'hide-pick': 'Burying: pick a spot',
  'hide-riddle': 'Burying: write the riddle',
  hidden: 'Buried',
  'ranks-today': 'Today’s board',
  'ranks-all': 'The all-time board',
  'ranks-hiders': 'The hiders’ board',
  'ranks-riddles': 'The riddles board',
  player: 'A player’s page',
  'day-done': 'An island’s three digs used',
  'map-digs': 'The map: digs left on each island',
  titles: 'Your page',
  wear: 'Choosing a title',
  charted: 'The map after a day',
  'world-map': 'The world map',
  'older-island': 'An older island',
  royalty: 'Coming back',
  'week-in': 'A week in',
  'ladder-open': 'A ladder, opened',
  keepsakes: 'Keepsakes',
  'your-caches': 'Your caches',
  'full-logbook': 'A full logbook',
  'full-set': 'A full set',
  gold: 'A season in',
  'gold-choose': 'Titles to wear',
};
const words = (s) => WORDS[labelOf(s)] ?? labelOf(s);

/** Sheets of art and the film of the titles: under their own fold. */
const ART = ['things', 'every-title', 'sprites', 'keepsake-art'];

const still = (s) => `<figure><img src="stills/${s.file}" alt="${esc(words(s))}" loading="lazy" /><figcaption>${esc(words(s))}</figcaption></figure>`;
const film = (file, poster) => `<video src="${file}"${poster ? ` poster="${poster}"` : ''} autoplay loop muted playsinline></video>`;

// What the last round changed, most telling first: films of what moves, the same screen before and after, and the new art.
const pic = (file, alt) => `<img src="${file}" alt="${alt}" loading="lazy" />`;
/** The same picture before and after. Left out if either is missing. */
const pair = (name, old, now, note, sheets = false) =>
  has(old) && has(now)
    ? { name, note, wide: sheets, files: [old, now], html: `<div class="two${sheets ? ' sheets' : ''}"><figure>${pic(old, 'Before')}<figcaption>Before</figcaption></figure><figure>${pic(now, 'After')}<figcaption>After</figcaption></figure></div>` }
    : null;
/** Short films that play by themselves, side by side. */
const clips = (name, list, note) => {
  const there = list.filter(([file]) => has(file));
  return there.length > 0 ? { name, note, files: there.map(([file]) => file), html: `<div class="clips">${there.map(([file, words]) => `<figure>${film(file)}<figcaption>${esc(words)}</figcaption></figure>`).join('')}</div>` } : null;
};
/**
 * Pictures side by side, each with a few words. `how` is `true` for sheets of pixel art (the full width, drawn
 * sharp), `'screens'` for a few screens of the game across the full width at a size they can be read, and left
 * out for small pictures in one column of the page.
 */
const gallery = (name, list, note, how = false) => {
  const there = list.filter(([file]) => has(file));
  const kind = how === true ? ' sharp sheets' : how === 'screens' ? ' screens' : '';
  return there.length > 0 ? { name, note, wide: Boolean(how), files: there.map(([file]) => file), html: `<div class="clips${kind}">${there.map(([file, words]) => `<figure>${pic(file, esc(words))}<figcaption>${esc(words)}</figcaption></figure>`).join('')}</div>` } : null;
};
const stillOf = (label) => (named(label) ? `stills/${named(label).file}` : '');
const round = [
  clips(
    'Three digs on every island',
    [
      ['digs/before.mp4', 'Before: three digs a day in all. After them, every island is shut until tomorrow'],
      ['digs/after.mp4', 'After: today’s island is used up, and the next island still has its own three'],
      ['digs/spare.mp4', 'A day later: back on yesterday’s island with a spare dig. There are two a day'],
    ],
    'An island’s three digs are kept until they are used, and they never come back. Going back costs a spare dig, from the day after, so a miss still costs a night.'
  ),
  gallery(
    'Where the game says so',
    [
      ['digs/summary.png', 'When an island’s three are used: where there is more to dig'],
      ['digs/after-map.png', 'The map: a shovel for each dig an island still has, and a gold one where a spare dig works'],
      ['digs/card-back.png', 'Yesterday’s post in the feed, a day later'],
    ],
    'Plain shovels are an island’s own digs and gold ones are spare digs. The board for today counts only the day’s island.',
    'screens'
  ),
].filter(Boolean);

/** Every feature there is, in the order a player meets it: a name, one line, and its screens. */
const TOUR = [
  ['The post in the feed', 'The island moves on the preview. One riddle, one button, and a tap on the island opens the game on that spot.', ['feed-card', 'cache-post', 'picked-in-feed']],
  ['Three digs on every island', 'The Keeper buries three caches on each day’s island: an easy, a tricky and a hard riddle. A dig clears fog and may show how near the easy one is.', ['first-visit', 'name-it', 'first-dig', 'found']],
  ['Logbooks and stars', 'A finder signs the logbook and may give the riddle their one star of the day.', ['logbook', 'star-given', 'sign-post']],
  ['When an island’s digs are used', 'How it went, the next title, and where there is more to dig: islands not dug on yet, a spare dig for going back, players’ islands.', ['day-done', 'map-digs']],
  ['Visiting players’ islands', 'Each riddle there is a Reddit post. Your digs look for the riddle that is showing.', ['hunting', 'found-theirs', 'riddles-older']],
  ['An island of your own', 'Pick one of three, build on it, bury up to three caches a day and write their riddles. Red crosses show where visitors guessed wrong.', ['settle', 'your-island', 'build-pieces', 'hide-riddle', 'home-week']],
  ['Two maps', 'The Keeper’s islands, one more each day. Players’ islands, a few picked for you.', ['world-map', 'world-row']],
  ['Boards and players', 'Finders by points, hiders by royalties, and the riddles given the most stars.', ['ranks-all', 'ranks-hiders', 'ranks-riddles', 'player']],
  ['Titles and flair', 'Eight ladders and a few feats. The title you wear is your flair on Reddit.', ['titles', 'wear', 'week-in']],
  ['Keepsakes and the field guide', 'Each of the Keeper’s caches holds one of 24 keepsakes. The guide fills with every kind of thing you uncover.', ['keepsakes', 'guide', 'your-caches']],
  ['Coming back', 'Royalties and titles earned while you were away.', ['royalty', 'home-post']],
];

const rest = shots.filter((s) => !ART.includes(labelOf(s)));
const art = ART.map(named).filter(Boolean);

const html = `<title>Undercache Demo</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jersey+15&family=Inter:wght@400;600&display=swap">
<style>
/* Layout: the game's own table, one column. What changed last (before and after), then a day on film beside a handful of screens, then two folds for everything else. Single dark look by choice, to match the game. */
:root {
  --table: #213a37; --table-lo: #142524; --ink: #2b2118; --cream: #fff3d6; --soft: #c5d6cd; --gold: #f2c14e;
  --display: 'Jersey 15', ui-monospace, monospace;
  --body: 'Inter', system-ui, sans-serif;
  color-scheme: dark;
}
body { background: var(--table); color: var(--cream); font: 400 16px/1.5 var(--body); }
.wrap { max-width: 1040px; margin: 0 auto; padding-block: 28px 56px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: flex; flex-direction: column; gap: 34px; }
h1, h2, h3, summary { font-family: var(--display); font-weight: 400; margin: 0; text-wrap: balance; line-height: 1; }
h1 { font-size: 3rem; }
h2, summary { font-size: 1.9rem; color: var(--gold); }
h3 { font-size: 1.35rem; margin-bottom: 8px; }
p { margin: 0; max-width: 60ch; }
.lede { color: var(--soft); margin-top: 8px; }
section { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.pairs { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 28px 24px; align-items: start; }
.pair { min-width: 0; }
/* The first is the one that matters most, so it gets the full width and bigger pictures. */
.pair.lead { grid-column: 1 / -1; }
.one img { image-rendering: pixelated; }
.pair.lead .two { grid-template-columns: repeat(auto-fit, minmax(200px, 300px)); gap: 18px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: start; }
.one { max-width: 860px; }
.clips { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; align-items: start; }
/* The films that lead the page are for reading: on a phone they are one to a row. */
.pair.lead .clips:not(.sheets) { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; }
/* A few screens of the game: three to a row at a size they can be read, two to a row on a phone. */
.pair.lead .clips.screens { grid-template-columns: repeat(auto-fit, minmax(150px, 300px)); }
.pair:not(.lead) .clips { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
.clips.sharp img, .two.sheets img { image-rendering: pixelated; }
.clips.sheets, .pair.lead .two.sheets { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
.pair figcaption { font-family: var(--display); font-size: 1.1rem; color: var(--gold); }
.note { font-size: 0.875rem; color: var(--soft); margin-top: 8px; }
.day { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 22px; align-items: start; }
@media (max-width: 720px) { .day { grid-template-columns: minmax(0, 1fr); } .day > video { max-width: 320px; } }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 16px; min-width: 0; }
.grid.wide { grid-template-columns: minmax(0, 1fr); }
.tour { display: flex; flex-direction: column; gap: 30px; }
.stop { min-width: 0; }
.stop h3 { margin-bottom: 2px; }
.stop .note { margin: 0 0 10px; }
.stop .grid { grid-template-columns: repeat(auto-fill, minmax(150px, 190px)); }
figure { margin: 0; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
img, video { width: 100%; display: block; border: 3px solid var(--ink); background: var(--table-lo); box-sizing: border-box; }
.grid.wide img { image-rendering: pixelated; }
figcaption { font-size: 0.8125rem; line-height: 1.3; color: var(--soft); }
details { min-width: 0; }
summary { cursor: pointer; padding: 6px 0; }
details[open] > summary { margin-bottom: 14px; }
</style>
<div class="wrap">
  <header>
    <h1>Undercache</h1>
    <p class="lede">Recorded from the demo build: the real game and the real rules, with made-up players.</p>
  </header>
${
  round.length > 0
    ? `  <section>
    <h2>This round</h2>
    <div class="pairs">
${round
  .map(
    (r, i) => `      <div class="pair${i === 0 || r.wide ? ' lead' : ''}">
        <h3>${esc(r.name)}</h3>
        ${r.html}
        <p class="note">${esc(r.note)}</p>
      </div>`
  )
  .join('\n')}
    </div>
  </section>`
    : ''
}
  <section>
    <h2>Every feature, in the order a player meets it</h2>
    <p class="lede">${TOUR.length} parts. The first four are a new player’s first day. The rest only show up when they go looking.</p>
    <div class="tour">
${TOUR.map(
  ([name, line, labels], i) => `      <div class="stop">
        <h3>${i + 1}. ${esc(name)}</h3>
        <p class="note">${esc(line)}</p>
        <div class="grid">
${labels.map(named).filter(Boolean).map((s) => '          ' + still(s)).join('\n')}
        </div>
      </div>`
).join('\n')}
    </div>
  </section>
  <section>
    <h2>A whole day on film</h2>
    <div class="day">
      <video src="play.mp4" poster="stills/${named('look-around')?.file ?? ''}" controls muted playsinline preload="metadata"></video>
      <div class="grid">
${has('isles.mp4') ? `        <figure>${film('isles.mp4')}<figcaption>Players’ islands in one take: a visit, then your own island, a thing placed and a cache buried</figcaption></figure>` : ''}
      </div>
    </div>
  </section>
  <details>
    <summary>Every screen</summary>
    <div class="grid">
${rest.map((s) => '      ' + still(s)).join('\n')}
    </div>
  </details>
  <details>
    <summary>The art, and every title</summary>
    <div class="grid wide">
${has('flair.mp4') ? `      <figure>${film('flair.mp4', named('every-title') ? `stills/${named('every-title').file}` : null)}<figcaption>Every title by tier: the tag in the game, and the flair it becomes on Reddit.</figcaption></figure>` : ''}
${art
  .filter((s) => labelOf(s) !== 'every-title' || !has('flair.mp4'))
  .map((s) => `      <figure><img src="stills/${s.file}" alt="" loading="lazy" /></figure>`)
  .join('\n')}
    </div>
  </details>
</div>
`;
writeFileSync(join(out, 'review.html'), html);
console.log(
  JSON.stringify(
    Object.fromEntries([
      ['play.mp4', 'play.mp4'],
      ...(has('flair.mp4') ? [['flair.mp4', 'flair.mp4']] : []),
      ...(has('isles.mp4') ? [['isles.mp4', 'isles.mp4']] : []),
      ...shots.map((s) => [`stills/${s.file}`, `stills/${s.file}`]),
      ...round.flatMap((r) => r.files).map((f) => [f, f]),
    ])
  )
);
