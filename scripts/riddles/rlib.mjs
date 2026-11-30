// Shared by the riddle-writing aids: reads an island of the bank and works out the square a relation lands on.
//   mid a,b        exactly halfway between a and b
//   ext a,b        from a to b, then the same again
//   cross a,b      the column of a, the row of b
//   sea a,D        from a in direction D, the last square of land before water
//   across a,D     from a in direction D to the water, over it, the first square of land beyond
//   step a,D,n     n squares from a in direction D (n may be #kind: how many of that kind the chart shows)
//   slide a,D      from a in direction D until the next square is water or has something on it
//   knight a,b     a chess knight's move from a, landing as near b as it can
//   move a,dx,dy   so many squares east and south of a
//   open a         the square a leaves open inside itself
//   near a,D,T     from a in direction D, the first square of ground T (c field, h high, m marsh, t woods, f meadow, . sand)
//   at X           a square by name
// A thing is its plain name; name@N name@S name@E name@W for the end of a big thing that way;
// or @N @S @E @W alone for the thing furthest that way.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const load = async (root) => {
  const at = (file) => pathToFileURL(resolve(root, file)).href;
  const site = await import(at('src/shared/site.ts'));
  const { BANK } = await import(at('src/shared/bank.ts'));
  const { DRESS, dressed } = await import(at('src/shared/dress.ts'));
  return { ...site, BANK, DRESS, dressed };
};

export const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export const WORD = { N: 'north', S: 'south', E: 'east', W: 'west' };

/** An island of the bank as the game reads it, with any dress it wears. `plain` leaves the dress off. */
export const island = (lib, n, { plain = false } = {}) => {
  const { COLUMN_NAMES, H, W, THINGS, cellAt, standing, footprint, openIn, xOf, yOf, isBig } = lib;
  const kept = lib.BANK.find((b) => b.seed === 4100 + n);
  if (!kept) throw new Error(`island ${n} is not in the bank`);
  const site = { tiles: kept.tiles, landmarks: plain ? kept.landmarks : lib.dressed(kept).landmarks };
  const stands = standing(site.landmarks);
  const inGrid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const tile = (x, y) => (inGrid(x, y) ? site.tiles[cellAt(x, y)] : '~');
  const land = (x, y) => tile(x, y) !== '~';
  const free = (x, y) => land(x, y) && !stands.has(cellAt(x, y));
  const ref = (p) => `${COLUMN_NAMES[p.x] ?? '?'}${p.y + 1}`;
  const at = (cell) => ({ x: xOf(cell), y: yOf(cell) });
  const nameOf = (l) => THINGS[l.kind].name.toLowerCase();
  const errors = [];
  const say = (m) => errors.push(m);
  const end = (l, d) => {
    const cells = footprint(l).map(at);
    const key = { N: (p) => [p.y, -p.x], S: (p) => [-p.y, p.x], W: (p) => [p.x, -p.y], E: (p) => [-p.x, -p.y] }[d];
    return [...cells].sort((a, b) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1])[0];
  };
  const thing = (spec) => {
    if (/^@[NSEW]$/.test(spec)) {
      const f = { '@N': (p) => -p.y, '@S': (p) => p.y, '@E': (p) => p.x, '@W': (p) => -p.x }[spec];
      const ranked = site.landmarks.filter((l) => l.kind !== 'bridge').map((l) => ({ l, v: Math.max(...footprint(l).map((c) => f(at(c)))) })).sort((a, b) => b.v - a.v);
      if (ranked[0].v === ranked[1].v || ranked[0].l.hidden) say(`${spec} is a tie, or is off the chart`);
      return at(ranked[0].l.cell);
    }
    const [name, part] = spec.split('@');
    const all = site.landmarks.filter((l) => nameOf(l) === name);
    if (all.length !== 1 || all[0].hidden) say(`"${name}" is ${all.length === 0 ? 'not there' : all.length > 1 ? 'one of several' : 'hidden'}`);
    if (!all[0]) return { x: 0, y: 0 };
    return part ? end(all[0], part) : at(all[0].cell);
  };
  const count = (name) => site.landmarks.filter((l) => !l.hidden && nameOf(l) === name).length;
  /** The square a relation lands on, or null. Problems go to `errors`. */
  const solve = (how) => {
    const op = how.slice(0, how.indexOf(' '));
    const args = how.slice(how.indexOf(' ') + 1).split(',');
    let p = null;
    if (op === 'at') {
      const m = /^([A-Z]{1,2})(\d+)$/.exec(args[0]);
      p = { x: COLUMN_NAMES.indexOf(m[1]), y: Number(m[2]) - 1 };
    } else if (op === 'open') {
      const all = site.landmarks.filter((l) => nameOf(l) === args[0]);
      const open = all.length === 1 ? openIn(all[0]) : [];
      if (open.length !== 1) say(`${how}: no one open square`);
      else p = at(open[0]);
    } else {
      const a = thing(args[0]);
      if (op === 'mid') { const b = thing(args[1]); p = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
      else if (op === 'ext') { const b = thing(args[1]); p = { x: 2 * b.x - a.x, y: 2 * b.y - a.y }; }
      else if (op === 'cross') { const b = thing(args[1]); p = { x: a.x, y: b.y }; }
      else if (op === 'move') p = { x: a.x + Number(args[1]), y: a.y + Number(args[2]) };
      else if (op === 'step') {
        const [dx, dy] = DIRS[args[1]];
        const n = args[2].startsWith('#') ? count(args[2].slice(1)) : Number(args[2]);
        if (n < 1 || (n < 2 && args[2].startsWith('#'))) say(`${how}: a count of ${n}`);
        p = { x: a.x + dx * n, y: a.y + dy * n };
        for (let i = 1; i < n; i++) if (!land(a.x + dx * i, a.y + dy * i)) say(`${how} crosses water`);
      } else if (op === 'slide') {
        const [dx, dy] = DIRS[args[1]];
        let k = 0;
        while (free(a.x + dx * (k + 1), a.y + dy * (k + 1))) k++;
        if (k < 2) say(`${how}: slides only ${k}`);
        p = { x: a.x + dx * k, y: a.y + dy * k };
      } else if (op === 'near') {
        const [dx, dy] = DIRS[args[1]];
        let k = 1;
        while (land(a.x + dx * k, a.y + dy * k) && tile(a.x + dx * k, a.y + dy * k) !== args[2]) k++;
        if (!land(a.x + dx * k, a.y + dy * k) || k < 2) say(`${how}: no such ground that way, or it is right there`);
        p = { x: a.x + dx * k, y: a.y + dy * k };
      } else if (op === 'sea' || op === 'across') {
        const [dx, dy] = DIRS[args[1]];
        let k = 0;
        while (land(a.x + dx * (k + 1), a.y + dy * (k + 1))) k++;
        if (op === 'sea') {
          if (k < 2) say(`${how}: only ${k} squares to the water`);
          p = { x: a.x + dx * k, y: a.y + dy * k };
        } else {
          let j = k + 1;
          while (inGrid(a.x + dx * j, a.y + dy * j) && !land(a.x + dx * j, a.y + dy * j)) j++;
          if (j - k - 1 < 1 || j - k - 1 > 9 || !inGrid(a.x + dx * j, a.y + dy * j)) say(`${how}: ${j - k - 1} squares of water`);
          p = { x: a.x + dx * j, y: a.y + dy * j };
        }
      } else if (op === 'knight') {
        const b = thing(args[1]);
        const moves = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
          .map(([dx, dy]) => ({ x: a.x + dx, y: a.y + dy }))
          .filter((m) => free(m.x, m.y))
          .map((m) => ({ ...m, d: Math.hypot(m.x - b.x, m.y - b.y) }))
          .sort((m, n2) => m.d - n2.d);
        if (moves.length < 2 || moves[0].d === moves[1].d) say(`${how}: no single nearest move`);
        p = moves[0] ?? null;
      } else say(`unknown ${op}`);
    }
    const ok = p && Number.isInteger(p.x) && Number.isInteger(p.y) && free(p.x, p.y);
    if (!ok) say(`${how} is not free land${p ? ` (${ref(p)})` : ''}`);
    return ok ? p : null;
  };
  return { site, stands, land, free, tile, ref, at, nameOf, thing, end, count, solve, errors, isBig, footprint, openIn, THINGS, W, H };
};
