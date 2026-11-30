// Prints islands as text, to see what the generator grows.
//   node --experimental-strip-types --no-warnings scripts/islands.mjs 4101 4102     these seeds, drawn
//   node --experimental-strip-types --no-warnings scripts/islands.mjs survey 4101 60  a line each for sixty seeds
import { H, THINGS, W, cellAt, footprint, generateSite, isBig, nameOf, recipeOf } from '../src/shared/site.ts';

const draw = (seed) => {
  const site = generateSite(seed);
  const at = new Map();
  for (const l of site.landmarks) for (const c of footprint(l)) at.set(c, isBig(l.kind) ? '@' : l.kind === 'bridge' ? '=' : 'o');
  const rows = [];
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const c = cellAt(x, y);
      row += at.get(c) ?? (site.tiles[c] === '~' ? ' ' : site.tiles[c] === 'g' ? ',' : site.tiles[c]);
    }
    rows.push(row);
  }
  return { site, text: rows.join('\n') };
};

const args = process.argv.slice(2);
if (args[0] === 'survey') {
  const from = Number(args[1] ?? 4101);
  for (let seed = from; seed < from + Number(args[2] ?? 32); seed++) {
    const t0 = Date.now();
    const site = generateSite(seed);
    const r = recipeOf(seed);
    const land = [...site.tiles].filter((t) => t !== '~').length;
    const kinds = {};
    for (const t of site.tiles) kinds[t] = (kinds[t] ?? 0) + 1;
    const bigs = site.landmarks.filter((l) => isBig(l.kind)).map((l) => l.kind);
    console.log(`${seed} ${r.size.padEnd(6)} ${r.shape.padEnd(9)} ${r.theme.padEnd(6)} land ${String(land).padStart(3)} things ${site.landmarks.length} ${Date.now() - t0}ms  f${kinds.f ?? 0} m${kinds.m ?? 0} c${kinds.c ?? 0} h${kinds.h ?? 0} bridges ${site.landmarks.filter((l) => l.kind === 'bridge').length}  ${bigs.join(' ')}`);
  }
} else {
  for (const a of args) {
    const { site, text } = draw(Number(a));
    console.log(`=== ${a} ${site.name} ${JSON.stringify(recipeOf(Number(a)))}\n${text}\n${site.landmarks.filter((l) => isBig(l.kind)).map((l) => nameOf(l) + ' ' + THINGS[l.kind].shape.join('/')).join(', ')}\n`);
  }
}
