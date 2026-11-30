import type { View } from '../shared/api';
import type { LandmarkKind, Tint } from '../shared/site';
import { CELLS, H, RING, W, cellAt, columnName, footprint, hashText, inGrid, isBig, spanOf, xOf, yOf } from '../shared/site';
import { groundTone, hash, measure, paintGround, paintIsland, paintSpread } from './chart';
import { DECOR, FLOWERY } from './decor';
import { drawAir, drawWater, makeLife, topOf } from './life';
import type { Life } from './life';
import { THING_ALT, THING_SPRITES, fogged } from './curios';
import { FX } from './fx';
import {
  BIG_DIGITS,
  CHEST_MINE,
  DIGITS,
  FLAMES,
  FOG_BITS,
  GRASS_BITS,
  INKED,
  LETTERS,
  MILL_SAILS,
  MOUND,
  PAL,
  ROSE,
  SAND_BITS,
  SERPENT,
  SHIP,
  SPARKLE,
  TINTS,
  drawSprite,
  flipped,
  halved,
  widthOf,
} from './sprites';
import type { Sprite } from './sprites';
import { seenOf } from './words';

/*
 * Draws the sheet: the ground (chart.ts), then everything standing on it.
 *
 * The island is bigger than the screen, so the canvas is a window onto the sheet. A
 * camera says which part shows, and the player drags it about. Round the window is a
 * ruled border with the grid's letters along the top and its numbers down the left,
 * which slide with the map. A small chart of the whole island sits in one corner.
 *
 * What doesn't move is painted once per view onto its own canvas: the ground, the
 * small things scattered on the grass and sand, and the ink doodles out at sea. Each
 * frame copies the part in view and adds what moves: the water and the air (life.ts),
 * the things standing on the ground (the mill's sails turn, the fire flickers, the
 * lighthouse sweeps), then the cursor.
 *
 * One art pixel is one canvas pixel; CSS scales the canvas up with crisp pixels.
 */

export const TILE = 16;
/** The ruled border round the window. */
export const EDGE = 3;
/** The margins inside the border that carry the grid's letters (top) and numbers (left). */
const TOP = 8;
const SIDE = 10;
export const MAP_W = 11 * TILE + EDGE * 2;
export const MAP_H = 12 * TILE + EDGE * 2;
/** Where the map itself starts on the canvas, and how much of the sheet shows at once. */
const X0 = EDGE + SIDE;
const Y0 = EDGE + TOP;
const VIEW_W = MAP_W - EDGE - X0;
const VIEW_H = MAP_H - EDGE - Y0;
const SHEET_W = W * TILE;
const SHEET_H = H * TILE;

/** The small chart in the corner: the whole island at a pixel a cell, less the outer ring of open sea. */
const MINI_P = 1;
const MINI_CUT = RING - 1;
const MINI_W = (W - MINI_CUT * 2) * MINI_P;
const MINI_H = (H - MINI_CUT * 2) * MINI_P;
const MINI_X = MAP_W - EDGE - 3 - MINI_W;
const MINI_Y = MAP_H - EDGE - 3 - MINI_H;

type Ctx = CanvasRenderingContext2D;

const INK = '#5b3f2a';
const OUTLINE = '#3a2832';
const PAPER = '#ecd9aa';
const RED = '#c0392b';

/** The top-left corner of the part of the sheet in view, in sheet pixels. */
export type Camera = { x: number; y: number };

export type MapState = {
  view: View;
  cam: Camera;
  /** The selected cell, if any. */
  sel: number | null;
  /** True on the player's own island, where a tap picks a place to bury a cache and not one to dig. */
  hiding: boolean;
  /** The player-hidden cache the next dig looks for, if any: where it was already looked for is marked. */
  target: string | null;
  /**
   * On the player's own island: a thing they are holding over the map, to put down or
   * to move, and the square it would stand on. `ok` is false where it doesn't fit.
   */
  carry?: { kind: LandmarkKind; west?: boolean; tint?: Tint; cell: number; ok: boolean } | null;
  /** Counts up 20 times a second; drives everything that moves. */
  frame: number;
  /**
   * A cell that was just dug and the frame it happened on, for the puff of dirt, and the
   * view as it was before the dig, for the colour that spreads out from the hole. `found`
   * is true if the dig turned up a cache: the chest then comes up out of the hole and opens.
   */
  puff: { cell: number; at: number; from: View | null; found?: boolean } | null;
};

export const clampCamera = (x: number, y: number): Camera => ({
  x: Math.max(0, Math.min(SHEET_W - VIEW_W, Math.round(x))),
  y: Math.max(0, Math.min(SHEET_H - VIEW_H, Math.round(y))),
});

/** The camera that puts this cell in the middle of the window. */
export const cameraOn = (cell: number): Camera => clampCamera(xOf(cell) * TILE + TILE / 2 - VIEW_W / 2, yOf(cell) * TILE + TILE / 2 - VIEW_H / 2);

/** How far the camera moves for a drag of this many canvas pixels. */
export const dragged = (from: Camera, dx: number, dy: number): Camera => clampCamera(from.x - dx, from.y - dy);

/**
 * Where to look when an island is opened: at this post's cache if its place is known,
 * else where the player has been digging. On a first visit, wherever the window takes
 * in the most of what the old chart shows, so the first thing seen is an island with
 * plenty standing on it.
 */
export const homeCamera = (view: View): Camera => {
  const focus = view.caches.find((c) => c.id === view.focus)?.cell;
  if (focus !== undefined && focus !== null) return cameraOn(focus);
  if (view.dug.length === 0 && view.site.landmarks.length > 0) {
    // Try the view centred on each thing, and keep the one with the most things well inside it.
    const inView = (cam: Camera): number =>
      view.site.landmarks.filter((l) => {
        const x = xOf(l.cell) * TILE + TILE / 2 - cam.x;
        const y = yOf(l.cell) * TILE + TILE / 2 - cam.y;
        return x > TILE && y > TILE && x < VIEW_W - TILE && y < VIEW_H - TILE;
      }).length;
    let best = cameraOn(view.site.landmarks[0]!.cell);
    for (const l of view.site.landmarks) {
      const cam = cameraOn(l.cell);
      if (inView(cam) > inView(best)) best = cam;
    }
    return best;
  }
  const spots = view.dug.length > 0 ? view.dug.map((d) => d.cell) : Array.from({ length: CELLS }, (_, c) => c).filter((c) => view.site.tiles[c] !== '~');
  if (spots.length === 0) return clampCamera((SHEET_W - VIEW_W) / 2, (SHEET_H - VIEW_H) / 2);
  const mx = spots.reduce((s, c) => s + xOf(c), 0) / spots.length;
  const my = spots.reduce((s, c) => s + yOf(c), 0) / spots.length;
  return clampCamera((mx + 0.5) * TILE - VIEW_W / 2, (my + 0.5) * TILE - VIEW_H / 2);
};

/** One of the things on the island, as this player sees it. */
type Mark = View['site']['landmarks'][number];

/** Something standing on the ground, and the cell corner it stands at. Drawn back row first, so tall things overlap the row behind. */
type Thing = { x: number; y: number; draw: (ctx: Ctx, t: number) => void };

type Scene = {
  sheet: HTMLCanvasElement;
  mini: HTMLCanvasElement;
  /** The water, the weather and the small creatures: whatever moves that doesn't stand on a square. */
  life: Life;
  things: Thing[];
  /** Markers and chests: drawn over everything else, so a number is never hidden behind a tree. */
  marks: Thing[];
  seen: boolean[];
  landmarkAt: Map<number, Mark>;
};

const ox = (cell: number) => xOf(cell) * TILE;
const oy = (cell: number) => yOf(cell) * TILE;

// ---- small drawing helpers ----

const glyphs = (ctx: Ctx, text: string, x: number, y: number, colour: string, halo?: string) => {
  const rows = [...text].map((ch) => DIGITS[ch] ?? LETTERS[ch] ?? DIGITS['-']!);
  const plot = (dx: number, dy: number, fill: string) => {
    ctx.fillStyle = fill;
    let at = x;
    for (const g of rows) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < g[r]!.length; c++) if (g[r]![c] === '#') ctx.fillRect(at + c + dx, y + r + dy, 1, 1);
      at += g[0]!.length + 1;
    }
  };
  if (halo) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]] as const) plot(dx, dy, halo);
  plot(0, 0, colour);
};

const glyphWidth = (text: string): number => [...text].reduce((w, ch) => w + (DIGITS[ch] ?? LETTERS[ch] ?? DIGITS['-']!)[0]!.length + 1, -1);

/** A soft shadow on the ground, thrown down and to the right. */
const shadow = (ctx: Ctx, left: number, base: number, width: number) => {
  ctx.fillStyle = 'rgba(30, 44, 38, 0.24)';
  ctx.fillRect(left + 2, base - 1, width, 1);
  ctx.fillRect(left, base, width + 3, 1);
  ctx.fillRect(left + 2, base + 1, width - 1, 1);
};

/** A note pinned to a thing that has something written on it: a scrap of paper with two lines of writing. */
const note = (ctx: Ctx, x: number, y: number) => {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x - 1, y - 1, 7, 7);
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(x, y, 5, 5);
  ctx.fillStyle = INK;
  ctx.fillRect(x + 1, y + 1, 3, 1);
  ctx.fillRect(x + 1, y + 3, 2, 1);
};

/** Stands a sprite on the ground: centred on `cx`, its last row on `base`. */
const stand = (ctx: Ctx, sprite: Sprite, cx: number, base: number, swap?: Record<string, string>) => {
  drawSprite(ctx, sprite, cx - Math.floor(widthOf(sprite) / 2), base - sprite.length + 1, swap);
};

/** The board of a marker: hotter colours when one of the Keeper's caches is closer, grey when none is near. */
const boardFor = (near: number | null): { fill: string; text: string } => {
  if (near === null) return { fill: '#c9c2b2', text: OUTLINE };
  if (near <= 1) return { fill: '#e2513b', text: '#fff9ec' };
  if (near === 2) return { fill: '#f2903f', text: OUTLINE };
  if (near === 3) return { fill: '#f6c94c', text: OUTLINE };
  if (near <= 5) return { fill: '#fbf1d0', text: OUTLINE };
  return { fill: '#c6e4e6', text: OUTLINE };
};

/** What a dig leaves: a mound of earth with a numbered marker planted in it. */
const marker = (ctx: Ctx, cx: number, base: number, near: number | null) => {
  drawSprite(ctx, MOUND, cx - 5, base - 2);
  const board = boardFor(near);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(cx, base - 3, 1, 2);
  ctx.fillRect(cx - 5, base - 14, 11, 11);
  ctx.fillStyle = board.fill;
  ctx.fillRect(cx - 4, base - 13, 9, 9);
  // One digit is drawn large; the rare two-digit distance uses the small figures.
  const text = near === null ? '-' : String(Math.min(near, 99));
  if (text.length === 1) {
    const g = BIG_DIGITS[text]!;
    ctx.fillStyle = board.text;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r]![c] === '#') ctx.fillRect(cx - 2 + c, base - 12 + r, 1, 1);
  } else {
    glyphs(ctx, text, cx - Math.floor(glyphWidth(text) / 2), base - 11, board.text);
  }
};

/** Where something already stands, the dig leaves only a small numbered tag in the corner of the cell. */
const tag = (ctx: Ctx, right: number, bottom: number, near: number | null) => {
  const board = boardFor(near);
  const text = near === null ? '-' : String(Math.min(near, 99));
  const w = glyphWidth(text) + 4;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(right - w + 1, bottom - 8, w, 9);
  ctx.fillStyle = board.fill;
  ctx.fillRect(right - w + 2, bottom - 7, w - 2, 7);
  glyphs(ctx, text, right - w + 3, bottom - 6, board.text);
};

/** A small red cross on a slip of paper: "looked here for this cache, and it wasn't". */
const CROSS = ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'];
const cross = (ctx: Ctx, x: number, y: number) => {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, y, 7, 7);
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(x + 1, y + 1, 5, 5);
  ctx.fillStyle = RED;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (CROSS[r]![c] === '#') ctx.fillRect(x + 1 + c, y + 1 + r, 1, 1);
};

// ---- building a view's scene ----

const GRASS_PICK = [0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 6, 7];
const SAND_PICK = [0, 0, 0, 1, 1, 1, 2, 4, 5, 3];
/** On the shores of the newer worlds: ripples, a pebble and driftwood, and no shells. */
const BARE_SAND_PICK = [0, 0, 1, 1, 4, 5];

const build = (view: View): Scene => {
  const tiles = view.site.tiles;
  const seed = hashText(view.site.id);
  const seen = seenOf(view);
  const ground = measure(tiles, seen, seed, TILE, view.site);
  const theme = view.site.theme;
  const decor = DECOR[theme];
  const flowery = FLOWERY.includes(theme);

  const sheet = document.createElement('canvas');
  sheet.width = SHEET_W;
  sheet.height = SHEET_H;
  const ctx = sheet.getContext('2d')!;
  ctx.putImageData(paintGround(ground, seed), 0, 0);

  const at = (x: number, y: number) => y * ground.w + x;
  const chartedAt = (x: number, y: number) => x >= 0 && y >= 0 && x < SHEET_W && y < SHEET_H && ground.charted[at(x, y)] === 1;
  const isSea = (x: number, y: number) => !inGrid(x, y) || tiles[cellAt(x, y)] === '~';

  // A big thing stands on several squares, and a tap on any of them is a tap on it.
  const landmarkAt = new Map<number, Mark>(view.site.landmarks.flatMap((l) => footprint(l).map((c): [number, Mark] => [c, l])));
  const dugAt = new Map(view.dug.map((d) => [d.cell, d.near]));
  const foundAt = new Set(view.caches.filter((c) => c.found && c.cell !== null).map((c) => c.cell));
  const mineAt = new Set(view.caches.filter((c) => c.mine && c.cell !== null).map((c) => c.cell));

  // Small things scattered over uncovered ground, each drawn by hand and placed by the island's seed.
  for (let cell = 0; cell < CELLS; cell++) {
    const t = tiles[cell]!;
    // A field is bare furrows, and high ground is bare stone.
    if (!seen[cell] || t === '~' || t === '#' || t === 'c' || t === 'h') continue;
    const count = t === 't' || t === 'm' ? 1 : 2 + (hash(seed, cell, 300) % 2);
    for (let k = 0; k < count; k++) {
      const h = hash(seed, cell, 310 + k);
      const sandy = t === '.';
      // On open ground, some of what is scattered is the world's own (a shell here, an ember there) and the rest is tufts.
      // A meadow is mostly flowers: the daisies, the buttercups and the poppies of the grass, and little else.
      // (One in three, or one in five where the world's bits are bones and embers: they are texture, and a floor of them is too much.)
      const own = decor.bits.length > 0 && (h >>> 3) % (flowery ? 3 : 5) === 0 ? decor.bits[(h >>> 5) % decor.bits.length]! : null;
      const bit = sandy
        ? SAND_BITS[(flowery ? SAND_PICK : BARE_SAND_PICK)[h % (flowery ? SAND_PICK : BARE_SAND_PICK).length]!]!
        : t === 'r'
          ? GRASS_BITS[[7, 7, 0, 1][h % 4]!]!
          : t === 'f'
            ? flowery
              ? GRASS_BITS[[3, 4, 5, 3, 4, 5, 0][h % 7]!]!
              : ((h >>> 3) % 2 === 0 ? decor.bits[(h >>> 5) % Math.max(1, decor.bits.length)] : undefined) ?? GRASS_BITS[[0, 1, 2, 6][h % 4]!]!
            : (own ?? GRASS_BITS[(flowery ? GRASS_PICK : [0, 0, 1, 2, 6, 7])[h % (flowery ? GRASS_PICK.length : 6)]!]!);
      const bw = widthOf(bit);
      const x = ox(cell) + 1 + ((h >>> 8) % (TILE - bw - 1));
      const y = oy(cell) + 1 + ((h >>> 16) % (TILE - bit.length - 1));
      const mx = x + (bw >> 1);
      const my = y + (bit.length >> 1);
      if (!chartedAt(mx, my) || !ground.land[at(mx, my)]) continue;
      const shore = ground.shore[at(mx, my)]!;
      const kind = ground.kind[at(mx, my)];
      if (sandy ? kind !== '.' || shore < 3 : kind === '.' || shore < 7) continue;
      // Tufts and ripples take their two tones from the ground they sit on, whatever the world.
      const swap = sandy ? { l: groundTone(theme, '.', 0.88), p: '#f0b39c' } : { h: groundTone(theme, t, 1.16), l: groundTone(theme, t, 0.72) };
      drawSprite(ctx, bit, x, y, swap);
    }
  }

  // On land this player hasn't charted, the old chart's guesses: a hill here, a tuft
  // there. They are placed by the island's seed and say nothing about what is really there.
  for (let cell = 0; cell < CELLS; cell++) {
    if (tiles[cell] !== '#' || landmarkAt.has(cell)) continue;
    const h = hash(seed, cell, 900);
    if (h % 5 !== 0) continue;
    const bit = FOG_BITS[(h >>> 4) % FOG_BITS.length]!;
    const x = ox(cell) + 2 + ((h >>> 8) % (TILE - widthOf(bit) - 3));
    const y = oy(cell) + 3 + ((h >>> 16) % (TILE - bit.length - 5));
    const mx = x + (widthOf(bit) >> 1);
    const my = y + (bit.length >> 1);
    // Only well inside the coast, and only where the sheet is still in ink.
    if (!ground.land[at(mx, my)] || ground.charted[at(mx, my)] || ground.shore[at(mx, my)]! < 9) continue;
    drawSprite(ctx, bit, x, y, { k: '#b2956a', j: '#cdb27c' });
  }

  // Ink doodles in open, uncharted sea: a compass rose, a ship, and a sea serpent.
  const rose = cellAt(1, H - 2);
  if (!seen[rose]) {
    drawSprite(ctx, ROSE, ox(rose), oy(rose), INKED);
    glyphs(ctx, 'N', ox(rose) + 6, oy(rose) - 7, INK);
  }
  const open = (cell: number) => {
    const x = xOf(cell);
    const y = yOf(cell);
    // Not on the rose, and not in the corner the small chart covers.
    if ((x <= 2 && y >= H - 4) || (x >= W - 4 && y >= H - 4) || x >= W - 2) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!isSea(x + dx, y + dy)) return false;
    return true;
  };
  const quiet = Array.from({ length: CELLS }, (_, c) => c).filter(open);
  const far = (a: number, b: number) => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b)) > 6;
  const ships: number[] = [];
  for (let n = 0; n < 2 && quiet.length > 0; n++) {
    const pool = quiet.filter((c) => ships.every((s) => far(c, s)));
    if (pool.length > 0) ships.push(pool[hash(seed, 1 + n, 400) % pool.length]!);
  }
  const lairs = quiet.filter((c) => ships.every((s) => far(c, s)) && !seen[c] && !seen[c + 1]);
  const lair = lairs.length > 0 ? lairs[hash(seed, 7, 400) % lairs.length]! : -1;
  if (lair >= 0) {
    drawSprite(ctx, SERPENT, ox(lair) + 2, oy(lair) + 5, INKED);
    ctx.fillStyle = '#9a7c52';
    ctx.fillRect(ox(lair), oy(lair) + 12, 24, 1);
  }

  // ---- what moves ----
  const things: Thing[] = [];
  const marks: Thing[] = [];
  // The ships ride the swell: a pen drawing on the old chart, in colour where the sea is charted.
  for (const shipCell of ships) {
    const lit = Boolean(seen[shipCell]);
    things.push({
      x: ox(shipCell),
      y: oy(shipCell),
      draw: (c, t) => {
        const bob = Math.sin(t * 1.7 + shipCell) > 0 ? 1 : 0;
        drawSprite(c, SHIP, ox(shipCell), oy(shipCell) + 1 + bob, lit ? undefined : INKED);
        c.fillStyle = lit ? '#e9fbf2' : '#9a7c52';
        c.fillRect(ox(shipCell) - 1 + bob, oy(shipCell) + 15, lit ? 4 : 3, 1);
        c.fillRect(ox(shipCell) + 12 - bob, oy(shipCell) + 15, lit ? 5 : 4, 1);
      },
    });
  }
  for (let cell = 0; cell < CELLS; cell++) {
    const t = tiles[cell]!;
    const x0 = ox(cell);
    const y0 = oy(cell);
    const cx = x0 + 8;
    const base = y0 + 13;
    const h = hash(seed, cell, 700);
    const mark = landmarkAt.get(cell);
    const kind = mark?.kind;
    const lit = Boolean(seen[cell]);
    const dug = dugAt.has(cell);
    const taken = kind !== undefined || dug || foundAt.has(cell) || mineAt.has(cell);
    const add = (list: Thing[], draw: Thing['draw']) => list.push({ x: x0, y: y0, draw });

    if (lit && !taken) {
      // What grows and lies on the ground is the world's own: its trees, its rocks, its peaks, its reeds, its bushes.
      const of = (list: readonly Sprite[]): Sprite | undefined => list[(h >>> 7) % Math.max(1, list.length)];
      if (t === 't') {
        const tree = of(decor.trees);
        const x = cx + ((h >>> 4) % 3) - 1;
        if (tree)
          add(things, (c) => {
            shadow(c, x - 5, base + 1, 10);
            stand(c, tree, x, base + 1);
          });
      } else if (t === 'r') {
        const rock = of(decor.rocks);
        if (rock)
          add(things, (c) => {
            shadow(c, cx - 6, base, 12);
            stand(c, rock, cx, base);
          });
      } else if (t === 'h') {
        const peak = of(decor.peaks);
        if (peak)
          add(things, (c) => {
            shadow(c, cx - 6, base + 1, 13);
            stand(c, peak, cx, base + 1);
          });
      } else if (t === 'm' && h % 3 !== 0) {
        const reeds = of(decor.reeds);
        const x = cx + ((h >>> 4) % 5) - 2;
        if (reeds) add(things, (c) => stand(c, reeds, x, base));
      } else if ((t === 'g' || t === 'f') && h % 9 === 0) {
        const bush = of(decor.bush);
        const x = cx + ((h >>> 4) % 5) - 2;
        if (bush)
          add(things, (c) => {
            shadow(c, x - 4, base - 1, 7);
            stand(c, bush, x, base - 1);
          });
      }
    }

    // A thing is drawn from its own square, however many it stands on.
    if (mark && kind && mark.cell === cell) {
      const span = spanOf(kind);
      // The middle of its shape, which for most is the middle of its square.
      const cx = x0 + 8 + ((span.w - 1) / 2 - span.left) * TILE;
      const lit = footprint(mark).some((c) => seen[c]);
      const still = THING_SPRITES[kind];
      const moved = THING_ALT[kind];
      const sprite = mark.west ? flipped(still) : still;
      const other = moved ? (mark.west ? flipped(moved) : moved) : null;
      // Under the fog it is the chart's drawing of the thing: an ink outline with a faded
      // wash. Its true colours, and its paint, show once the ground it stands on is
      // uncovered. Either way, what moves keeps moving.
      const swap = lit ? (mark.tint ? TINTS[mark.tint] : undefined) : fogged(kind);
      const top = base - sprite.length + 1;
      // Each keeps its own time, so two things that move are never in step.
      const beat = (h % 9) / 9;
      things.push({ x: x0, y: y0, draw: (c, time) => {
        if (lit && kind !== 'bridge' && kind !== 'footprints') shadow(c, cx - Math.floor(widthOf(sprite) / 2) + 1, base, widthOf(sprite) - 2);
        stand(c, other && Math.floor(time * 2.4 + beat) % 2 === 1 ? other : sprite, cx, base, swap);
        // Something is written on it: a small note pinned at its top corner says so. Tapping the thing reads it.
        if (mark.says) note(c, cx + Math.ceil(widthOf(sprite) / 2) - 2, top - 2);
        if (kind === 'windmill') {
          const sails = MILL_SAILS[Math.floor(time * 0.8) % 2]!;
          drawSprite(c, sails, cx - Math.floor(widthOf(sails) / 2), top + 3 - Math.floor(sails.length / 2), swap);
        } else if (kind === 'camp') {
          drawSprite(c, FLAMES[Math.floor(time * 7) % FLAMES.length]!, cx - 4, top, swap);
        } else if (kind === 'lighthouse' && lit) {
          // The lamp sweeps: a beam to one side, dark, then the other.
          const phase = Math.floor(time * 1.2) % 4;
          c.fillStyle = '#ffe9a3';
          if (phase === 0) c.fillRect(cx - 9, top + 5, 5, 1);
          if (phase === 2) c.fillRect(cx + 4, top + 5, 5, 1);
        }
      } });
    }

    if (foundAt.has(cell)) {
      add(marks, (c, time) => {
        shadow(c, cx - 6, base, 12);
        stand(c, OPEN_CHEST, cx, base);
        const where = Math.floor(time * 2.5) % 3;
        if (where < 2) drawSprite(c, SPARKLE, cx - 7 + where * 9, base - 15 + where * 2, { Z: '#ffe9a3', w: '#fffdf0' });
      });
    } else if (mineAt.has(cell)) {
      add(marks, (c) => {
        shadow(c, cx - 6, base, 12);
        stand(c, CHEST_MINE, cx, base);
      });
    } else if (dug && view.site.owner !== null) {
      // On a player's island no hole has a number: there is none of the Keeper's caches to be near. Only the turned earth is left.
      if (!kind) add(marks, (c) => drawSprite(c, MOUND, cx - 5, base - 1));
    } else if (dug) {
      const near = dugAt.get(cell) ?? null;
      // Beside a landmark the marker stands off to one side so both can be seen.
      add(marks, (c) => (kind ? tag(c, x0 + 15, y0 + 15, near) : marker(c, cx, base + 1, near)));
    }
  }

  // ---- the small chart of the whole island ----
  const mini = document.createElement('canvas');
  mini.width = MINI_W;
  mini.height = MINI_H;
  const m = mini.getContext('2d')!;
  m.fillStyle = '#d0d4b2';
  m.fillRect(0, 0, MINI_W, MINI_H);
  const whole = document.createElement('canvas');
  whole.width = W * MINI_P;
  whole.height = H * MINI_P;
  whole.getContext('2d')!.putImageData(paintIsland(tiles, seed, MINI_P, view.site.theme, view.site), 0, 0);
  m.drawImage(whole, -MINI_CUT * MINI_P, -MINI_CUT * MINI_P);
  const dot = (cell: number, colour: string) => {
    m.fillStyle = colour;
    m.fillRect((xOf(cell) - MINI_CUT) * MINI_P, (yOf(cell) - MINI_CUT) * MINI_P, MINI_P, MINI_P);
  };
  // Everything that stands on the island as far as this player knows, then their own marks.
  for (const cell of landmarkAt.keys()) dot(cell, '#4a3323');
  for (const cell of mineAt) if (cell !== null) dot(cell, '#2f6f73');
  for (const cell of foundAt) if (cell !== null) dot(cell, '#b8860b');

  const life = makeLife(view, ground, seen, seed, (kind, cell) => topOf(kind, ox(cell) + 8, oy(cell) + 13, THING_SPRITES[kind].length, TILE));
  return { sheet, mini, life, things, marks, seen, landmarkAt };
};

const scenes = new WeakMap<View, Scene>();

const sceneOf = (view: View): Scene => {
  let scene = scenes.get(view);
  if (!scene) scenes.set(view, (scene = build(view)));
  return scene;
};

/** The border, the two margins with the grid's letters and numbers, and the small chart. None of it moves with the map. */
const drawFrame = (ctx: Ctx, s: MapState, scene: Scene) => {
  const { cam } = s;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, MAP_W, EDGE);
  ctx.fillRect(0, MAP_H - EDGE, MAP_W, EDGE);
  ctx.fillRect(0, 0, EDGE, MAP_H);
  ctx.fillRect(MAP_W - EDGE, 0, EDGE, MAP_H);
  // The ladder of dark and light in the border is tied to the sheet, so it slides as the map is dragged.
  ctx.fillStyle = '#f4e7be';
  const rung = (start: number, limit: number, plot: (from: number, length: number) => void) => {
    const from = Math.max(EDGE, start);
    const to = Math.min(limit, start + 8);
    if (to > from) plot(from, to - from);
  };
  for (let x = X0 - (cam.x % 16) - 16; x < MAP_W; x += 16) {
    rung(x, MAP_W - EDGE, (from, length) => ctx.fillRect(from, 1, length, 1));
    rung(x + 8, MAP_W - EDGE, (from, length) => ctx.fillRect(from, MAP_H - 2, length, 1));
  }
  for (let y = Y0 - (cam.y % 16) - 16; y < MAP_H; y += 16) {
    rung(y, MAP_H - EDGE, (from, length) => ctx.fillRect(1, from, 1, length));
    rung(y + 8, MAP_H - EDGE, (from, length) => ctx.fillRect(MAP_W - 2, from, 1, length));
  }

  // The margins: paper, a ruled line, a tick at every cell, and the cell's letter or number.
  ctx.fillStyle = PAPER;
  ctx.fillRect(EDGE, EDGE, MAP_W - EDGE * 2, TOP);
  ctx.fillRect(EDGE, EDGE, SIDE, MAP_H - EDGE * 2);
  ctx.fillStyle = '#9a7c52';
  ctx.fillRect(X0 - 1, Y0 - 1, VIEW_W + 1, 1);
  ctx.fillRect(X0 - 1, Y0 - 1, 1, VIEW_H + 1);
  const selX = s.sel === null ? -1 : xOf(s.sel);
  const selY = s.sel === null ? -1 : yOf(s.sel);
  for (let col = Math.floor(cam.x / TILE); col < W; col++) {
    const left = X0 + col * TILE - cam.x;
    if (left >= X0 + VIEW_W) break;
    if (left >= X0) {
      ctx.fillStyle = INK;
      ctx.fillRect(left, Y0 - 3, 1, 2);
    }
    const name = columnName(col);
    const w = glyphWidth(name);
    const gx = left + 8 - Math.floor(w / 2);
    if (gx >= X0 && gx + w <= X0 + VIEW_W) glyphs(ctx, name, gx, EDGE + 1, col === selX ? RED : INK);
  }
  for (let row = Math.floor(cam.y / TILE); row < H; row++) {
    const top = Y0 + row * TILE - cam.y;
    if (top >= Y0 + VIEW_H) break;
    if (top >= Y0) {
      ctx.fillStyle = INK;
      ctx.fillRect(X0 - 3, top, 2, 1);
    }
    const name = String(row + 1);
    const gy = top + 6;
    if (gy >= Y0 && gy + 5 <= Y0 + VIEW_H) glyphs(ctx, name, X0 - 2 - glyphWidth(name), gy, row === selY ? RED : INK);
  }

  // The small chart, with a red box round the part in view.
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(MINI_X - 2, MINI_Y - 2, MINI_W + 4, MINI_H + 4);
  ctx.fillStyle = '#f4e7be';
  ctx.fillRect(MINI_X - 1, MINI_Y - 1, MINI_W + 2, MINI_H + 2);
  ctx.drawImage(scene.mini, MINI_X, MINI_Y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(MINI_X, MINI_Y, MINI_W, MINI_H);
  ctx.clip();
  const bx = MINI_X + Math.round((cam.x / TILE - MINI_CUT) * MINI_P);
  const by = MINI_Y + Math.round((cam.y / TILE - MINI_CUT) * MINI_P);
  const bw = Math.round((VIEW_W / TILE) * MINI_P);
  const bh = Math.round((VIEW_H / TILE) * MINI_P);
  ctx.fillStyle = RED;
  ctx.fillRect(bx, by, bw, 1);
  ctx.fillRect(bx, by + bh - 1, bw, 1);
  ctx.fillRect(bx, by, 1, bh);
  ctx.fillRect(bx + bw - 1, by, 1, bh);
  if (s.sel !== null && Math.floor(s.frame / 8) % 2 === 0) {
    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(MINI_X + (xOf(s.sel) - MINI_CUT) * MINI_P, MINI_Y + (yOf(s.sel) - MINI_CUT) * MINI_P, MINI_P, MINI_P);
  }
  ctx.restore();
};

/** How long the colour takes to spread out from a new hole, in frames (20 a second), and how far it has to reach to cover what the dig uncovered. */
const WASH_FRAMES = 14;
const WASH_REACH = TILE * 2.7;
/** The marker lands once the colour has passed under it: the frame it starts to fall, and how high above its place it is on each frame after. */
const DROP_AT = 6;
const DROP = [12, 8, 4, 0, 2, 1];
/**
 * A find, frame by frame (20 a second) from the moment the colour has passed the hole: the
 * chest comes up out of the earth, hops, shakes, and throws its lid back in a burst of coins.
 */
const FIND_AT = 6;
const RISE = 4;
const HOP = [3, 5, 5, 3, 1];
const SHAKE = 4;
const BURST = 15;
const FIND_FRAMES = RISE + HOP.length + SHAKE + BURST;
/** How long the map takes to show a find, before a card may cover it. */
export const FIND_MS = (FIND_AT + FIND_FRAMES) * 50;
/** When, from the dig, the chest comes up, shakes and opens: for the sounds that go with each. */
export const FIND_BEATS = { rise: (FIND_AT * 50) / 1000, shake: ((FIND_AT + RISE + HOP.length) * 50) / 1000, open: ((FIND_AT + RISE + HOP.length + SHAKE) * 50) / 1000 };
const [BURIED_CHEST, SHUT_CHEST, OPEN_CHEST] = [FX.chestsmall[0]!, FX.chestsmall[1]!, FX.chestsmall[2]!];

const drawFind = (ctx: Ctx, cell: number, f: number): void => {
  if (f < 0) return;
  const cx = ox(cell) + 8;
  const base = oy(cell) + 13;
  shadow(ctx, cx - 6, base, 12);
  if (f < RISE) return stand(ctx, BURIED_CHEST, cx, base + (RISE - 1 - f));
  if (f < RISE + HOP.length) return stand(ctx, SHUT_CHEST, cx, base - HOP[f - RISE]!);
  if (f < RISE + HOP.length + SHAKE) return stand(ctx, SHUT_CHEST, cx + ((f - RISE) % 2 === 0 ? -1 : 1), base);
  stand(ctx, OPEN_CHEST, cx, base);
  const b = f - RISE - HOP.length - SHAKE;
  // A ring of light opens out from it and fades.
  ctx.strokeStyle = `rgba(255, 233, 163, ${Math.max(0, 0.9 - b / BURST)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx + 0.5, base - 7.5, 4 + b * 1.6, 0, Math.PI * 2);
  ctx.stroke();
  // Coins fly up in a fan and fall, turning as they go. Sparks hang where they were.
  for (let i = 0; i < 9; i++) {
    const dir = -Math.PI / 2 + (i - 4) * 0.3;
    const speed = 2 + (hash(11, i, 5) % 12) / 10;
    const x = cx + Math.cos(dir) * speed * b;
    const y = base - 9 + Math.sin(dir) * speed * b + 0.17 * b * b;
    const coin = FX.coin[(b + i) % FX.coin.length]!;
    drawSprite(ctx, coin, Math.round(x - widthOf(coin) / 2), Math.round(y - coin.length / 2));
  }
  for (let i = 0; i < 5; i++) {
    if ((b + i * 2) % 6 > 3) continue;
    const spark = FX.sparkle[Math.min(FX.sparkle.length - 1, 1 + ((b + i) % 2))]!;
    const dir = (i / 5) * Math.PI * 2 + 0.6;
    drawSprite(ctx, spark, Math.round(cx + Math.cos(dir) * (11 + i) - widthOf(spark) / 2), Math.round(base - 10 + Math.sin(dir) * 9 - spark.length / 2));
  }
};

/** True for a player whose device asks for less motion: a dig is then shown all at once. */
export const CALM = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The blot of colour spreading from a hole, `age` frames after the dig: a rough circle, like a wash soaking into paper. */
const washPath = (ctx: Ctx, cell: number, age: number): void => {
  const cx = ox(cell) + TILE / 2;
  const cy = oy(cell) + TILE / 2;
  const part = Math.min(1, (age + 1) / WASH_FRAMES);
  const reach = WASH_REACH * (1 - (1 - part) * (1 - part));
  ctx.beginPath();
  const points = 22;
  for (let i = 0; i < points; i++) {
    const turn = (i / points) * Math.PI * 2;
    const r = reach * (0.86 + ((hash(cell, i, 31) % 100) / 100) * 0.28);
    const x = cx + Math.cos(turn) * r;
    const y = cy + Math.sin(turn) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
};

export const drawMap = (ctx: Ctx, s: MapState): void => {
  const scene = sceneOf(s.view);
  const t = s.frame / 20;
  const age = s.puff ? s.frame - s.puff.at : Infinity;
  // While a dig's colour is still spreading: the map as it was, with the map as it is now inside the blot.
  const before = !CALM && s.puff?.from && s.puff.from.site.id === s.view.site.id && age < WASH_FRAMES ? sceneOf(s.puff.from) : null;
  if (s.puff && !before) s.puff.from = null;
  // The new marker isn't there until the colour has passed, then it drops in.
  const landing = !CALM && s.puff && age < DROP_AT + DROP.length ? s.puff.cell : -1;
  const height = landing < 0 ? 0 : age < DROP_AT ? null : (DROP[age - DROP_AT] ?? 0);
  // A find is acted out on the map: until it is over, the chest that will stand there isn't drawn.
  const finding = !CALM && s.puff?.found === true && age < FIND_AT + FIND_FRAMES ? s.puff.cell : -1;
  const { cam } = s;
  const inView = (x: number, y: number, pad: number) => x > cam.x - pad && x < cam.x + VIEW_W + pad && y > cam.y - pad && y < cam.y + VIEW_H + pad;

  ctx.save();
  ctx.beginPath();
  ctx.rect(X0, Y0, VIEW_W, VIEW_H);
  ctx.clip();
  ctx.translate(X0 - cam.x, Y0 - cam.y);
  const pane = { x: cam.x, y: cam.y, w: VIEW_W, h: VIEW_H };
  /** One scene, whole: the ground, the water moving on it, what stands on it, and the air over it. */
  const paint = (sc: Scene, fresh: boolean) => {
    ctx.drawImage(sc.sheet, 0, 0);
    // A player who asks for less motion gets the water and the air as they are at one moment.
    drawWater(ctx, sc.life, CALM ? 0 : t, pane);
    // The widest things reach five squares from their own.
    for (const thing of sc.things) {
      if (!inView(thing.x, thing.y, 6 * TILE)) continue;
      thing.draw(ctx, t);
    }
    for (const mark of sc.marks) {
      if (!inView(mark.x, mark.y, 40)) continue;
      if (fresh && finding >= 0 && mark.x === ox(finding) && mark.y === oy(finding)) continue;
      // The mark this dig left is still on its way down.
      if (fresh && landing >= 0 && mark.x === ox(landing) && mark.y === oy(landing)) {
        if (height === null) continue;
        ctx.save();
        ctx.translate(0, -height);
        mark.draw(ctx, t);
        ctx.restore();
      } else mark.draw(ctx, t);
    }
    drawAir(ctx, sc.life, t, pane, CALM);
  };
  if (before && s.puff) {
    paint(before, false);
    ctx.save();
    washPath(ctx, s.puff.cell, age);
    ctx.clip();
    paint(scene, true);
    ctx.restore();
  } else paint(scene, true);

  // Where this player already looked for the cache they are digging for.
  if (s.target !== null) {
    for (const tried of s.view.tried) {
      if (tried.id !== s.target) continue;
      // In the corner the marker leaves free: bottom right, or top left where a landmark's tag sits there.
      const corner = scene.landmarkAt.has(tried.cell) ? 0 : 9;
      cross(ctx, ox(tried.cell) + corner, oy(tried.cell) + corner);
    }
  }

  // On the player's own island: where visitors dug for one of their caches and didn't find it.
  for (const miss of s.view.misses) {
    if (!inView(ox(miss.cell), oy(miss.cell), TILE)) continue;
    const corner = scene.landmarkAt.has(miss.cell) ? 0 : 9;
    cross(ctx, ox(miss.cell) + corner, oy(miss.cell) + corner);
  }

  if (s.puff) {
    if (age < 14) {
      const cx = ox(s.puff.cell) + TILE / 2;
      const cy = oy(s.puff.cell) + TILE / 2 + 2;
      for (let i = 0; i < 10; i++) {
        const d = hash(7, i, 77);
        const dir = (i / 10) * Math.PI * 2;
        const dist = 2 + age * (0.6 + (d % 5) / 10);
        ctx.fillStyle = i % 2 === 0 ? PAL.m! : PAL.n!;
        ctx.fillRect(Math.round(cx + Math.cos(dir) * dist), Math.round(cy + Math.sin(dir) * dist - age * 0.3 + (age * age) / 30), 2, 2);
      }
    }
  }

  if (finding >= 0) drawFind(ctx, finding, age - FIND_AT);

  // A thing held over the map: the squares it would stand on, green where it fits and red where it doesn't, and the thing itself a little off the ground.
  if (s.carry) {
    const { kind, cell, ok } = s.carry;
    const span = spanOf(kind);
    ctx.fillStyle = ok ? 'rgba(92, 200, 120, 0.5)' : 'rgba(226, 72, 56, 0.55)';
    for (const [dx, dy] of span.on) ctx.fillRect(ox(cell) + dx * TILE, oy(cell) + dy * TILE, TILE, TILE);
    ctx.fillStyle = OUTLINE;
    for (const [dx, dy] of span.on) {
      const x = ox(cell) + dx * TILE;
      const y = oy(cell) + dy * TILE;
      const has = (ax: number, ay: number) => span.on.some(([bx, by]) => bx === dx + ax && by === dy + ay);
      if (!has(0, -1)) ctx.fillRect(x, y, TILE, 1);
      if (!has(0, 1)) ctx.fillRect(x, y + TILE - 1, TILE, 1);
      if (!has(-1, 0)) ctx.fillRect(x, y, 1, TILE);
      if (!has(1, 0)) ctx.fillRect(x + TILE - 1, y, 1, TILE);
    }
    const still = THING_SPRITES[kind];
    const sprite = s.carry.west ? flipped(still) : still;
    const cx = ox(cell) + 8 + ((span.w - 1) / 2 - span.left) * TILE;
    ctx.globalAlpha = ok ? 0.92 : 0.6;
    stand(ctx, sprite, cx, oy(cell) + 11 - (Math.floor(s.frame / 8) % 2), s.carry.tint ? TINTS[s.carry.tint] : undefined);
    ctx.globalAlpha = 1;
  }

  // The cursor: four corners that breathe in and out. It gets out of the way of a find.
  if (s.sel !== null && finding < 0) {
    const x = ox(s.sel);
    const y = oy(s.sel);
    const o = Math.floor(s.frame / 8) % 2;
    const corner = (cx: number, cy: number, dx: number, dy: number) => {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(dx > 0 ? cx - 1 : cx - 5, cy - 1, 7, 3);
      ctx.fillRect(cx - 1, dy > 0 ? cy - 1 : cy - 5, 3, 7);
      ctx.fillStyle = s.hiding ? '#ff8a5c' : '#fff9ec';
      ctx.fillRect(dx > 0 ? cx : cx - 4, cy, 5, 1);
      ctx.fillRect(cx, dy > 0 ? cy : cy - 4, 1, 5);
    };
    corner(x - 1 - o, y - 1 - o, 1, 1);
    corner(x + TILE + o, y - 1 - o, -1, 1);
    corner(x - 1 - o, y + TILE + o, 1, -1);
    corner(x + TILE + o, y + TILE + o, -1, -1);
  }
  ctx.restore();

  drawFrame(ctx, s, scene);
};

/** Where a pointer is on the canvas, in art pixels, given the canvas's box on screen. */
const artPoint = (box: DOMRect, clientX: number, clientY: number) => ({
  x: ((clientX - box.left) / box.width) * MAP_W,
  y: ((clientY - box.top) / box.height) * MAP_H,
});

/** The cell under a pointer, or null if it is on the border, a margin or the small chart. */
export const cellAtPoint = (box: DOMRect, clientX: number, clientY: number, cam: Camera): number | null => {
  const p = artPoint(box, clientX, clientY);
  if (p.x < X0 || p.y < Y0 || p.x >= X0 + VIEW_W || p.y >= Y0 + VIEW_H) return null;
  if (p.x >= MINI_X - 2 && p.y >= MINI_Y - 2) return null;
  const x = Math.floor((p.x - X0 + cam.x) / TILE);
  const y = Math.floor((p.y - Y0 + cam.y) / TILE);
  return inGrid(x, y) ? cellAt(x, y) : null;
};

/** If a pointer is on the small chart: the camera that looks at the place it points to. */
export const cameraFromChart = (box: DOMRect, clientX: number, clientY: number, held = false): Camera | null => {
  const p = artPoint(box, clientX, clientY);
  if (!held && (p.x < MINI_X - 2 || p.y < MINI_Y - 2 || p.x >= MINI_X + MINI_W + 2 || p.y >= MINI_Y + MINI_H + 2)) return null;
  const cx = ((p.x - MINI_X) / MINI_P + MINI_CUT) * TILE;
  const cy = ((p.y - MINI_Y) / MINI_P + MINI_CUT) * TILE;
  return clampCamera(cx - VIEW_W / 2, cy - VIEW_H / 2);
};

/** How many art pixels a move of this many screen pixels is, for a canvas drawn `box` wide. */
export const artPixels = (box: DOMRect, screen: number): number => (screen / box.width) * MAP_W;

// ---- the whole island at a glance, for the feed card ----

/**
 * Art pixels per cell on the feed card's chart, and its size with the border. The
 * outermost ring of the sheet is always open sea and is left off, so the island fills
 * more of the picture.
 */
export const CARD_P = 8;

/** The cell under a point on the feed card's chart, in art pixels from the island's own corner. Null if it is off the grid. */
export const cardCell = (x: number, y: number): number | null => {
  const cx = Math.floor(x / CARD_P);
  const cy = Math.floor(y / CARD_P);
  return inGrid(cx, cy) ? cellAt(cx, cy) : null;
};

/**
 * The part of the island's sheet with land on it, in art pixels from the sheet's corner.
 * The feed card fits this, not the whole sheet, so the island is as big as it can be.
 * Things stand taller than their square, so there is room left above.
 */
export const cardBounds = (view: View): { x: number; y: number; w: number; h: number } => {
  let [x0, y0, x1, y1] = [W, H, -1, -1];
  for (let cell = 0; cell < CELLS; cell++) {
    if (view.site.tiles[cell] === '~') continue;
    x0 = Math.min(x0, xOf(cell));
    y0 = Math.min(y0, yOf(cell));
    x1 = Math.max(x1, xOf(cell));
    y1 = Math.max(y1, yOf(cell));
  }
  if (x1 < 0) return { x: 0, y: 0, w: W * CARD_P, h: H * CARD_P };
  const [side, above] = [8, 16];
  return { x: x0 * CARD_P - side, y: y0 * CARD_P - above, w: (x1 - x0 + 1) * CARD_P + side * 2, h: (y1 - y0 + 1) * CARD_P + above + side };
};

/** A sprite drawn once onto a small canvas of its own, to be stamped onto the card every frame. */
const stamps = new WeakMap<Sprite, Map<Record<string, string> | null, HTMLCanvasElement>>();
const stamp = (sprite: Sprite, swap: Record<string, string> | undefined): HTMLCanvasElement => {
  let bySwap = stamps.get(sprite);
  if (!bySwap) stamps.set(sprite, (bySwap = new Map()));
  let made = bySwap.get(swap ?? null);
  if (!made) {
    made = document.createElement('canvas');
    made.width = widthOf(sprite);
    made.height = sprite.length;
    const c = made.getContext('2d');
    if (c) drawSprite(c, sprite, 0, 0, swap);
    bySwap.set(swap ?? null, made);
  }
  return made;
};
/** The same drawing every time it is asked for, so its stamp is found again. */
const kept = (make: (s: Sprite) => Sprite): ((s: Sprite) => Sprite) => {
  const made = new WeakMap<Sprite, Sprite>();
  return (s) => {
    let out = made.get(s);
    if (!out) made.set(s, (out = make(s)));
    return out;
  };
};
const flippedOnce = kept(flipped);
const halvedOnce = kept(halved);

/** What the card of one view is drawn from: its ground, painted once, and what moves on it. */
type Card = { key: string; base: HTMLCanvasElement; life: Life; seen: boolean[]; marks: Mark[] };
const cards = new WeakMap<View, Card>();

/** The drawing of a thing on the card: big things at half size, or they would cover a third of the island. */
const cardSprite = (mark: Mark, moved: boolean): Sprite => {
  const drawing = (moved ? THING_ALT[mark.kind] : undefined) ?? THING_SPRITES[mark.kind];
  const sized = isBig(mark.kind) ? halvedOnce(drawing) : drawing;
  return mark.west ? flippedOnce(sized) : sized;
};

const cardOf = (view: View, w: number, h: number, ox: number, oy: number): Card => {
  const key = `${w}x${h}@${ox},${oy}`;
  const old = cards.get(view);
  if (old && old.key === key) return old;
  const seed = hashText(view.site.id);
  const seen = seenOf(view);
  const ground = measure(view.site.tiles, seen, seed, CARD_P, view.site);
  const base = document.createElement('canvas');
  base.width = w;
  base.height = h;
  base.getContext('2d')?.putImageData(paintSpread(ground, seed, w, h, ox, oy), 0, 0);
  const marks = [...view.site.landmarks].sort((a, b) => a.cell - b.cell);
  const life = makeLife(view, ground, seen, seed, (kind, cell) => {
    const drawing = THING_SPRITES[kind];
    return topOf(kind, xOf(cell) * CARD_P + CARD_P / 2, yOf(cell) * CARD_P + CARD_P, isBig(kind) ? Math.ceil(drawing.length / 2) : drawing.length, CARD_P);
  });
  const made: Card = { key, base, life, seen, marks };
  cards.set(view, made);
  return made;
};

/**
 * The whole island as this player has charted it, small enough to take in at once: the
 * same ground at a few pixels a cell, everything they can see standing on it, and
 * where they have found caches. It fills a picture `w` by `h` with open sea, and the
 * island's sheet has its corner at (ox, oy). `spot` is where they tapped to dig: a red
 * cross, as on any treasure map. `t` is the time in seconds: the island moves (its
 * water, its birds, its weather, whatever turns or flickers), so the card is drawn again
 * every frame, from ground that is painted only once.
 */
export const drawChart = (ctx: Ctx, view: View, w: number, h: number, ox: number, oy: number, spot: number | null = null, t = 0): void => {
  const card = cardOf(view, w, h, ox, oy);
  const { seen } = card;
  const pane = { x: -ox, y: -oy, w, h };
  ctx.drawImage(card.base, 0, 0);
  ctx.save();
  ctx.translate(ox, oy);
  drawWater(ctx, card.life, t, pane);
  const mid = (cell: number) => ({ x: xOf(cell) * CARD_P + CARD_P / 2, y: yOf(cell) * CARD_P + CARD_P });
  // Holes, as dots of turned earth.
  ctx.fillStyle = '#7a5a3c';
  for (const d of view.dug) ctx.fillRect(mid(d.cell).x - 1, mid(d.cell).y - 4, 2, 2);
  // Landmarks, back row first so they overlap the right way.
  for (const mark of card.marks) {
    const at = mid(mark.cell);
    const span = spanOf(mark.kind);
    const lit = footprint(mark).some((c) => seen[c]);
    const swap = lit ? (mark.tint ? TINTS[mark.tint] : undefined) : fogged(mark.kind);
    // Each thing that moves keeps its own time, as on the map.
    const sprite = cardSprite(mark, Math.floor(t * 2.4 + (mark.cell % 9) / 9) % 2 === 1);
    const cx = Math.round(at.x + ((span.w - 1) / 2 - span.left) * CARD_P);
    const left = cx - Math.floor(widthOf(sprite) / 2);
    const top = at.y - sprite.length + 1;
    ctx.drawImage(stamp(sprite, swap), left, top);
    if (mark.kind === 'windmill') {
      const sails = MILL_SAILS[Math.floor(t * 0.8) % 2]!;
      ctx.drawImage(stamp(sails, swap), cx - Math.floor(widthOf(sails) / 2), top + 3 - Math.floor(sails.length / 2));
    } else if (mark.kind === 'camp') {
      ctx.drawImage(stamp(FLAMES[Math.floor(t * 7) % FLAMES.length]!, swap), cx - 4, top);
    }
  }
  ctx.globalAlpha = 1;
  for (const c of view.caches) {
    if (c.cell === null || !(c.found || c.mine)) continue;
    const at = mid(c.cell);
    stand(ctx, c.found ? OPEN_CHEST : CHEST_MINE, at.x, at.y);
  }
  if (spot !== null) cross(ctx, mid(spot).x - 3, mid(spot).y - 6);
  drawAir(ctx, card.life, t, pane, CALM);
  ctx.restore()
};
