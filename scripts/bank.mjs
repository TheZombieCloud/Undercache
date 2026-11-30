// The Keeper's riddles are written by hand, island by island, and kept in src/shared/bank.ts.
// This script is the tool for writing them.
//
//   node scripts/bank.mjs dump 15 20     print islands 15 to 20 of the bank's numbering, to write riddles from
//   node scripts/bank.mjs build          check scripts/bank-draft.mjs and write src/shared/bank.ts from it
//   node scripts/bank.mjs build regrow   the same, but grow every island again with the generator as it is now
//
// src/shared/dress.ts says which islands are dressed as one of the newer worlds. The bank keeps each island as it
// was grown, and the build checks the riddles against the island with its dress on, which is how the game reads it.
//
// An island already in src/shared/bank.ts keeps the land and the things it has there: the
// build only grows islands that are new. So the generator can change, and new things can be
// drawn, without moving a written riddle off its square. `regrow` throws that away, and
// every riddle then has to be checked against its new island.
//
// An island's number here is its seed (island n grows from seed SEED0 + n).
// Run with: node --experimental-strip-types --no-warnings scripts/bank.mjs ...
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLUMN_NAMES, H, THINGS, W, cellAt, footprint, generateSite, nameOf, standing, xOf, yOf } from '../src/shared/site.ts';

export const SEED0 = 4100;
const here = dirname(fileURLToPath(import.meta.url));
const ref = (cell) => `${COLUMN_NAMES[xOf(cell)]}${yOf(cell) + 1}`;
/** The cell a square's name stands for (F7, AC12), or -1. */
export const cellOf = (spot) => {
  const m = /^([A-Z]{1,2})(\d+)$/.exec(spot);
  const x = m ? COLUMN_NAMES.indexOf(m[1]) : -1;
  const y = m ? Number(m[2]) - 1 : -1;
  return x >= 0 && y >= 0 && y < H ? cellAt(x, y) : -1;
};
const MARKS = 'abcdefghijklmnopqrstuvwxyz0123456789';

const dump = (n) => {
  const site = generateSite(SEED0 + n);
  const at = new Map(site.landmarks.flatMap((l, i) => footprint(l).map((c) => [c, MARKS[i % MARKS.length]])));
  const twins = (l) => site.landmarks.filter((o) => o.kind === l.kind).length > 1;
  const lines = [`=== island ${n} (seed ${SEED0 + n}) ===`, `    ${COLUMN_NAMES.map((c) => c[c.length - 1]).join('')}`];
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const cell = cellAt(x, y);
      row += at.get(cell) ?? (site.tiles[cell] === '~' ? ' ' : '.');
    }
    lines.push(`${String(y + 1).padStart(3)} ${row}`);
  }
  site.landmarks.forEach((l, i) => {
    const notes = [l.hidden ? 'HIDDEN' : '', twins(l) ? 'one of several' : '', l.west ? 'faces west' : THINGS[l.kind].points ? 'faces east' : ''].filter(Boolean).join(', ');
    lines.push(`  ${MARKS[i % MARKS.length]} ${ref(l.cell).padEnd(4)} ${THINGS[l.kind].name}${l.tint ? ` (${nameOf(l)} once uncovered)` : ''}${notes ? `  [${notes}]` : ''}`);
  });
  return lines.join('\n');
};

const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'dump') {
  for (let n = Number(a); n <= Number(b ?? a); n++) console.log(dump(n) + '\n');
} else if (cmd === 'build') {
  const { DRAFT, SCENES = {}, WORDS = {} } = await import('./bank-draft.mjs');
  const { dressed } = await import('../src/shared/dress.ts');
  const regrow = a === 'regrow';
  const kept = regrow ? [] : (await import('../src/shared/bank.ts').catch(() => ({ BANK: [] }))).BANK;
  const siteFor = (seed) => {
    const old = kept.find((k) => k.seed === seed && k.tiles);
    if (!old) return generateSite(seed);
    if (old.theme && old.pools && old.rivers) return { seed, name: old.name, tiles: old.tiles, landmarks: old.landmarks, theme: old.theme, pools: old.pools, rivers: old.rivers };
    // Kept from before an island recorded its world and its fresh water: grown once more, only to read those off.
    const grown = generateSite(seed);
    if (grown.tiles !== old.tiles) throw new Error(`island ${seed} no longer grows as it is kept, so its water can't be read off`);
    return { seed, name: old.name, tiles: old.tiles, landmarks: old.landmarks, theme: old.theme ?? grown.theme, pools: grown.pools, rivers: grown.rivers };
  };
  const out = [];
  const problems = [];
  for (const [key, riddles] of Object.entries(DRAFT)) {
    const n = Number(key);
    const site = siteFor(SEED0 + n);
    const worn = dressed(site).landmarks;
    const stands = standing(worn);
    const cells = new Set();
    // The scene the Keeper set on this island: things added on free land. [square, kind, { says, west, tint }]
    const scene = [];
    for (const [spot, kind, more = {}] of SCENES[n] ?? []) {
      const cell = cellOf(spot);
      const mark = { cell, kind, ...(more.west ? { west: true } : {}), ...(more.tint ? { tint: more.tint } : {}), ...(more.sealed ? { sealed: true } : {}) };
      const say = `island ${n}, scene ${kind} (${spot})`;
      if (cell < 0 || !THINGS[kind]) problems.push(`${say}: no such square or thing`);
      else
        for (const c of footprint(mark)) {
          if (site.tiles[c] === '~' || site.tiles[c] === undefined) problems.push(`${say}: in water`);
          else if (stands.has(c)) problems.push(`${say}: something stands on ${ref(c)}`);
          stands.add(c);
        }
      scene.push(mark);
    }
    // What is written on things, by square: the scene's own, and any thing the island already had.
    const words = {};
    for (const [spot, , more = {}] of SCENES[n] ?? []) if (more.says) words[cellOf(spot)] = more.says;
    for (const [spot, text] of Object.entries(WORDS[n] ?? {})) {
      const cell = cellOf(spot);
      if (![...worn, ...scene].some((l) => l.cell === cell)) problems.push(`island ${n}: words on ${spot}, where nothing stands`);
      words[cell] = text;
    }
    for (const [cell, text] of Object.entries(words)) if (text.length > 70) problems.push(`island ${n}: ${text.length} letters written on ${ref(Number(cell))}`);
    if (riddles.length !== 3) problems.push(`island ${n}: ${riddles.length} riddles, not 3`);
    riddles.forEach(([spot, riddle], i) => {
      const cell = cellOf(spot);
      const say = `island ${n}, riddle ${i + 1} (${spot})`;
      if (cell < 0) problems.push(`${say}: not a square`);
      else if (site.tiles[cell] === '~') problems.push(`${say}: in the sea`);
      else if (cells.has(cell)) problems.push(`${say}: two riddles share it`);
      if (riddle.length > 130) problems.push(`${say}: ${riddle.length} letters, over 130`);
      if (/[:;—–]/.test(riddle)) problems.push(say + ': has a colon, a semicolon or a dash');
      cells.add(cell);
    });
    out.push({ seed: SEED0 + n, site, scene, words, riddles: riddles.map(([spot, riddle], i) => ({ cell: cellOf(spot), riddle, level: i + 1 })) });
  }
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  const mark = (l) => `{ cell: ${l.cell}, kind: '${l.kind}'${l.tint ? `, tint: '${l.tint}'` : ''}${l.west ? ', west: true' : ''}${l.hidden ? ', hidden: true' : ''}${l.sealed ? ', sealed: true' : ''} }`;
  const body = out.map((o) => `  {\n    seed: ${o.seed},\n    name: ${JSON.stringify(o.site.name)},\n    theme: '${o.site.theme}',\n    tiles: '${o.site.tiles}',\n    pools: ${JSON.stringify(o.site.pools)},\n    rivers: ${JSON.stringify(o.site.rivers)},\n    landmarks: [${o.site.landmarks.map(mark).join(', ')}],\n    scene: [${o.scene.map(mark).join(', ')}],\n    words: ${JSON.stringify(o.words)},\n    riddles: [\n${o.riddles.map((r) => `      { cell: ${r.cell}, level: ${r.level}, riddle: ${JSON.stringify(r.riddle)} },`).join('\n')}\n    ],\n  },`).join('\n');
  writeFileSync(
    join(here, '..', 'src', 'shared', 'bank.ts'),
    `// Written by scripts/bank.mjs from scripts/bank-draft.mjs. Don't edit it by hand: edit the draft and build.\n//\n// The Keeper's riddles, written by hand for each island: an easy one, a tricky one and a\n// hard one. Each island is kept whole, its land and everything standing on it, exactly as\n// it was grown: the game uses this and never grows it again. The scene is what the Keeper\n// set on it by hand, and the words are what is written on its things, by square.\n// This file holds every answer. It is used by the server only and must never be\n// imported from src/client.\n\nimport type { Landmark, Theme } from './site.ts';\n\nexport type BankRiddle = { cell: number; level: 1 | 2 | 3; riddle: string };\nexport type BankIsland = { seed: number; name: string; theme: Theme; tiles: string; pools: readonly (readonly number[])[]; rivers: readonly (readonly number[])[]; landmarks: readonly Landmark[]; scene?: readonly Landmark[]; words?: Readonly<Record<number, string>>; riddles: readonly BankRiddle[] };\n\nexport const BANK: readonly BankIsland[] = [\n${body}\n];\n`
  );
  console.log(`${out.length} islands, ${out.length * 3} riddles`);
} else {
  console.log('usage: bank.mjs dump <from> [to] | build');
}
