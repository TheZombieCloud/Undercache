import type { View } from '../shared/api';
import { H, W, cellAt, inGrid, spanOf, xOf, yOf } from '../shared/site';
import type { LandmarkKind, Theme } from '../shared/site';
import { LAKE_CELLS, RIVER, SEA, hash, noiseAt, waterCells, waterOf } from './chart';
import type { Ground, Rgb } from './chart';
import { FX } from './fx';
import { INKED, drawSprite, flipped, widthOf } from './sprites';
import type { Sprite } from './sprites';

/*
 * What moves on an island, apart from the things that stand on it: the water (surf on
 * the sea, swell coming in over the old chart, the current of a river, ripples and fish
 * in a lake, bubbles in lava), small creatures on ground the player has uncovered, smoke,
 * birds crossing, the shadows of clouds, and each world's weather.
 *
 * It is worked out once for a view and then drawn every frame in two passes: the water,
 * under whatever stands on the island, and the air, over it. Everything is placed from
 * the island's seed and the time alone, so it needs no memory between frames. The same
 * code draws the game's map (16 pixels to a square) and the feed card (8).
 */

type Ctx = CanvasRenderingContext2D;

/** The part of the sheet being drawn, in sheet pixels. */
export type Pane = { x: number; y: number; w: number; h: number };

type Flow = { xs: Float32Array; ys: Float32Array; at: Float32Array; total: number };
type Pool = { cells: number[]; lake: boolean };
type Smoker = { x: number; y: number; salt: number };

export type Life = {
  P: number;
  theme: Theme;
  seed: number;
  /** Which cells this player has uncovered. */
  seen: readonly boolean[];
  /** The kind of water in every cell: 0 for land. */
  water: Uint8Array;
  /** Charted sea by the shore: x, y, distance from the shore, phase. */
  surf: Float32Array;
  /** Glints on charted deep water: x, y, phase. */
  glints: Float32Array;
  /** Uncharted sea near the coast, where the swell shows on the old chart: x, y, distance from the shore. */
  swell: Float32Array;
  flows: Flow[];
  /** Lakes and ponds, by the cells of each this player has uncovered. */
  pools: Pool[];
  /** Uncovered open sea, for what floats on it. */
  open: number[];
  /** Sea well clear of land, charted or not, where a whale may blow. */
  deep: number[];
  /** Uncovered land, meadows first, and uncovered sand by the sea. */
  ground: number[];
  beach: number[];
  /** Land of any kind, for what haunts an island whether it is charted or not. */
  land: number[];
  smokers: Smoker[];
  /** The box the land lies in, in sheet pixels. */
  box: Pane;
};

const css = (c: Rgb): string => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

/** The top of a thing's drawing: where its smoke rises from. `half` for the feed card, where big things are drawn at half size. */
const SMOKY: Partial<Record<LandmarkKind, readonly [number, number]>> = { hut: [3, 1], camp: [0, -1], volcano: [0, 1], geyser: [0, 0], cauldron: [0, 1], forge: [-5, 1] };

/**
 * Works out what can move on this view of an island. `tops` gives, for each thing the
 * player can see, where the top middle of its drawing is on the sheet.
 */
export const makeLife = (view: View, g: Ground, seen: readonly boolean[], seed: number, tops: (kind: LandmarkKind, cell: number) => { x: number; y: number }): Life => {
  const P = g.P;
  const k = P / 16;
  const tiles = view.site.tiles;
  const water = waterCells(tiles, view.site);
  const surf: number[] = [];
  const glints: number[] = [];
  const swell: number[] = [];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x;
      if (g.land[i] || g.wet[i] !== SEA) continue;
      const d = g.shore[i]! / k;
      if (g.charted[i]) {
        if (d <= 3.7) surf.push(x, y, d, noiseAt(seed + 21, x, y, 24 * k) * 6.283);
        else if (d > 9.5 && x < g.w - 5 && hash(seed, x, y + 500) % (P >= 12 ? 130 : 60) === 0) glints.push(x, y, (hash(seed, x, y + 600) % 628) / 100);
      } else if (d >= 4.5 && d <= 15 && ((x + y) & 1) === 0 && hash(seed + 5, x, y) % 5 < 3) swell.push(x, y, d);
    }
  }
  // Each river as a line through the middle of its cells, from the spring to the mouth.
  const flows = view.site.rivers.map((path): Flow => {
    const xs = Float32Array.from(path, (c) => xOf(c) * P + P / 2);
    const ys = Float32Array.from(path, (c) => yOf(c) * P + P / 2);
    const at = new Float32Array(path.length);
    for (let i = 1; i < path.length; i++) at[i] = at[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!);
    return { xs, ys, at, total: at[path.length - 1] ?? 0 };
  });
  const pools = view.site.pools.map((cells): Pool => ({ cells: cells.filter((c) => seen[c]), lake: cells.length >= LAKE_CELLS })).filter((p) => p.cells.length > 0);
  const far = (c: number, by: number): boolean => {
    for (let dy = -by; dy <= by; dy++) for (let dx = -by; dx <= by; dx++) if (inGrid(xOf(c) + dx, yOf(c) + dy) && water[cellAt(xOf(c) + dx, yOf(c) + dy)] !== SEA) return false;
    return true;
  };
  let [x0, y0, x1, y1] = [W, H, -1, -1];
  const land: number[] = [];
  const meadow: number[] = [];
  const plain: number[] = [];
  const beach: number[] = [];
  const open: number[] = [];
  const deep: number[] = [];
  for (let c = 0; c < water.length; c++) {
    const [x, y] = [xOf(c), yOf(c)];
    if (water[c] === SEA) {
      if (far(c, 1) && seen[c]) open.push(c);
      // Out at sea, but not so far that the feed card doesn't show it.
      if (far(c, 2) && !far(c, 5)) deep.push(c);
      continue;
    }
    if (water[c]) continue;
    land.push(c);
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    if (!seen[c]) continue;
    const t = tiles[c];
    if (t === 'f') meadow.push(c);
    else if (t === 'g' || t === 'c') plain.push(c);
    if (t === '.' && [c - 1, c + 1, c - W, c + W].some((n) => water[n] === SEA)) beach.push(c);
  }
  const smokers: Smoker[] = [];
  for (const l of view.site.landmarks) {
    const off = SMOKY[l.kind];
    if (!off) continue;
    const top = tops(l.kind, l.cell);
    smokers.push({ x: top.x + off[0], y: top.y + off[1], salt: l.cell });
  }
  return {
    P,
    theme: view.site.theme,
    seed,
    seen,
    water,
    surf: Float32Array.from(surf),
    glints: Float32Array.from(glints),
    swell: Float32Array.from(swell),
    flows,
    pools,
    open,
    deep,
    ground: [...meadow, ...plain],
    beach,
    land,
    smokers,
    box: x1 < 0 ? { x: 0, y: 0, w: W * P, h: H * P } : { x: x0 * P, y: y0 * P, w: (x1 - x0 + 1) * P, h: (y1 - y0 + 1) * P },
  };
};

/** A number from 0 to 1 that is always the same for the same island, index and purpose. */
const dice = (life: Life, i: number, salt: number): number => (hash(life.seed + salt * 7919, i, salt) % 10007) / 10007;
const inPane = (p: Pane, x: number, y: number, pad: number): boolean => x > p.x - pad && x < p.x + p.w + pad && y > p.y - pad && y < p.y + p.h + pad;
const seenAt = (life: Life, x: number, y: number): boolean => {
  const [cx, cy] = [Math.floor(x / life.P), Math.floor(y / life.P)];
  return inGrid(cx, cy) && Boolean(life.seen[cellAt(cx, cy)]);
};
const frameOf = (frames: readonly Sprite[], n: number): Sprite => frames[((n % frames.length) + frames.length) % frames.length]!;
const put = (ctx: Ctx, sprite: Sprite, x: number, y: number, swap?: Record<string, string>) => drawSprite(ctx, sprite, Math.round(x - widthOf(sprite) / 2), Math.round(y - sprite.length / 2), swap);

/** The worlds whose fresh water is not water: ice doesn't flow, and lava has bubbles for fish. */
const FROZEN: readonly Theme[] = ['frost'];
const MOLTEN: readonly Theme[] = ['volcano'];

/**
 * The water, drawn over the ground and under everything that stands on it: surf and
 * glints on charted sea, swell on the old chart, the current of every river, and
 * whatever lives in still water the player has uncovered.
 */
export const drawWater = (ctx: Ctx, life: Life, t: number, pane: Pane): void => {
  const { P, theme } = life;
  const k = P / 16;
  const Wa = waterOf(theme);

  // The surf runs up the shore and slides back, a little out of step along the coast.
  const { surf, glints, swell } = life;
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass === 0 ? '#fcfff4' : css(Wa.surf);
    for (let i = 0; i < surf.length; i += 4) {
      if (!inPane(pane, surf[i]!, surf[i + 1]!, 1)) continue;
      const reach = 1.3 + 1.2 * (0.5 + 0.5 * Math.sin(t * 1.5 + surf[i + 3]!));
      const d = surf[i + 2]!;
      if (pass === 0 ? d <= reach : d > reach && d <= reach + 1) ctx.fillRect(surf[i]!, surf[i + 1]!, 1, 1);
    }
  }
  ctx.fillStyle = css(Wa.shallow);
  for (let i = 0; i < glints.length; i += 3) {
    if (!inPane(pane, glints[i]!, glints[i + 1]!, 6)) continue;
    const wave = Math.sin(t * 0.9 + glints[i + 2]!);
    if (wave < -0.3) continue;
    ctx.fillRect(glints[i]! + (wave > 0.4 ? 1 : 0), glints[i + 1]!, 3, 1);
    if (P >= 12) ctx.fillRect(glints[i]! + 3 + (wave > 0.4 ? 1 : 0), glints[i + 1]! - 1, 2, 1);
  }
  // On the old chart the swell comes in toward the shore: a broken line of ink, one after another.
  ctx.fillStyle = '#86b0b4';
  const gap = 9;
  const come = t * 2.4;
  for (let i = 0; i < swell.length; i += 3) {
    const d = swell[i + 2]! + come;
    if (d - Math.floor(d / gap) * gap >= 1) continue;
    if (inPane(pane, swell[i]!, swell[i + 1]!, 1)) ctx.fillRect(swell[i]!, swell[i + 1]!, 1, 1);
  }

  // A river runs: short strokes carried down it from the spring to the mouth. In colour where it is charted, in ink where it isn't.
  if (!FROZEN.includes(theme)) {
    const molten = MOLTEN.includes(theme);
    const light = molten ? '#ffe680' : css(Wa.river.rim);
    const ink = css(Wa.inkLine);
    const space = Math.max(4, Math.round(7 * k));
    const speed = (molten ? 3.5 : 10) * k;
    const long = Math.max(2, Math.round(3 * k));
    for (const [f, flow] of life.flows.entries()) {
      if (flow.total <= 0) continue;
      let seg = 0;
      const count = Math.floor(flow.total / space);
      for (let n = 0; n < count; n++) {
        const s = (n * space + t * speed) % flow.total;
        // Strokes come in order down the river, so the segment only ever moves on, or wraps to the start.
        if (flow.at[seg]! > s) seg = 0;
        while (seg < flow.at.length - 2 && flow.at[seg + 1]! <= s) seg++;
        const span = flow.at[seg + 1]! - flow.at[seg]!;
        const part = span > 0 ? (s - flow.at[seg]!) / span : 0;
        const dx = flow.xs[seg + 1]! - flow.xs[seg]!;
        const dy = flow.ys[seg + 1]! - flow.ys[seg]!;
        // Three lanes across the river: each stroke keeps to its own.
        const lane = ((hash(life.seed + f, n, 77) % 3) - 1) * Math.max(1, Math.round(3 * k));
        const x = Math.round(flow.xs[seg]! + dx * part + (dy !== 0 ? lane : 0));
        const y = Math.round(flow.ys[seg]! + dy * part + (dx !== 0 ? lane : 0));
        if (!inPane(pane, x, y, 4)) continue;
        const [cx, cy] = [Math.floor(x / P), Math.floor(y / P)];
        if (!inGrid(cx, cy) || life.water[cellAt(cx, cy)] !== RIVER) continue;
        ctx.fillStyle = life.seen[cellAt(cx, cy)] ? light : ink;
        if (dx !== 0) ctx.fillRect(x - (long >> 1), y, long, 1);
        else ctx.fillRect(x, y - (long >> 1), 1, long);
      }
    }
  }

  // Still water the player has uncovered: lily pads and ripples, a fish that jumps, a duck. Lava bubbles instead.
  for (const [p, pool] of life.pools.entries()) {
    if (FROZEN.includes(theme)) break;
    for (const [n, c] of pool.cells.entries()) {
      const x = xOf(c) * P + Math.round(P * (0.25 + 0.5 * dice(life, c, 1)));
      const y = yOf(c) * P + Math.round(P * (0.3 + 0.45 * dice(life, c, 2)));
      if (!inPane(pane, x, y, 8)) continue;
      if (MOLTEN.includes(theme)) {
        // A bubble swells and bursts, each square of lava in its own time.
        const beat = (t * 0.4 + dice(life, c, 3)) % 1;
        if (beat < 0.3) put(ctx, frameOf(FX.lavabubble, Math.floor(beat * 10)), x, y);
        continue;
      }
      if ((n + p) % 3 === 0 && P >= 12) put(ctx, frameOf(FX.lily, hash(life.seed, c, 4)), x, y);
      else {
        const beat = (t * 0.35 + dice(life, c, 5)) % 1;
        if (beat < 0.25) {
          ctx.fillStyle = css((pool.lake ? Wa.lake : Wa.pond).rim);
          ctx.fillRect(x - 2, y, beat < 0.12 ? 3 : 5, 1);
        }
      }
    }
    // One fish to a lake, jumping every few seconds from a different square.
    if (pool.lake && !MOLTEN.includes(theme) && P >= 12) {
      const every = 6 + (p % 3);
      const turn = Math.floor(t / every);
      const into = t - turn * every;
      const c = pool.cells[hash(life.seed + p, turn, 6) % pool.cells.length]!;
      const [x, y] = [xOf(c) * P + P / 2, yOf(c) * P + P / 2];
      if (into < 0.9) put(ctx, frameOf(FX.fish, Math.floor(into / 0.3)), x + into * 5 - 2, y - Math.sin((into / 0.9) * Math.PI) * 7);
      else if (into < 1.3) put(ctx, frameOf(FX.splash, into < 1.1 ? 0 : 1), x + 3, y + 1);
    }
    // And a duck on a pond.
    if (!pool.lake && !MOLTEN.includes(theme) && theme !== 'haunted') {
      const c = pool.cells[hash(life.seed, p, 8) % pool.cells.length]!;
      const sway = Math.sin(t * 0.25 + p);
      const duck = frameOf(FX.duck, Math.floor(t * 1.5));
      put(ctx, Math.cos(t * 0.25 + p) < 0 ? flipped(duck) : duck, xOf(c) * P + P / 2 + sway * P * 0.2, yOf(c) * P + P / 2);
    }
  }

  // Ice on a frozen sea: floes that rock a little where the player has uncovered open water.
  if (FROZEN.includes(theme)) {
    for (const [n, c] of life.open.entries()) {
      if (n % 2 === 1) continue;
      const x = xOf(c) * P + P / 2 + Math.sin(t * 0.3 + c) * 1.5;
      const y = yOf(c) * P + P / 2;
      if (inPane(pane, x, y, 10)) put(ctx, frameOf(FX.floe, c), x, y);
    }
  }

  // Far out, a whale blows: on the old chart in ink, in colour over charted sea.
  if (life.deep.length > 0 && !FROZEN.includes(theme) && !MOLTEN.includes(theme)) {
    const every = 17;
    const turn = Math.floor(t / every);
    const into = t - turn * every;
    if (into < 2.7) {
      const c = life.deep[hash(life.seed, turn, 9) % life.deep.length]!;
      const [x, y] = [xOf(c) * P + P / 2, yOf(c) * P + P / 2];
      if (inPane(pane, x, y, 12)) put(ctx, frameOf(FX.spout, Math.min(2, Math.floor(into / 0.9))), x, y, life.seen[c] ? undefined : INKED);
    }
  }
};

/** The worlds with butterflies over their meadows. */
const FLUTTERY: readonly Theme[] = ['mixed', 'shore', 'farm', 'ruins', 'curios', 'jungle'];

/** A butterfly's wings in other paints: its drawing is red. */
const WINGS: readonly (Record<string, string> | undefined)[] = [
  undefined,
  { r: '#c2862a', R: '#f2bd48', s: '#ffe9a3' },
  { r: '#2a3f86', R: '#4472d3', s: '#8ab4f4' },
  { r: '#c7b795', R: '#fff9ec', s: '#ffffff' },
];

/** What crosses the sky of each world. A volcano's sky is empty but for its embers. */
const FLIERS: Record<Theme, readonly Sprite[] | null> = {
  mixed: FX.gull,
  shore: FX.gull,
  farm: FX.gull,
  ruins: FX.gull,
  curios: FX.gull,
  frost: FX.gull,
  volcano: null,
  jungle: FX.parrotfly,
  desert: FX.gull,
  haunted: FX.bat,
};

/**
 * The air, drawn over everything that stands on the island: small creatures on ground
 * the player has uncovered, smoke, the shadows of clouds, birds, and the weather.
 * `still` (for players who ask for less motion) leaves out everything that travels.
 */
export const drawAir = (ctx: Ctx, life: Life, t: number, pane: Pane, still = false): void => {
  const { P, theme, box } = life;
  const k = P / 16;
  const cell = (c: number): [number, number] => [xOf(c) * P + P / 2, yOf(c) * P + P / 2];

  // Butterflies over uncovered ground (meadows first), each keeping near its own square.
  if (life.ground.length > 0 && FLUTTERY.includes(theme) && !still) {
    const count = Math.min(P >= 12 ? 4 : 3, life.ground.length);
    for (let n = 0; n < count; n++) {
      const [cx, cy] = cell(life.ground[Math.floor(dice(life, n, 11) * life.ground.length) % life.ground.length]!);
      const x = cx + Math.sin(t * 0.9 + n * 2.1) * P * 0.6 + Math.sin(t * 2.3 + n) * 2;
      const y = cy + Math.sin(t * 1.3 + n * 1.7) * P * 0.4 - 3;
      if (inPane(pane, x, y, 8)) put(ctx, frameOf(FX.butterfly, Math.floor(t * 7 + n)), x, y, WINGS[n % WINGS.length]);
    }
  }
  // Crabs on an uncovered beach.
  if (life.beach.length > 0 && (theme === 'shore' || theme === 'mixed' || theme === 'jungle')) {
    for (let n = 0; n < Math.min(2, life.beach.length); n++) {
      const [cx, cy] = cell(life.beach[Math.floor(dice(life, n, 12) * life.beach.length) % life.beach.length]!);
      const x = cx + (still ? 0 : Math.sin(t * 0.6 + n * 3) * P * 0.3);
      if (inPane(pane, x, cy, 8)) put(ctx, frameOf(FX.crab, still ? 0 : Math.floor(t * 5)), x, cy + 2);
    }
  }
  // A tumbleweed bowls across a desert island, seen only where it crosses uncovered ground.
  if (theme === 'desert' && life.ground.length > 0 && !still) {
    const every = 8;
    const turn = Math.floor(t / every);
    const into = (t - turn * every) / 5;
    if (into < 1) {
      const [, cy] = cell(life.ground[hash(life.seed, turn, 13) % life.ground.length]!);
      const x = box.x + into * box.w;
      const y = cy - Math.abs(Math.sin(into * 14)) * 3;
      if (seenAt(life, x, cy) && inPane(pane, x, y, 8)) put(ctx, frameOf(FX.tumble, Math.floor(t * 6)), x, y);
    }
  }
  // A haunted island has its wisps, on the old chart as much as off it.
  if (theme === 'haunted' && life.land.length > 0) {
    ctx.globalAlpha = 0.85;
    for (let n = 0; n < (P >= 12 ? 4 : 3); n++) {
      const [cx, cy] = cell(life.land[Math.floor(dice(life, n, 14) * life.land.length) % life.land.length]!);
      const x = cx + (still ? 0 : Math.sin(t * 0.45 + n * 2) * P * 0.7);
      const y = cy - 4 + (still ? 0 : Math.sin(t * 0.8 + n) * 3);
      if (inPane(pane, x, y, 10)) put(ctx, frameOf(FX.wisp, still ? 0 : Math.floor(t * 2 + n)), x, y);
    }
    ctx.globalAlpha = 1;
  }

  // Smoke from whatever burns or boils: three puffs to a chimney, rising and thinning.
  for (const s of life.smokers) {
    if (!inPane(pane, s.x, s.y, 16)) continue;
    for (let j = 0; j < 3; j++) {
      const rise = still ? j / 3 : (t * 0.4 + j / 3 + dice(life, s.salt, 15)) % 1;
      ctx.globalAlpha = 0.9 * (1 - rise);
      put(ctx, frameOf(FX.smoke, Math.min(2, Math.floor(rise * 3))), s.x + rise * 4 * k + Math.sin(rise * 6 + s.salt) * 1.5, s.y - 2 - rise * 11 * k);
    }
    ctx.globalAlpha = 1;
  }
  if (still) return;

  // The shadows of two clouds, drifting east across the whole sheet.
  ctx.fillStyle = theme === 'frost' ? 'rgba(60, 80, 110, 0.07)' : 'rgba(30, 40, 50, 0.07)';
  for (let n = 0; n < 2; n++) {
    const run = box.w + 220 * k;
    const x = box.x - 110 * k + ((t * (2.2 + n) * k + dice(life, n, 16) * run) % run);
    const y = box.y + box.h * (0.2 + 0.6 * dice(life, n, 17));
    if (!inPane(pane, x, y, 70 * k)) continue;
    for (const [dx, dy, rx, ry] of [[0, 0, 30, 13], [22, 6, 22, 10], [-20, 5, 18, 9]] as const) {
      ctx.beginPath();
      ctx.ellipse(Math.round(x + dx * k), Math.round(y + dy * k), rx * k, ry * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds cross from one side of the island to the other, in ink over the old chart and in colour over charted ground.
  const fliers = FLIERS[theme];
  if (fliers) {
    for (let n = 0; n < (P >= 12 ? 3 : 2); n++) {
      const every = 21 + n * 8;
      const turn = Math.floor((t + n * 9.3) / every);
      const u = (t + n * 9.3 - turn * every) / every;
      const east = dice(life, turn * 5 + n, 18) < 0.5;
      const [from, to] = [dice(life, turn * 5 + n, 19), dice(life, turn * 5 + n, 20)];
      const x = box.x - 30 + (east ? u : 1 - u) * (box.w + 60);
      const y = box.y + (from + (to - from) * u) * box.h + Math.sin(u * 20 + n) * 3;
      if (!inPane(pane, x, y, 12)) continue;
      const bird = frameOf(fliers, Math.floor(t * 5 + n));
      ctx.fillStyle = 'rgba(30, 44, 38, 0.16)';
      ctx.fillRect(Math.round(x) - 2, Math.round(y) + 8, 5, 1);
      put(ctx, east ? bird : flipped(bird), x, y, seenAt(life, x, y) ? undefined : INKED);
    }
  }

  // The weather: snow on a frost island, embers and ash over a volcano, mist on a haunted one.
  const flakes = Math.min(80, Math.floor((pane.w * pane.h) / (P >= 12 ? 700 : 1500)));
  const wrap = (v: number, by: number): number => v - Math.floor(v / by) * by;
  if (theme === 'frost') {
    ctx.fillStyle = '#ffffff';
    for (let n = 0; n < flakes; n++) {
      const x = pane.x + wrap(dice(life, n, 21) * pane.w + Math.sin(t * 0.7 + n) * 5 - t * 3, pane.w);
      const y = pane.y + wrap(dice(life, n, 22) * pane.h + t * (7 + (n % 5) * 2), pane.h);
      ctx.fillRect(Math.round(x), Math.round(y), n % 7 === 0 ? 2 : 1, 1);
    }
  } else if (theme === 'volcano') {
    for (let n = 0; n < flakes * 0.6; n++) {
      const ember = n % 3 !== 0;
      const x = pane.x + wrap(dice(life, n, 23) * pane.w + Math.sin(t * 1.1 + n) * 4 + t * 2, pane.w);
      const y = pane.y + wrap(dice(life, n, 24) * pane.h + (ember ? -1 : 1) * t * (ember ? 9 + (n % 4) * 2 : 4), pane.h);
      ctx.fillStyle = ember ? (Math.sin(t * 6 + n) > 0 ? '#ffbd3d' : '#ff5d2c') : '#8a8380';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  } else if (theme === 'haunted') {
    ctx.fillStyle = 'rgba(226, 236, 230, 0.09)';
    for (let n = 0; n < 4; n++) {
      const run = pane.w + 160 * k;
      const x = pane.x - 80 * k + wrap(dice(life, n, 25) * run - t * (3 + n) * k, run);
      const y = pane.y + pane.h * (0.15 + 0.7 * dice(life, n, 26)) + Math.sin(t * 0.3 + n) * 4;
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), 60 * k, 9 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

/** Where the top middle of a thing's drawing is, given where its own square's middle and its base line are, the drawing's height, and its shape. */
export const topOf = (kind: LandmarkKind, cx: number, base: number, height: number, P: number): { x: number; y: number } => {
  const span = spanOf(kind);
  return { x: cx + ((span.w - 1) / 2 - span.left) * P, y: base - height + 1 };
};
