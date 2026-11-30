// Draws every set in this folder and writes the files the game uses.
//   node --experimental-strip-types --no-warnings scripts/art/all.mjs            write the sprite files, and the list of things in src/shared/site.ts
//   node --experimental-strip-types --no-warnings scripts/art/all.mjs sheets     also write a picture of every set into recordings/art/
//
//   scripts/art/{shore2,farm2,ruins2,giants2,shapes}.mjs   ->  src/client/curios/{shore2,farm2,ruins2,curios2,giants2,shapes}.ts
//   scripts/art/props.mjs                                  ->  src/client/curios/props.ts (things placed by hand only: their kinds are written into src/shared/site.ts by hand, at the end)
//   scripts/art/{frost,volcano,jungle,desert,haunted}.mjs  ->  src/client/curios/<world>.ts (its things, their second frames, its ground decor)
//                                                              and that world's kinds, names, homes and shapes in src/shared/site.ts
//   scripts/art/decor.mjs                                  ->  src/client/curios/decor.ts (ground decor of the five older worlds)
//   scripts/art/fx.mjs                                     ->  src/client/fx.ts (creatures, weather, the treasure chest)
//
// A set that is not finished (a world with nothing drawn, an older set that has lost a kind the game uses) is left as it is in the game, with a warning.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { faults, sheet } from './draw.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const curios = join(root, 'src', 'client', 'curios');
const load = async (file) => import(pathToFileURL(join(here, `${file}.mjs`)).href);
const warn = [];

/** Drawn, looked at, and left out. */
const DROPPED = ['turtle', 'conch', 'barrow', 'bicycle', 'wardrobe'];

const literal = (rows) => `[\n${rows.map((r) => `  '${r}',`).join('\n')}\n]`;
const header = (comment) => `import type { Sprite } from '../sprites.ts';\n\n/*\n${comment.split('\n').map((l) => ` * ${l}`).join('\n')}\n */\n`;

/** Runs every drawing of a set: { kind: rows } for the first frames and { kind: rows } for the second frames of those that move. */
const drawn = (set, limits = () => ({})) => {
  const first = {};
  const second = {};
  for (const [kind, draw] of Object.entries(set)) {
    if (DROPPED.includes(kind)) continue;
    const made = draw();
    const list = Array.isArray(made[0]) ? made : [made];
    const wrong = faults(kind, list[0], limits(kind));
    if (wrong.length > 0) warn.push(...wrong);
    first[kind] = list[0];
    if (list[1] && list[1].length === list[0].length && list[1][0].length === list[0][0].length) second[kind] = list[1];
  }
  return { first, second };
};

const record = (name, sprites, type = 'Record<string, Sprite>') => `\nexport const ${name} = { ${Object.keys(sprites).map((k) => `${k}: ${k.toUpperCase()}`).join(', ')} } satisfies ${type};\n`;
const constants = (sprites, suffix = '') => Object.entries(sprites).map(([k, rows]) => `\nconst ${k.toUpperCase()}${suffix}: Sprite = ${literal(rows)};\n`).join('');

/** The kinds a sprite file of the game holds now (the keys of its record). */
const kindsIn = (path, name) => {
  if (!existsSync(path)) return [];
  const m = new RegExp(`export const ${name} = \\{([^}]*)\\}`).exec(readFileSync(path, 'utf8'));
  return m ? [...m[1].matchAll(/(\w+):/g)].map((x) => x[1]) : [];
};

const sheets = process.argv[2] === 'sheets';
const pictures = join(root, 'recordings', 'art');
if (sheets) mkdirSync(pictures, { recursive: true });
const picture = (name, sprites, per, ground) => {
  if (sheets && Object.keys(sprites).length > 0) sheet(join(pictures, `${name}.png`), sprites, 4, per, ground);
};

// ---- the older sets: one record of sprites each ----
const OLDER = [
  ['shore2', 'shore2', 'SHORE2', 'More things for the shore.'],
  ['farm2', 'farm2', 'FARM2', 'More things for a farm and a village, and the animals that live there.'],
  ['ruins2', 'ruins2', 'RUINS2', 'More old and strange things.'],
  ['ruins2', 'curios2', 'CURIOS2', 'More things with no business on an island.'],
  ['giants2', 'giants2', 'GIANTS2', 'Ten more giants: each takes up three squares by two.'],
  ['shapes', 'shapes', 'SHAPES', 'Things of other shapes: long, tall, bent, or with a square left open inside. And the bridge.'],
  ['props', 'props', 'PROPS', 'Props for the Keeper’s scenes: placed by hand, never by the island generator. The ones that point are drawn facing east.'],
];
const THINGS = (await import(pathToFileURL(join(root, 'src', 'shared', 'site.ts')).href)).THINGS;
const shapeLimits = (kind, info = {}) => {
  const shape = info[kind]?.shape ?? THINGS[kind]?.shape;
  return shape ? { maxW: shape[0].length * 16 + 2, minW: (shape[0].length - 1) * 16 + 1, maxH: shape.length * 16 + 18 } : kind === 'bridge' ? { maxW: 28, maxH: 14 } : {};
};
for (const [file, out, name, about] of OLDER) {
  const set = (await load(file))[name];
  const { first } = drawn(set, shapeLimits);
  const path = join(curios, `${out}.ts`);
  const lost = kindsIn(path, name).filter((k) => !(k in first));
  if (lost.length > 0) {
    warn.push(`${out}: not written, the drawings of ${lost.join(', ')} are gone from scripts/art/${file}.mjs`);
    continue;
  }
  writeFileSync(path, header(`${about}\nDrawn by scripts/art/${file}.mjs: edit that and run scripts/art/all.mjs.`) + constants(first) + record(name, first));
  picture(out, first, out === 'giants2' || out === 'shapes' ? 6 : 12);
  console.log(`${out}: ${Object.keys(first).length}`);
}

// ---- the new worlds: their things, the second frames of those that move, and their ground decor ----
const WORLDS = ['frost', 'volcano', 'jungle', 'desert', 'haunted'];
const DECOR_GROUPS = ['trees', 'rocks', 'peaks', 'reeds', 'bush', 'bits'];
const decorSource = (name, decor) => {
  let ts = '';
  const lists = {};
  for (const group of DECOR_GROUPS) {
    lists[group] = (decor[group] ?? []).map((draw, i) => {
      const id = `${name}_${group.toUpperCase()}_${i + 1}`;
      ts += `\nconst ${id}: Sprite = ${literal(draw())};\n`;
      return id;
    });
  }
  return ts + `\nexport const ${name}_DECOR = { ${DECOR_GROUPS.map((g) => `${g}: [${lists[g].join(', ')}]`).join(', ')} } satisfies Record<string, readonly Sprite[]>;\n`;
};
const decorPicture = (decor) => Object.fromEntries(DECOR_GROUPS.flatMap((g) => (decor[g] ?? []).map((draw, i) => [`${g}${i}`, draw()])));
const worlds = {};
for (const world of WORLDS) {
  const NAME = world.toUpperCase();
  const mod = await load(world);
  const info = mod[`${NAME}_INFO`];
  const missing = Object.keys(info).filter((k) => typeof mod[NAME][k] !== 'function');
  const decor = mod[`${NAME}_DECOR`];
  const bare = ['trees', 'rocks', 'peaks', 'reeds', 'bush'].filter((g) => (decor[g] ?? []).length === 0);
  if (missing.length > 0 || bare.length > 0) {
    warn.push(`${world}: not written yet (${missing.length} of its things are not drawn${bare.length > 0 ? `, no ${bare.join(' or ')}` : ''})`);
    continue;
  }
  const { first, second } = drawn(mod[NAME], (kind) => shapeLimits(kind, info));
  writeFileSync(
    join(curios, `${world}.ts`),
    header(`The ${world} world: what stands on its islands, the second drawing of the things that move, and what its ground is dressed with.\nDrawn by scripts/art/${world}.mjs: edit that and run scripts/art/all.mjs.`) +
      constants(first) +
      constants(second, '_2') +
      record(NAME, first) +
      `\nexport const ${NAME}_ALT = { ${Object.keys(second).map((k) => `${k}: ${k.toUpperCase()}_2`).join(', ')} } satisfies Record<string, Sprite>;\n` +
      decorSource(NAME, decor)
  );
  worlds[world] = info;
  picture(world, first, 8, mod.GROUND);
  picture(`${world}-decor`, decorPicture(decor), 15, mod.GROUND);
  console.log(`${world}: ${Object.keys(first).length} things, ${Object.keys(second).length} that move`);
}

// One file that gathers the worlds that are drawn, so the game imports them all from one place.
{
  const done = Object.keys(worlds);
  const ts =
    `${done.map((w) => `import { ${w.toUpperCase()}, ${w.toUpperCase()}_ALT, ${w.toUpperCase()}_DECOR } from './${w}.ts';`).join('\n')}\nimport type { Sprite } from '../sprites.ts';\n\n` +
    `/*\n * The newer worlds, gathered: every thing that stands on their islands, the second drawing of the ones that move,\n * and what each world's ground is dressed with. Written by scripts/art/all.mjs.\n */\n` +
    `export const WORLD_SPRITES = { ${done.map((w) => `...${w.toUpperCase()}`).join(', ')} };\n` +
    `export const WORLD_ALT = { ${done.map((w) => `...${w.toUpperCase()}_ALT`).join(', ')} } satisfies Record<string, Sprite>;\n` +
    `export const WORLD_DECOR = { ${done.map((w) => `${w}: ${w.toUpperCase()}_DECOR`).join(', ')} } satisfies Record<string, Record<string, readonly Sprite[]>>;\n`;
  writeFileSync(join(curios, 'worlds.ts'), ts);
}

// ---- ground decor of the five older worlds ----
{
  const mod = await load('decor');
  let ts = header('What the ground of the five older worlds is dressed with: trees, rocks, peaks, reeds, bushes and small bits.\nDrawn by scripts/art/decor.mjs: edit that and run scripts/art/all.mjs.');
  let all = {};
  for (const world of ['mixed', 'shore', 'farm', 'ruins', 'curios']) {
    const decor = mod[`${world.toUpperCase()}_DECOR`];
    ts += decorSource(world.toUpperCase(), decor);
    all = { ...all, ...Object.fromEntries(Object.entries(decorPicture(decor)).map(([k, v]) => [`${world}${k}`, v])) };
  }
  writeFileSync(join(curios, 'decor.ts'), ts);
  picture('decor', all, 14);
  console.log('decor: 5 worlds');
}

// ---- creatures, weather and the chest ----
{
  const mod = await load('fx');
  let ts = `import type { Sprite } from './sprites.ts';\n\n/*\n * Creatures, weather and the treasure chest: small drawings in several frames, for whatever moves on the map\n * and for the moment a cache is found.\n * Drawn by scripts/art/fx.mjs: edit that and run scripts/art/all.mjs.\n */\n`;
  const names = [];
  const flat = {};
  for (const [name, draw] of Object.entries(mod.FX)) {
    const list = draw();
    ts += `\nconst ${name.toUpperCase()}: readonly Sprite[] = [\n${list.map((rows) => `  ${literal(rows).replace(/\n/g, '\n  ')},`).join('\n')}\n];\n`;
    names.push(name);
    list.forEach((rows, i) => (flat[`${name}${i}`] = rows));
  }
  ts += `\nexport const FX = { ${names.map((n) => `${n}: ${n.toUpperCase()}`).join(', ')} } satisfies Record<string, readonly Sprite[]>;\n`;
  writeFileSync(join(root, 'src', 'client', 'fx.ts'), ts);
  picture('fx', flat, 10, mod.GROUND);
  console.log(`fx: ${names.length}`);
}

// ---- the list of things in src/shared/site.ts: the kinds, names, homes and shapes of the worlds that are drawn ----
{
  const path = join(root, 'src', 'shared', 'site.ts');
  let src = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const between = (tag, body) => {
    const open = `// <${tag}>`;
    const close = `// </${tag}>`;
    const a = src.indexOf(open);
    const b = src.indexOf(close);
    if (a < 0 || b < 0) throw new Error(`src/shared/site.ts has no ${open} ... ${close}`);
    src = src.slice(0, a + open.length) + '\n' + body + '  ' + src.slice(b);
  };
  const quote = (s) => `'${s.replace(/'/g, '’')}'`;
  between('worlds:kinds', Object.entries(worlds).map(([world, info]) => `  // the ${world} world\n${Object.keys(info).map((k) => `  '${k}',\n`).join('')}`).join(''));
  between(
    'worlds:things',
    Object.entries(worlds)
      .map(([, info]) => Object.entries(info).map(([k, t]) => `  ${k}: { name: ${quote(t.name)}, home: [${t.home.map((h) => `'${h}'`).join(', ')}]${t.shape ? `, shape: [${t.shape.map((r) => `'${r}'`).join(', ')}]` : ''} },\n`).join('') + '\n')
      .join('')
  );
  between('worlds:favourites', Object.entries(worlds).map(([world, info]) => `  ${world}: [${Object.keys(info).filter((k) => !info[k].shape).map((k) => `'${k}'`).join(', ')}],\n`).join(''));
  between('worlds:bigs', Object.entries(worlds).map(([world, info]) => `  ${world}: [${Object.keys(info).filter((k) => info[k].shape).map((k) => `'${k}'`).join(', ')}],\n`).join(''));
  writeFileSync(path, src);
  console.log(`site.ts: ${Object.values(worlds).reduce((n, info) => n + Object.keys(info).length, 0)} kinds from ${Object.keys(worlds).length} worlds`);
}

if (warn.length > 0) console.log(`\nWARNINGS:\n${[...new Set(warn)].join('\n')}`);
