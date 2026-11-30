// Dresses an island of the bank as one of the newer worlds without moving a riddle: it works out which
// things no riddle speaks of, swaps those for the world's own things (same square, same shape), finds
// room for the world's big things, checks that all three riddles still land on their squares, and
// writes the result into src/shared/dress.ts. The bank itself is not touched.
//
//   node --experimental-strip-types --no-warnings scripts/riddles/dress.mjs . 5 frost
//   node --experimental-strip-types --no-warnings scripts/riddles/dress.mjs . 5 none      take the dress off
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { island, load } from './rlib.mjs';
import { ALL } from './data.mjs';

const [root, key, theme] = process.argv.slice(2);
const n = Number(key);
const seed = 4100 + n;
const lib = await load(root);
const { THINGS, WORLD_THINGS, WORLD_BIGS, FAVOURITES, DRESS, rng, shuffled, footprint, openIn, standing, steps, spanOf, isBig, W, xOf, yOf } = lib;
const dressPath = resolve(root, 'src/shared/dress.ts');
const all = Object.fromEntries(Object.entries(DRESS).map(([k, d]) => [k, d]));

const write = () => {
  const body = Object.entries(all)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([k, d]) => `  ${k}: { theme: '${d.theme}', swaps: { ${Object.entries(d.swaps).map(([c, kind]) => `${c}: '${kind}'`).join(', ')} }, adds: [${d.adds.map((a) => `{ cell: ${a.cell}, kind: '${a.kind}' }`).join(', ')}] },`)
    .join('\n');
  const src = readFileSync(dressPath, 'utf8').replace(/\r\n/g, '\n');
  const open = 'export const DRESS: Readonly<Record<number, Dress>> = {';
  const a = src.indexOf(open);
  const b = src.indexOf('\n};', a);
  writeFileSync(dressPath, src.slice(0, a) + open + (body ? `\n${body}` : '') + src.slice(b));
};

if (theme === 'none') {
  delete all[seed];
  write();
  console.log(`island ${n}: dress taken off`);
  process.exit(0);
}
if (!WORLD_THINGS[theme]) throw new Error(`${theme} is not one of the newer worlds that are drawn (${Object.keys(WORLD_THINGS).join(', ')})`);

// The island as it was grown, without any dress it has on now.
const kept = lib.BANK.find((b) => b.seed === seed);
const riddles = ALL[n];
const name = (kind) => THINGS[kind].name.toLowerCase();

// Every thing a riddle speaks of, by its plain name: in the relation that fixes its square, or anywhere in its words.
const spoken = new Set();
for (const [how, text] of riddles) {
  for (const arg of how.slice(how.indexOf(' ') + 1).split(',')) spoken.add(arg.replace(/@.*$/, '').replace(/^#/, ''));
  for (const l of kept.landmarks) if (text.toLowerCase().includes(name(l.kind))) spoken.add(name(l.kind));
}
const counts = {};
for (const l of kept.landmarks) counts[l.kind] = (counts[l.kind] ?? 0) + 1;

/** Whether all three riddles still land where the bank has them, with these things on the island. */
const holds = (landmarks) => {
  const I = island({ ...lib, BANK: [{ ...kept, landmarks }] }, n, { plain: true });
  return riddles.every(([how], i) => {
    const p = I.solve(how);
    return p !== null && I.errors.length === 0 && p.y * W + p.x === kept.riddles[i].cell;
  });
};
if (!holds(kept.landmarks)) throw new Error(`island ${n}: its riddles don't check out as it was grown. Run scripts/riddles/check.mjs first`);

const rand = rng(9000 + n);
let landmarks = kept.landmarks.map((l) => ({ ...l }));
const here = new Set(landmarks.map((l) => l.kind));
const swaps = {};

// What least belongs in each world goes first: nothing of the beach on the ice, nothing of the snow in the heat.
const COLD = ['snowman', 'penguin', 'seal'];
const UNWELCOME = {
  frost: FAVOURITES.shore.filter((k) => !COLD.includes(k) && k !== 'lantern'),
  volcano: [...FAVOURITES.shore, ...COLD],
  jungle: COLD,
  desert: [...FAVOURITES.shore.filter((k) => k !== 'palm'), ...COLD],
  haunted: ['beachball', 'parasol', 'deckchair', 'surfboard', 'bucket', 'duckie', 'cake', 'gift', 'gumball', 'carousel'],
};
const fits = new Set(FAVOURITES[theme]);
const free = shuffled(rand, landmarks.filter((l) => !isBig(l.kind) && l.kind !== 'bridge' && !l.tint && counts[l.kind] === 1 && !spoken.has(name(l.kind)) && !fits.has(l.kind)));
const order = [...free.filter((l) => UNWELCOME[theme].includes(l.kind)), ...free.filter((l) => !UNWELCOME[theme].includes(l.kind))];
// The world's own things, each once: and when those run out, older things that belong there, so nothing unwelcome is left standing.
const own = shuffled(rand, WORLD_THINGS[theme].filter((k) => !here.has(k)));
const spare = shuffled(rand, FAVOURITES[theme].filter((k) => !WORLD_THINGS[theme].includes(k) && !here.has(k) && !isBig(k) && !THINGS[k].tints));
for (const l of order) {
  const unwelcome = UNWELCOME[theme].includes(l.kind);
  const kind = own.shift() ?? (unwelcome ? spare.shift() : undefined);
  if (!kind) continue;
  const mark = landmarks.find((o) => o.cell === l.cell && o.kind === l.kind);
  mark.kind = kind;
  delete mark.west;
  swaps[l.cell] = kind;
}

// Big things: one that no riddle speaks of gives its squares to a big thing of this world with the same shape.
const bigs = WORLD_BIGS[theme].filter((k) => !here.has(k));
const adds = [];
for (const kind of [...bigs]) {
  const shape = THINGS[kind].shape.join('/');
  const old = landmarks.find((l) => isBig(l.kind) && THINGS[l.kind].shape.join('/') === shape && !spoken.has(name(l.kind)) && !WORLD_BIGS[theme].includes(l.kind) && !fits.has(l.kind));
  if (!old) continue;
  old.kind = kind;
  swaps[old.cell] = kind;
  bigs.splice(bigs.indexOf(kind), 1);
}
if (!holds(landmarks)) throw new Error(`island ${n}: the swaps moved a riddle, which should not be possible`);

// The rest of the world's big things need room of their own: clear land, away from everything, where no riddle is disturbed.
const land = (c) => kept.tiles[c] !== undefined && kept.tiles[c] !== '~';
const answers = kept.riddles.map((r) => r.cell);
for (const kind of bigs) {
  const span = spanOf(kind);
  const taken = [...standing(landmarks), ...landmarks.flatMap(openIn)];
  const spots = shuffled(rand, [...kept.tiles].map((_, c) => c).filter(land));
  const spot = spots.find((c) => {
    const x0 = xOf(c) - span.left;
    if (x0 < 0 || x0 + span.w > W || yOf(c) - span.h + 1 < 0) return false;
    const on = [...footprint({ cell: c, kind }), ...openIn({ cell: c, kind })];
    if (!on.every(land)) return false;
    if (on.some((f) => taken.some((t) => steps(t, f) < 2) || answers.some((a) => steps(a, f) < 2))) return false;
    return holds([...landmarks, { cell: c, kind }]);
  });
  if (spot === undefined) {
    console.log(`  no room for ${name(kind)}`);
    continue;
  }
  landmarks = [...landmarks, { cell: spot, kind }];
  adds.push({ cell: spot, kind });
}

all[seed] = { theme, swaps, adds };
write();
const left = landmarks.filter((l) => UNWELCOME[theme].includes(l.kind)).map((l) => name(l.kind));
console.log(`island ${n} as ${theme}: ${Object.keys(swaps).length} swapped, ${adds.length} added (${adds.map((a) => name(a.kind)).join(', ') || 'none'})`);
console.log(`  kept, because a riddle speaks of them: ${[...spoken].filter((s) => kept.landmarks.some((l) => name(l.kind) === s)).join(', ')}${left.length ? `\n  still out of place: ${left.join(', ')}` : ''}`);
