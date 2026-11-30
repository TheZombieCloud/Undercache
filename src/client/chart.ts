import { H, W, cellAt, inGrid } from '../shared/site';
import type { Theme } from '../shared/site';

/*
 * The ground, as pixels. The game's rules work in cells, but nothing is drawn as
 * squares: the cell grid is smoothed into a coastline (straight shores stay where
 * they are, corners round off, stair-steps become slopes) and given a slight wobble
 * so it reads as drawn by hand. Everything else is painted from a few measurements
 * taken at every pixel: how far it is from the shore, what kind of water it is, and
 * whether this player has charted it yet.
 *
 * Two looks share one sheet:
 *
 *   uncharted   an old chart in ink: the coast, lines of water following it out to
 *               sea, hatching over the unknown land, a dotted grid. Rivers are a
 *               channel between two inked banks, lakes are ruled across
 *   charted     full colour: surf, shallows and deep water, a rim of beach, then
 *               grass, woods, sand or rock, a meadow in flower, a marsh, the furrows
 *               of a field, or high ground with snow on it. Fresh water has no surf
 *               and no beach: a dark bank, then the river's, the lake's or the pond's
 *               own colour
 *
 * Every island belongs to a world (its theme), and a world has its own ground and its
 * own water: ice on a frost island, lava on a volcano.
 */

export type Rgb = readonly [number, number, number];

export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const hash = (seed: number, a: number, b = 0): number => {
  let h = (seed ^ Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};

/** Smooth noise between 0 and 1 that repeats nowhere near: random values `period` pixels apart, blended. */
export const noiseAt = (seed: number, x: number, y: number, period: number): number => {
  const gx = x / period;
  const gy = y / period;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const v = (i: number, j: number) => (hash(seed, x0 + i, y0 + j) & 1023) / 1023;
  const top = v(0, 0) + (v(1, 0) - v(0, 0)) * sx;
  const bottom = v(0, 1) + (v(1, 1) - v(0, 1)) * sx;
  return top + (bottom - top) * sy;
};

/** The 4 x 4 ordered-dither pattern, 0 to 1: lets two flat colours meet without a hard line. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

/** A yes/no value per cell, blended between cell centres, read at one pixel. */
const blend = (cells: ArrayLike<boolean | number>, x: number, y: number, P: number): number => {
  const u = (x + 0.5) / P - 0.5;
  const v = (y + 0.5) / P - 0.5;
  const x0 = Math.floor(u);
  const y0 = Math.floor(v);
  const fx = u - x0;
  const fy = v - y0;
  const at = (cx: number, cy: number) => (inGrid(cx, cy) && cells[cellAt(cx, cy)] ? 1 : 0);
  return at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy;
};

/** Distance in pixels from every pixel to the nearest marked one (two sweeps, straight steps 1, diagonal 1.4). */
const distances = (marked: Uint8Array, w: number, h: number): Float32Array => {
  const d = new Float32Array(w * h);
  const FAR = 1e6;
  for (let i = 0; i < d.length; i++) d[i] = marked[i] ? 0 : FAR;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let best = d[i]!;
      if (x > 0) best = Math.min(best, d[i - 1]! + 1);
      if (y > 0) {
        best = Math.min(best, d[i - w]! + 1);
        if (x > 0) best = Math.min(best, d[i - w - 1]! + 1.4);
        if (x < w - 1) best = Math.min(best, d[i - w + 1]! + 1.4);
      }
      d[i] = best;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let best = d[i]!;
      if (x < w - 1) best = Math.min(best, d[i + 1]! + 1);
      if (y < h - 1) {
        best = Math.min(best, d[i + w]! + 1);
        if (x < w - 1) best = Math.min(best, d[i + w + 1]! + 1.4);
        if (x > 0) best = Math.min(best, d[i + w - 1]! + 1.4);
      }
      d[i] = best;
    }
  }
  return d;
};

/** What kind of water a pixel is. Land is 0. */
export const SEA = 1;
export const LAKE = 2;
export const POND = 3;
export const RIVER = 4;
/** A pool this big or bigger is a lake. A smaller one is a pond. */
export const LAKE_CELLS = 6;

/** Where an island's fresh water is: as in SiteView. */
export type Waters = { pools: readonly (readonly number[])[]; rivers: readonly (readonly number[])[] };

/** The kind of water in every cell: 0 for land, then SEA, LAKE, POND or RIVER. */
export const waterCells = (tiles: string, water: Waters | null): Uint8Array => {
  const out = new Uint8Array(W * H);
  for (let c = 0; c < out.length; c++) if (tiles[c] === '~') out[c] = SEA;
  if (water) {
    for (const pool of water.pools) for (const c of pool) if (out[c]) out[c] = pool.length >= LAKE_CELLS ? LAKE : POND;
    for (const river of water.rivers) for (const c of river) if (out[c]) out[c] = RIVER;
  }
  return out;
};

export type Ground = {
  /** Pixels per cell, and the size of the whole grid in pixels. */
  P: number;
  w: number;
  h: number;
  /** 1 where the pixel is land. */
  land: Uint8Array;
  /** For land: pixels to the nearest water (1 = on the shore). For water: pixels to land. */
  shore: Float32Array;
  /** For water: SEA, LAKE, POND or RIVER. For land: 1 where the nearest water is fresh (a bank, not a beach), else 0. */
  wet: Uint8Array;
  /** 1 where this player has charted the pixel. */
  charted: Uint8Array;
  /** The ground at each charted land pixel: its tile ('.', 'g', 't', 'r', 'f', 'm', 'c', 'h'), or '#' where it isn't known. */
  kind: string[];
  seed: number;
  /** Which kept survey this was measured from: see `paintGround`. */
  key: string;
  /** The ground of every cell as the old chart washes it in, or null for a chart that doesn't say. */
  ground: string | null;
  theme: Theme;
};

/**
 * What never changes about an island's sheet: where the land is, how far every pixel
 * is from the shore, and what kind of water each pixel of water is. Working this out
 * for a whole sheet takes a moment, so the big sheets are kept for as long as their
 * island is one of the last few looked at.
 */
type Survey = { land: Uint8Array; shore: Float32Array; wet: Uint8Array; ink: Uint8ClampedArray | null };
const surveys = new Map<string, Survey>();
const KEPT = 3;
/** A number for where an island's land is, whatever is under fog. */
const shapeOf = (tiles: string): number => {
  let h = 2166136261;
  for (let c = 0; c < tiles.length; c++) h = Math.imul(h ^ (tiles[c] === '~' ? 1 : 2), 16777619);
  return h >>> 0;
};
// The seed alone doesn't say which island it is: the islands a player chooses their own from all carry the same one.
const keyOf = (seed: number, tiles: string, P: number, water: Waters | null): string => `${seed}:${shapeOf(tiles)}:${P}:${water ? 1 : 0}`;

const survey = (tiles: string, seed: number, P: number, water: Waters | null): Survey => {
  const key = keyOf(seed, tiles, P, water);
  const kept = surveys.get(key);
  if (kept) {
    // Looked at again: it moves to the back of the queue to be forgotten.
    surveys.delete(key);
    surveys.set(key, kept);
    return kept;
  }
  const w = W * P;
  const h = H * P;
  const isLand = Array.from({ length: W * H }, (_, c) => tiles[c] !== '~');
  const cells = waterCells(tiles, water);
  const land = new Uint8Array(w * h);
  const wet = new Uint8Array(w * h);
  // The smaller the drawing, the steadier the hand: at a couple of pixels a cell a wobble is only noise.
  const wobble = P >= 12 ? 0.18 : P >= 4 ? 0.1 : 0.04;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = blend(isLand, x, y, P) + (noiseAt(seed, x, y, P * 0.45) - 0.5) * wobble;
      if (v > 0.47) land[i] = 1;
      // What water is nearest, going by the four cells this pixel lies between: mostly fresh, or mostly sea.
      const u = (x + 0.5) / P - 0.5;
      const t = (y + 0.5) / P - 0.5;
      const x0 = Math.floor(u);
      const y0 = Math.floor(t);
      const fx = u - x0;
      const fy = t - y0;
      let all = 0;
      let fresh = 0;
      let best = 0;
      let kind = 0;
      for (let k = 0; k < 4; k++) {
        const cx = x0 + (k & 1);
        const cy = y0 + (k >> 1);
        const type = inGrid(cx, cy) ? cells[cellAt(cx, cy)]! : SEA;
        if (!type) continue;
        const weight = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
        all += weight;
        if (type !== SEA) {
          fresh += weight;
          if (weight > best) [best, kind] = [weight, type];
        }
      }
      // Where a river meets the sea the two run into each other along an uneven line.
      const isFresh = all > 0 && fresh / all + (noiseAt(seed + 29, x, y, P * 0.35) - 0.5) * 0.3 > 0.5;
      wet[i] = land[i] ? (isFresh ? 1 : 0) : isFresh ? kind : SEA;
    }
  }
  const sea = new Uint8Array(w * h);
  for (let i = 0; i < sea.length; i++) sea[i] = land[i] ? 0 : 1;
  const toLand = distances(land, w, h);
  const toSea = distances(sea, w, h);
  const shore = new Float32Array(w * h);
  for (let i = 0; i < shore.length; i++) shore[i] = land[i] ? toSea[i]! : toLand[i]!;
  const made: Survey = { land, shore, wet, ink: null };
  // Only the big sheets are worth keeping: the small charts are quick, and there are many of them.
  if (P >= 6) {
    surveys.set(key, made);
    const oldest = surveys.keys().next().value;
    if (surveys.size > KEPT && oldest !== undefined) surveys.delete(oldest);
  }
  return made;
};

const AROUND = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** What the chart of an island is drawn from: its ground under the fog, its world, and its fresh water. As SiteView has them. */
export type Chart = { ground: string; theme: Theme } & Partial<Waters>;

/**
 * Measures the ground. `tiles` is one character per cell ('~' water, '#' land not yet
 * uncovered, otherwise the terrain) and `seen` says which cells are uncovered.
 */
export const measure = (tiles: string, seen: readonly boolean[], seed: number, P: number, chart: Chart | null = null): Ground => {
  const w = W * P;
  const h = H * P;
  const water = chart?.pools && chart.rivers ? { pools: chart.pools, rivers: chart.rivers } : null;
  const { land, shore, wet } = survey(tiles, seed, P, water);

  const real = (cell: number): string | null => {
    const t = tiles[cell];
    return t === undefined || t === '~' || t === '#' ? null : t;
  };
  const charted = new Uint8Array(w * h);
  const kind = new Array<string>(w * h).fill('');
  // Only an uncovered cell can hold charted pixels, so only those are gone through.
  for (let cy = 0; cy < H; cy++) {
    for (let cx = 0; cx < W; cx++) {
      const own = cellAt(cx, cy);
      if (!seen[own]) continue;
      for (let y = cy * P; y < (cy + 1) * P; y++) {
        for (let x = cx * P; x < (cx + 1) * P; x++) {
          // The painted area stops in a slightly uneven edge, like the end of a brush stroke.
          if (blend(seen, x, y, P) + (noiseAt(seed + 7, x, y, P * 0.4) - 0.5) * 0.34 <= 0.43) continue;
          const i = y * w + x;
          charted[i] = 1;
          if (!land[i]) continue;
          // Which cell's ground this pixel shows. The border between two kinds of ground
          // is nudged about so it isn't a straight line; a pixel of land that spilled
          // into a sea cell takes the ground of the land next to it.
          const jx = Math.floor((x + (noiseAt(seed + 11, x, y, P * 0.5) - 0.5) * P * 0.4) / P);
          const jy = Math.floor((y + (noiseAt(seed + 13, x, y, P * 0.5) - 0.5) * P * 0.4) / P);
          let t = real(inGrid(jx, jy) ? cellAt(jx, jy) : own) ?? real(own);
          for (let n = 0; t === null && n < AROUND.length; n++) {
            const nx = cx + AROUND[n]![0];
            const ny = cy + AROUND[n]![1];
            if (inGrid(nx, ny)) t = real(cellAt(nx, ny));
          }
          kind[i] = t ?? '#';
        }
      }
    }
  }
  return { P, w, h, land, shore, wet, charted, kind, seed, key: keyOf(seed, tiles, P, water), ground: chart?.ground ?? null, theme: chart?.theme ?? 'mixed' };
};

// ---- colours ----

type Pair = readonly [Rgb, Rgb];
const two = (a: string, b: string): Pair => [rgb(a), rgb(b)];
const blend2 = (a: Rgb, b: Rgb, by: number): Rgb => [Math.round(a[0] + (b[0] - a[0]) * by), Math.round(a[1] + (b[1] - a[1]) * by), Math.round(a[2] + (b[2] - a[2]) * by)];
const shade = (c: Rgb, by: number): Rgb => [Math.min(255, Math.round(c[0] * by)), Math.min(255, Math.round(c[1] * by)), Math.min(255, Math.round(c[2] * by))];

/** The chart's own colours, the same in every world: its ink and its paper. */
const C = {
  seaDots: rgb('#98bfbd'),
  burn: ['#a9c7c0', '#9bbab2'].map(rgb),
  ink: rgb('#5b3f2a'),
  line1: rgb('#5f8f98'),
  line2: rgb('#7fa9ad'),
  line3: rgb('#96bcbd'),
  fogDot: rgb('#cdb27c'),
} as const;

/** One kind of fresh water in colour: where it meets the bank, its body, and its depths. */
type Fresh = { rim: Rgb; body: Rgb; deep: Rgb };
const fresh = (rim: string, body: string, deep: string): Fresh => ({ rim: rgb(rim), body: rgb(body), deep: rgb(deep) });

/** A world's water. */
type Water = {
  /** The sea, from the surf out. */
  surf: Rgb;
  shallow: Rgb;
  mid: Rgb;
  deep: Rgb;
  seaGrid: Rgb;
  /** The sea on the old chart: the paper under a wash, so the land stands out from it and the sheet isn't one colour. */
  paper: readonly [Rgb, Rgb, Rgb];
  river: Fresh;
  lake: Fresh;
  pond: Fresh;
  /** How dark the ground is drawn where it meets fresh water: a bank, where the sea has a beach. */
  bank: number;
  /** A second colour running through fresh water in veins (cracks in ice, the bright seams of lava), how far apart and how thick. */
  vein: { colour: Rgb; period: number; width: number } | null;
  /** Fresh water on the old chart: its wash, and the ink it is ruled with. */
  inkFresh: Rgb;
  inkLine: Rgb;
};

const PAPER: readonly [Rgb, Rgb, Rgb] = [rgb('#bfdcd8'), rgb('#b6d6d3'), rgb('#add0ce')];
const PLAIN_WATER: Water = {
  surf: rgb('#cdf2e6'),
  shallow: rgb('#9be0d2'),
  mid: rgb('#62c2d0'),
  deep: rgb('#409dc3'),
  seaGrid: rgb('#4fabc9'),
  paper: PAPER,
  // A river is the clear light blue of the sky in it, a lake is deeper, and a pond is green with weed.
  river: fresh('#c6e8fb', '#7fc2f2', '#5ea9e6'),
  lake: fresh('#8fc6f0', '#4f90d8', '#3c78c4'),
  pond: fresh('#a6dcc0', '#63b89a', '#4f9f86'),
  bank: 0.62,
  vein: null,
  inkFresh: rgb('#a6cbe6'),
  inkLine: rgb('#5a86a6'),
};

/**
 * The ground of each world: its own sand, grass, woods and rock, and the tint of the
 * land on the old chart before any of it is uncovered. The pairs are the two tones of
 * the checker that shows the grid.
 */
type Base = {
  fogLand: Rgb;
  fogHatch: Rgb;
  sand: Pair;
  grass: Pair;
  grassEdge: Rgb;
  woods: Pair;
  rocky: Pair;
  /** The line of wet ground where the land meets the sea. */
  wetSand?: Rgb;
  /** A marsh, a field's furrows (light and dark) and high ground. Left out, they are the world's own woods, grass and rock pulled toward water, straw and slate. */
  marsh?: Pair;
  crops?: Pair;
  high?: Pair;
  /** What dots a meadow, and what flecks high ground (snow, unless the world says otherwise). */
  flowers?: readonly Rgb[];
  fleck?: Rgb;
  water?: Partial<Water>;
};
type Palette = Required<Omit<Base, 'water'>> & { water: Water; wash: { grass: Rgb; woods: Rgb; rocky: Rgb; marsh: Rgb; crops: Rgb; high: Rgb } };
/** How much of the ground's own colour shows through the paper on the old chart. */
const FADED = 0.5;
const POND_GREEN = rgb('#3f9a96');
const STRAW = rgb('#ecd06a');
const EARTH = rgb('#b08a4c');
const SLATE = rgb('#7f8298');
const FLOWERS = ['#f094b8', '#fff9ec', '#ffbd3d', '#cc4336', '#b9a0f0'].map(rgb);
const world = (p: Base): Palette => {
  const marsh: Pair = p.marsh ?? [blend2(p.woods[1], POND_GREEN, 0.5), blend2(p.woods[1], POND_GREEN, 0.6)];
  const crops: Pair = p.crops ?? [blend2(p.grass[0], STRAW, 0.75), blend2(p.grass[0], EARTH, 0.7)];
  const high: Pair = p.high ?? [blend2(p.rocky[0], SLATE, 0.55), blend2(p.rocky[1], SLATE, 0.6)];
  return {
    fogLand: p.fogLand,
    fogHatch: p.fogHatch,
    sand: p.sand,
    grass: p.grass,
    grassEdge: p.grassEdge,
    woods: p.woods,
    rocky: p.rocky,
    wetSand: p.wetSand ?? rgb('#d6b473'),
    marsh,
    crops,
    high,
    flowers: p.flowers ?? FLOWERS,
    fleck: p.fleck ?? rgb('#f4f6f8'),
    water: { ...PLAIN_WATER, ...p.water },
    wash: {
      grass: blend2(p.fogLand, p.grass[0], FADED),
      woods: blend2(p.fogLand, p.woods[1], FADED + 0.12),
      rocky: blend2(p.fogLand, p.rocky[1], FADED + 0.15),
      marsh: blend2(p.fogLand, marsh[1], FADED + 0.12),
      crops: blend2(p.fogLand, crops[0], FADED + 0.2),
      high: blend2(p.fogLand, high[1], FADED + 0.25),
    },
  };
};

const GROUNDS: Record<Theme, Palette> = {
  mixed: world({ fogLand: rgb('#f4e7be'), fogHatch: rgb('#e0ca96'), sand: two('#f2dc9c', '#ecd492'), grass: two('#8fc356', '#86bb50'), grassEdge: rgb('#66a244'), woods: two('#7ab24c', '#72a947'), rocky: two('#bdb98f', '#b3af86') }),
  // A beach: pale warm sand, bright tropical green, a sea the colour of a postcard.
  shore: world({
    fogLand: rgb('#f8ecc6'),
    fogHatch: rgb('#ead39c'),
    sand: two('#f8e4a8', '#f2db9c'),
    grass: two('#7ed07c', '#73c772'),
    grassEdge: rgb('#4fa85c'),
    woods: two('#55b377', '#4ca96d'),
    rocky: two('#d2c6a4', '#c8bc99'),
    water: { shallow: rgb('#a8eedb'), mid: rgb('#5fd3cf'), deep: rgb('#2fa5cb'), seaGrid: rgb('#3fb3d3') },
  }),
  // Fields: golden green, straw-coloured ground.
  farm: world({ fogLand: rgb('#eeebba'), fogHatch: rgb('#d6d08e'), sand: two('#efd896', '#e8cf8a'), grass: two('#b6cf58', '#accb4f'), grassEdge: rgb('#86a83e'), woods: two('#88b84a', '#7faf44'), rocky: two('#c9b78c', '#c0ad82') }),
  // Old stone: grey-green turf, blue-grey rock.
  ruins: world({ fogLand: rgb('#e8e6d4'), fogHatch: rgb('#cfcdb6'), sand: two('#e6dcc0', '#dfd4b5'), grass: two('#93b89c', '#8aaf93'), grassEdge: rgb('#6a9479'), woods: two('#6fa189', '#679880'), rocky: two('#aab0c4', '#a0a6ba') }),
  // Somewhere that isn't quite real: lilac meadows, rose-coloured rock, water like mint cordial.
  curios: world({
    fogLand: rgb('#f1e4dc'),
    fogHatch: rgb('#dcc6c2'),
    sand: two('#f6e4bc', '#efdbae'),
    grass: two('#c7b5e8', '#bdaadf'),
    grassEdge: rgb('#9a88c6'),
    woods: two('#8ecaa6', '#85c19c'),
    rocky: two('#e6c3b8', '#ddb9ad'),
    water: { river: fresh('#e0fbf2', '#93ead8', '#70d4c4'), lake: fresh('#b9f2e4', '#62cdc4', '#49b6b2'), pond: fresh('#d6f6c8', '#9be0a0', '#7fcc8c') },
  }),
  // Frost: snow for grass, firs under snow, and every river and lake frozen over.
  frost: world({
    fogLand: rgb('#eef0ea'),
    fogHatch: rgb('#cfd8da'),
    sand: two('#dde9f0', '#d3e1ea'),
    grass: two('#f5f9fb', '#eaf2f6'),
    grassEdge: rgb('#c6d9e6'),
    woods: two('#e0ebf1', '#d6e3eb'),
    rocky: two('#b7c3d0', '#acb9c8'),
    wetSand: rgb('#b9d2e2'),
    marsh: two('#cfe6ee', '#c2dde8'),
    crops: two('#f2f7fa', '#c8dcea'),
    high: two('#a7b8cc', '#9caec4'),
    flowers: ['#bfe0f2', '#ffffff', '#9fd0ea'].map(rgb),
    water: {
      surf: rgb('#f6fcfd'),
      shallow: rgb('#c2e8f0'),
      mid: rgb('#86c6dc'),
      deep: rgb('#4f95bf'),
      seaGrid: rgb('#62a7cc'),
      paper: [rgb('#c6dee6'), rgb('#bdd8e2'), rgb('#b4d2de')],
      river: fresh('#ffffff', '#e0f2f9', '#cde7f3'),
      lake: fresh('#ffffff', '#d9eef8', '#c3e2f1'),
      pond: fresh('#ffffff', '#e4f4fa', '#d2ebf5'),
      bank: 0.84,
      vein: { colour: rgb('#a3cbe0'), period: 9, width: 0.035 },
      inkFresh: rgb('#dcecf4'),
      inkLine: rgb('#7fa9c4'),
    },
  }),
  // Volcano: ash and black sand, and lava where the water would be.
  volcano: world({
    fogLand: rgb('#e6dccc'),
    fogHatch: rgb('#c6b8a4'),
    sand: two('#4f484d', '#474045'),
    grass: two('#716965', '#69615d'),
    grassEdge: rgb('#58504f'),
    woods: two('#625a57', '#5a524f'),
    rocky: two('#4c4852', '#44404a'),
    wetSand: rgb('#39333a'),
    marsh: two('#b9a94c', '#ab9c42'),
    crops: two('#5c5558', '#403b41'),
    high: two('#403c46', '#38343e'),
    flowers: ['#ff7a2a', '#ffbd3d', '#cc4336'].map(rgb),
    fleck: rgb('#ff8a3a'),
    water: {
      surf: rgb('#e6f0e8'),
      shallow: rgb('#8fc8be'),
      mid: rgb('#5aa0ae'),
      deep: rgb('#3a7896'),
      seaGrid: rgb('#4988a4'),
      paper: [rgb('#c2d6d0'), rgb('#b9d0ca'), rgb('#b0cac4')],
      river: fresh('#8c2a2c', '#ff6a2a', '#ffae3a'),
      lake: fresh('#8c2a2c', '#ff6a2a', '#ffb840'),
      pond: fresh('#8c2a2c', '#ff7430', '#ffb840'),
      bank: 0.5,
      vein: { colour: rgb('#ffe680'), period: 7, width: 0.06 },
      inkFresh: rgb('#eab79a'),
      inkLine: rgb('#a8553a'),
    },
  }),
  // Jungle: deep green, and rivers the colour of the mud they carry.
  jungle: world({
    fogLand: rgb('#eef0c8'),
    fogHatch: rgb('#d2d69a'),
    sand: two('#f0d890', '#e8ce84'),
    grass: two('#4fae5a', '#47a553'),
    grassEdge: rgb('#35894a'),
    woods: two('#3f9a50', '#389148'),
    rocky: two('#8fa58a', '#859c80'),
    marsh: two('#4f8f6a', '#478662'),
    crops: two('#8fd07a', '#5fb0a8'),
    high: two('#6f9a7a', '#668f72'),
    flowers: ['#d84a94', '#ffbd3d', '#fff9ec', '#ff5d2c'].map(rgb),
    fleck: rgb('#cfe6c8'),
    water: {
      shallow: rgb('#a8eedb'),
      mid: rgb('#5fd3cf'),
      deep: rgb('#2fa5cb'),
      seaGrid: rgb('#3fb3d3'),
      river: fresh('#cfe0a8', '#9cbf7c', '#84a96c'),
      lake: fresh('#b9d6a0', '#7aa87a', '#659468'),
      pond: fresh('#b0cf90', '#6f9e5c', '#5c8a4e'),
      bank: 0.58,
      inkFresh: rgb('#bcd8b4'),
      inkLine: rgb('#5f8f6a'),
    },
  }),
  // Desert: dunes, red rock, and water the colour of a swimming pool where there is any.
  desert: world({
    fogLand: rgb('#f6e8c4'),
    fogHatch: rgb('#e0c890'),
    sand: two('#f6e2ae', '#f0d9a0'),
    grass: two('#f0cf82', '#e8c576'),
    grassEdge: rgb('#d9b060'),
    woods: two('#e2c070', '#d9b666'),
    rocky: two('#d99a5c', '#cf9052'),
    wetSand: rgb('#d9b468'),
    marsh: two('#7fc06a', '#74b560'),
    crops: two('#f8ecc8', '#e0c890'),
    high: two('#c47a48', '#b96f40'),
    flowers: ['#f094b8', '#ffbd3d', '#fff9ec'].map(rgb),
    fleck: rgb('#e0a070'),
    water: { river: fresh('#d6fbf4', '#53dccc', '#31c0b6'), lake: fresh('#c6f6ee', '#3fd0c2', '#27b2aa'), pond: fresh('#d6fbf4', '#53dccc', '#31c0b6'), bank: 0.7 },
  }),
  // Haunted: dark grass, grey sand, and still black water with a green edge to it.
  haunted: world({
    fogLand: rgb('#e6e2d6'),
    fogHatch: rgb('#c6c2b6'),
    sand: two('#b9b3a8', '#b0aa9f'),
    grass: two('#5d7a72', '#56736b'),
    grassEdge: rgb('#46605a'),
    woods: two('#4f6a66', '#48625e'),
    rocky: two('#7d7a88', '#74717f'),
    wetSand: rgb('#989389'),
    marsh: two('#4a6a58', '#436250'),
    crops: two('#6a6f64', '#4f5550'),
    high: two('#5a5766', '#524f5e'),
    flowers: ['#b9a0f0', '#9be08a', '#fff9ec'].map(rgb),
    fleck: rgb('#8a8798'),
    water: {
      surf: rgb('#d6e6e0'),
      shallow: rgb('#8fb8b4'),
      mid: rgb('#5f8f96'),
      deep: rgb('#3f6878'),
      seaGrid: rgb('#4c7888'),
      paper: [rgb('#bdd0cc'), rgb('#b4cac6'), rgb('#abc4c0')],
      river: fresh('#9be08a', '#45405c', '#332f4a'),
      lake: fresh('#9be08a', '#403b58', '#2f2b46'),
      pond: fresh('#9be08a', '#45405c', '#332f4a'),
      bank: 0.55,
      inkFresh: rgb('#b4b8cc'),
      inkLine: rgb('#5c6080'),
    },
  }),
};

/** The colour of a kind of ground in a world ('.' for its sand), as a CSS colour, lightened or darkened by `by`: for the small things scattered on it. */
export const groundTone = (theme: Theme, tile: string, by: number): string => {
  const T = GROUNDS[theme];
  const c = shade(tile === '.' ? T.sand[0] : pairOf(T, tile)[0], by);
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};

/** The colours of a world's water, for whatever is drawn moving on it. */
export const waterOf = (theme: Theme): Water => GROUNDS[theme].water;

/** The two tones of a kind of ground. A meadow is grass: its flowers are dotted on after. */
const pairOf = (T: Palette, t: string): Pair => (t === 't' ? T.woods : t === 'r' ? T.rocky : t === 'h' ? T.high : t === 'm' ? T.marsh : t === 'c' ? T.crops : T.grass);

/** The colour of one pixel of the sheet. */
export const colourAt = (g: Ground, x: number, y: number, seed: number): Rgb => {
  const T = GROUNDS[g.theme];
  const Wa = T.water;
  const i = y * g.w + x;
  const s = g.shore[i]!;
  const P = g.P;
  const wet = g.wet[i]!;
  const onGrid = (x % P === 0 || y % P === 0) && (x + y) % 2 === 0;

  if (!g.charted[i] || (g.land[i] && g.kind[i] === '#')) {
    // ---- the chart, in ink ----
    if (g.land[i]) {
      if (s <= 1) return C.ink;
      if (s > 2.4 && s < 5 && hash(seed, x, y) % 6 === 0) return C.fogDot;
      // Hatching, in patches: drawn close in some places, thinning to a few dots in others.
      const patch = noiseAt(seed + 17, x, y, 38);
      // The old chart washes the land in by its ground: faded, with a soft uneven edge between one kind and the next.
      let wash = T.fogLand;
      if (g.ground && s > 3) {
        const jx = Math.floor((x + (noiseAt(seed + 11, x, y, P * 0.5) - 0.5) * P * 0.6) / P);
        const jy = Math.floor((y + (noiseAt(seed + 13, x, y, P * 0.5) - 0.5) * P * 0.6) / P);
        const t = inGrid(jx, jy) ? g.ground[cellAt(jx, jy)] : undefined;
        wash = t === 'g' || t === 'f' ? T.wash.grass : t === 't' ? T.wash.woods : t === 'r' ? T.wash.rocky : t === 'm' ? T.wash.marsh : t === 'c' ? T.wash.crops : t === 'h' ? T.wash.high : T.fogLand;
      }
      if (s >= 5 && patch > 0.42 && (((x - y) % 5) + 5) % 5 === 0) return shade(wash, 0.92);
      if (s >= 5 && patch <= 0.42 && patch > 0.3 && (((x - y) % 5) + 5) % 5 === 0 && (x + y) % 4 < 2) return shade(wash, 0.92);
      if (s >= 5 && patch <= 0.3 && hash(seed, x, y) % 41 === 0) return C.fogDot;
      return onGrid ? shade(wash, 0.94) : wash;
    }
    if (wet === RIVER) {
      // A river on the chart: a washed channel with a pen line down each side of it.
      const d = s + (noiseAt(seed + 3, x, y, 10) - 0.5) * 0.8;
      return d >= 2.2 && d < 3.2 && P >= 12 ? Wa.inkLine : Wa.inkFresh;
    }
    if (wet === LAKE || wet === POND) {
      // Still water is ruled across, the way charts draw a lake: broken lines, closer near the middle.
      const row = Math.floor(y / 3);
      const ruled = P >= 6 && y % 3 === 1 && s > 2.2 && (x + (hash(seed, row, 91) % 9)) % 9 < 6;
      return ruled ? Wa.inkLine : Wa.inkFresh;
    }
    const d = s + (noiseAt(seed + 3, x, y, 10) - 0.5) * 1.2;
    if (d >= 2.6 && d < 3.6) return C.line1;
    if (d >= 6 && d < 7 && (x + y) % 6 < 4) return C.line2;
    if (d >= 10 && d < 11 && (x + y) % 3 === 0) return C.line3;
    if (onGrid) return C.seaDots;
    // The paper itself, washed: three close tones in soft patches, darker toward the sheet's edge.
    const edge = Math.min(x, y, g.w - 1 - x, g.h - 1 - y);
    if (edge < 9 && noiseAt(seed + 5, x, y, 6) * 0.7 + bayer(x, y) * 0.5 < (9 - edge) / 11) return C.burn[edge < 3 ? 1 : 0]!;
    const tone = noiseAt(seed + 1, x, y, 26) * 3 + (bayer(x, y) - 0.5) * 0.9;
    return Wa.paper[Math.max(0, Math.min(2, Math.floor(tone)))]!;
  }

  // ---- charted, in colour ----
  let colour: Rgb;
  if (g.land[i]) {
    const parity = (Math.floor(x / P) + Math.floor(y / P)) & 1;
    const rim = s + (noiseAt(seed + 9, x, y, 7) - 0.5) * 1.6;
    const t = g.kind[i]!;
    // Fresh water has a bank, the ground running dark right up to it, where the sea has a strip of beach.
    const banked = wet === 1;
    if (s <= 1) colour = banked ? shade(pairOf(T, t === '.' ? 'g' : t)[parity]!, Wa.bank) : T.wetSand;
    else if (banked && rim <= 2.6) colour = shade(pairOf(T, t === '.' ? 'g' : t)[parity]!, (1 + Wa.bank) / 2);
    else if (t === '.' || (!banked && rim <= 3.4)) colour = T.sand[parity]!;
    else if (!banked && rim <= 4.5 && t !== 'r' && t !== 'h') colour = T.grassEdge;
    // A field is ploughed in furrows running east to west.
    else if (t === 'c') colour = T.crops[P < 4 ? 0 : Math.floor((y % P) / Math.max(1, P / 4)) % 2]!;
    else {
      colour = pairOf(T, t)[parity]!;
      const fleck = hash(seed + 41, x, y);
      // Flowers in a meadow, snow on high ground, dark pools in a marsh: a dot here and there.
      if (t === 'f' && fleck % (P >= 12 ? 31 : 11) === 0) colour = T.flowers[(fleck >>> 8) % T.flowers.length]!;
      else if (t === 'h' && fleck % (P >= 12 ? 19 : 9) === 0) colour = T.fleck;
      else if (t === 'm' && fleck % (P >= 12 ? 23 : 13) === 0) colour = shade(colour, 0.78);
      // And everywhere a little grain, so that no ground is one flat colour.
      else if (P >= 12 && fleck % 13 === 1) colour = shade(colour, 0.955);
      else if (P >= 12 && fleck % 37 === 2) colour = shade(colour, 1.04);
    }
  } else if (wet === SEA) {
    const d = s + (noiseAt(seed + 3, x, y, 9) - 0.5) * 1.6 + (bayer(x, y) - 0.5) * 1.4;
    colour = d <= 1.6 ? Wa.surf : d <= 4.6 ? Wa.shallow : d <= 8.4 ? Wa.mid : onGrid ? Wa.seaGrid : Wa.deep;
  } else {
    // Fresh water: no surf. A pale rim against the bank, its body, and its depths toward the middle.
    const F = wet === RIVER ? Wa.river : wet === LAKE ? Wa.lake : Wa.pond;
    const d = s + (noiseAt(seed + 3, x, y, 8) - 0.5) * 1.2 + (bayer(x, y) - 0.5) * 1.1;
    colour = d <= 1.4 ? F.rim : d > (wet === RIVER ? P * 0.34 : P * 0.42) ? F.deep : F.body;
    if (Wa.vein && P >= 6 && s > 1.4 && Math.abs(noiseAt(seed + 71, x, y, Wa.vein.period) - 0.5) < Wa.vein.width) colour = Wa.vein.colour;
  }
  // Where the colour stops, it dries a little darker, like the edge of a wash.
  const open = (dx: number, dy: number) => {
    const nx = x + dx;
    const ny = y + dy;
    return nx >= 0 && ny >= 0 && nx < g.w && ny < g.h && !g.charted[ny * g.w + nx];
  };
  return open(1, 0) || open(-1, 0) || open(0, 1) || open(0, -1) ? shade(colour, 0.8) : colour;
};

/** The washed paper of the open sea beyond the island's own sheet, in the sheet's pixels (which may be negative). */
const seaAt = (seed: number, x: number, y: number, P: number, paper: readonly [Rgb, Rgb, Rgb]): Rgb => {
  const on = (n: number, by: number) => ((n % by) + by) % by;
  if ((on(x, P) === 0 || on(y, P) === 0) && on(x + y, 2) === 0) return C.seaDots;
  const tone = noiseAt(seed + 1, x, y, 26) * 3 + (bayer(x, y) - 0.5) * 0.9;
  return paper[Math.max(0, Math.min(2, Math.floor(tone)))]!;
};

/**
 * The island's sheet laid on a wider sea: an image `w` by `h`, with the sheet's corner
 * at (ox, oy) and the same washed paper carried on past its edges. The sheet's own
 * darkened rim is left out, so nothing shows where the sheet ends.
 */
export const paintSpread = (g: Ground, seed: number, w: number, h: number, ox: number, oy: number): ImageData => {
  const image = new ImageData(w, h);
  const paper = GROUNDS[g.theme].water.paper;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = x - ox;
      const gy = y - oy;
      let c = seaAt(seed, gx, gy, g.P, paper);
      if (gx >= 0 && gy >= 0 && gx < g.w && gy < g.h) {
        const at = colourAt(g, gx, gy, seed);
        if (at !== C.burn[0] && at !== C.burn[1]) c = at;
      }
      const o = (y * w + x) * 4;
      image.data[o] = c[0];
      image.data[o + 1] = c[1];
      image.data[o + 2] = c[2];
      image.data[o + 3] = 255;
    }
  }
  return image;
};

/**
 * Paints the whole grid into an image, one pixel per art pixel. The sheet in ink, with
 * nothing charted, is the same every time for one island, so it is painted once and
 * kept; after that only the charted pixels are painted over a copy of it.
 */
export const paintGround = (g: Ground, seed: number): ImageData => {
  const image = new ImageData(g.w, g.h);
  const kept = surveys.get(g.key);
  let ink = kept?.ink ?? null;
  if (!ink) {
    const bare: Ground = { ...g, charted: new Uint8Array(g.w * g.h) };
    ink = new Uint8ClampedArray(g.w * g.h * 4);
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.w; x++) {
        const c = colourAt(bare, x, y, seed);
        const o = (y * g.w + x) * 4;
        ink[o] = c[0];
        ink[o + 1] = c[1];
        ink[o + 2] = c[2];
        ink[o + 3] = 255;
      }
    }
    if (kept) kept.ink = ink;
  }
  image.data.set(ink);
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x;
      if (!g.charted[i]) continue;
      const c = colourAt(g, x, y, seed);
      const o = i * 4;
      image.data[o] = c[0];
      image.data[o + 1] = c[1];
      image.data[o + 2] = c[2];
    }
  }
  return image;
};

/**
 * A small island for the world map and the corner chart: the same coastline and colours
 * at a pixel or two a cell. Sea is left clear so the water behind shows through. Fresh
 * water is filled in where the island says where it is.
 */
export const paintIsland = (tiles: string, seed: number, P: number, theme: Theme = 'mixed', water: Waters | null = null): ImageData => {
  const T = GROUNDS[theme];
  const seen = Array.from({ length: W * H }, (_, c) => tiles[c] !== '#' && tiles[c] !== '~');
  // Sea beside uncovered land counts as charted, so the island sits in a ring of surf.
  const g = measure(tiles, seen, seed, P, water ? { ground: '', theme, ...water } : null);
  const image = new ImageData(g.w, g.h);
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x;
      const o = i * 4;
      let c: Rgb | null = null;
      if (g.land[i]) {
        const s = g.shore[i]!;
        const t = g.kind[i]!;
        if (s <= 1) c = C.ink;
        else if (t === '#' || !g.charted[i]) c = s >= 3 && (((x - y) % 3) + 3) % 3 === 0 ? T.fogHatch : T.fogLand;
        else if (t === '.' || s <= 2) c = T.sand[0]!;
        else c = pairOf(T, t)[0]!;
      } else if (g.wet[i]! > SEA) {
        c = g.wet[i] === RIVER ? T.water.river.body : g.wet[i] === LAKE ? T.water.lake.body : T.water.pond.body;
      } else if (g.shore[i]! <= 2.2) {
        c = C.line2;
        if (g.shore[i]! <= 1.5) continue;
      }
      if (!c) continue;
      image.data[o] = c[0];
      image.data[o + 1] = c[1];
      image.data[o + 2] = c[2];
      image.data[o + 3] = 255;
    }
  }
  return image;
};
