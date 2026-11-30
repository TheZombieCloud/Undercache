// Draws one file of this folder to PNGs and checks every drawing the way the game's tests do.
//
//   node --experimental-strip-types --no-warnings scripts/art/preview.mjs frost
//       every drawing in scripts/art/frost.mjs  ->  scripts/art/out/frost.png        (6 times life size)
//                                                   scripts/art/out/frost-small.png  (2 times: about what a phone shows)
//                                                   scripts/art/out/frost-decor.png  (trees, rocks and so on, if the file has them)
//   node ... scripts/art/preview.mjs frost polarbear yeti      only these
//
// A file exports one or more sets ({ kind: () => rows }, or () => [rows, rows] for a thing with
// two frames). It may export INFO ({ kind: { name, home, shape } }), DECOR ({ trees: [() => rows], ... })
// and GROUND (two colours to draw the sheet on).
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { faults, sheet } from './draw.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const [file, ...only] = process.argv.slice(2);
if (!file) {
  console.log('usage: preview.mjs <file without .mjs> [kind ...]');
  process.exit(1);
}
const mod = await import(pathToFileURL(join(here, `${file}.mjs`)).href);
// Shapes of things already in the game come from the game itself.
let THINGS = {};
try {
  THINGS = (await import(pathToFileURL(join(here, '..', '..', 'src', 'shared', 'site.ts')).href)).THINGS;
} catch {
  // Run without --experimental-strip-types: only the file's own INFO is known.
}
const info = Object.assign({}, ...Object.entries(mod).filter(([k]) => k.endsWith('INFO')).map(([, v]) => v));
const ground = mod.GROUND ?? ['#8fc356', '#f2dc9c'];
const out = join(here, 'out');
mkdirSync(out, { recursive: true });

/** Size limits for the decor of the ground. */
const DECOR_LIMITS = { trees: [16, 19], rocks: [16, 12], peaks: [17, 12], reeds: [9, 8], bush: [10, 8], bits: [5, 4] };

const problems = [];
const things = {};
for (const [name, set] of Object.entries(mod)) {
  if (name.endsWith('INFO') || name.endsWith('DECOR') || name === 'GROUND' || typeof set !== 'object') continue;
  for (const [kind, draw] of Object.entries(set)) {
    if (only.length > 0 && !only.includes(kind)) continue;
    if (typeof draw !== 'function') continue;
    let made;
    try {
      made = draw();
    } catch (err) {
      problems.push(`${kind}: threw ${err.message}`);
      continue;
    }
    const list = Array.isArray(made[0]) ? made : [made];
    const shape = info[kind]?.shape ?? THINGS[kind]?.shape;
    const size = info[kind]?.size;
    const limits = size ? { maxW: size[0], maxH: size[1] } : shape ? { maxW: shape[0].length * 16 + 2, minW: (shape[0].length - 1) * 16 + 1, maxH: shape.length * 16 + 18 } : kind === 'bridge' ? { maxW: 28, maxH: 14 } : {};
    list.forEach((rows, i) => {
      things[i === 0 ? kind : `${kind}~${i + 1}`] = rows;
      problems.push(...faults(kind, rows, limits).filter((f) => !(size && f.includes('floats'))));
      if (i > 0 && (rows.length !== list[0].length || rows[0].length !== list[0][0].length)) problems.push(`${kind}: frame ${i + 1} is not the size of frame 1 (use frames())`);
    });
    const wanted = info[kind]?.frames ?? (info[kind]?.moves ? 2 : null);
    if (wanted && list.length !== wanted) problems.push(`${kind}: ${list.length} frame(s), wanted ${wanted}`);
    if (only.length === 0 && Object.keys(info).length > 0 && !info[kind]) problems.push(`${kind}: not in INFO`);
  }
}
if (only.length === 0) for (const kind of Object.keys(info)) if (!things[kind]) problems.push(`${kind}: in INFO but not drawn yet`);

const count = Object.keys(things).length;
if (count > 0) {
  const widest = Math.max(...Object.values(things).map((r) => r[0].length));
  const per = Math.max(2, Math.min(count, Math.floor(1500 / ((widest + 3) * 6))));
  sheet(join(out, `${file}.png`), things, 6, per, ground);
  sheet(join(out, `${file}-small.png`), things, 2, Math.max(2, Math.min(count, Math.floor(900 / ((widest + 3) * 2)))), ground);
  console.log(`${count} drawings -> scripts/art/out/${file}.png (and -small.png)`);
  console.log(Object.entries(things).map(([k, r]) => `${k} ${r[0].length}x${r.length}`).join(', '));
}

const decors = Object.entries(mod).filter(([k]) => k.endsWith('DECOR'));
if (decors.length > 0 && only.length === 0) {
  const all = {};
  for (const [world, decor] of decors) for (const [group, list] of Object.entries(decor)) {
    const tag = decors.length > 1 ? `${world.replace('_DECOR', '').toLowerCase()}.` : '';
    const [maxW, maxH] = DECOR_LIMITS[group] ?? [16, 18];
    (Array.isArray(list) ? list : [list]).forEach((draw, i) => {
      try {
        const rows = draw();
        all[`${tag}${group}${i + 1}`] = rows;
        problems.push(...faults(`${tag}${group}${i + 1}`, rows, { maxW, maxH }));
      } catch (err) {
        problems.push(`${tag}${group}${i + 1}: threw ${err.message}`);
      }
    });
  }
  if (Object.keys(all).length > 0) {
    sheet(join(out, `${file}-decor.png`), all, 6, 13, ground);
    console.log(`${Object.keys(all).length} pieces of decor -> scripts/art/out/${file}-decor.png`);
    console.log(Object.entries(all).map(([k, r]) => `${k} ${r[0].length}x${r.length}`).join(', '));
  }
}
console.log(problems.length > 0 ? `\nPROBLEMS:\n${[...new Set(problems)].join('\n')}` : '\nNo problems.');
