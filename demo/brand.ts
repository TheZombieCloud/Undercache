// The community's icon and banner, drawn with the game's own renderer and sprites.
//   npm run demo && node scripts/brand.mjs
//
// The banner is a strip of an island made for it: the ground and the sea are painted by the game's chart painter
// with every square charted (so the sea is in colour all the way out), and everything standing on the island is
// drawn by the game's map renderer, a window at a time, and laid over that ground.
// ?cast=a,b,c shows those things enlarged, for choosing what goes on the banner.
import '../src/client/fonts';
import { call } from '../src/client/api';
import { measure, paintGround, waterOf } from '../src/client/chart';
import { THING_SPRITES } from '../src/client/curios';
import { EDGE, MAP_H, MAP_W, TILE, drawMap } from '../src/client/map';
import { PAL, SHOVEL, SPARKLE, TINTS, drawSprite, flipped, widthOf } from '../src/client/sprites';
import type { Sprite } from '../src/client/sprites';
import { seenOf } from '../src/client/words';
import type { SiteView, View } from '../src/shared/api';
import { CELLS, H, W, cellAt, hashText, spanOf, xOf, yOf } from '../src/shared/site';
import type { LandmarkKind, Theme } from '../src/shared/site';
import { ICON, drawIcon, drawScene } from './icon';
import type { Setting } from './icon';

type Ctx = CanvasRenderingContext2D;
type Mark = SiteView['landmarks'][number];
const q = new URLSearchParams(location.search);
const OUTLINE = PAL.o ?? '#3a2832';
const RED = PAL.R ?? '#cc4336';

const canvasOf = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

const show = (id: string, art: HTMLCanvasElement, scale: number): HTMLDivElement => {
  const box = document.createElement('div');
  box.id = id;
  box.style.cssText = `position:relative;width:${art.width * scale}px;height:${art.height * scale}px;overflow:hidden;margin-bottom:20px`;
  art.style.cssText = 'width:100%;height:100%;image-rendering:pixelated;display:block';
  box.append(art);
  document.getElementById('root')?.append(box);
  return box;
};

// ---- the whole of an island's map, as the game draws it ----

/** The margins of the map's window (SIDE and TOP in map.ts), and the part of the sheet that shows in it. */
const X0 = EDGE + 10;
const Y0 = EDGE + 8;
const VIEW_W = MAP_W - EDGE - X0;
const VIEW_H = MAP_H - EDGE - Y0;
const SHEET_W = W * TILE;
const SHEET_H = H * TILE;

/**
 * The game's map of a whole island, put together from one window after another. Each window has the small chart
 * in its bottom right corner: the windows overlap, left to right and top to bottom, so the next one covers it.
 */
const wholeMap = (view: View, frame: number): HTMLCanvasElement => {
  const sheet = canvasOf(SHEET_W, SHEET_H);
  const to = sheet.getContext('2d');
  const pane = canvasOf(MAP_W, MAP_H);
  const from = pane.getContext('2d');
  if (!to || !from) return sheet;
  const stops = (size: number, window: number, step: number): number[] => {
    const out: number[] = [];
    for (let at = 0; at < size - window; at += step) out.push(at);
    return [...out, size - window];
  };
  for (const y of stops(SHEET_H, VIEW_H, 136)) {
    for (const x of stops(SHEET_W, VIEW_W, 120)) {
      drawMap(from, { view, cam: { x, y }, sel: null, hiding: true, target: null, frame, puff: null });
      to.drawImage(pane, X0, Y0, VIEW_W, VIEW_H, x, y, VIEW_W, VIEW_H);
    }
  }
  return sheet;
};

/**
 * An island's whole sheet with the sea in colour to its edges. The game colours the sea only next to land a player
 * has uncovered, so the ground is painted here with every square charted, and whatever the game's map draws on
 * top of its own ground (what grows, what stands, what moves) is carried over.
 */
const sheetOf = (base: View, tiles: string, landmarks: Mark[], theme: Theme, frame: number): HTMLCanvasElement => {
  const site: SiteView = { ...base.site, id: 'undercache-banner', name: 'Undercache', tiles, ground: tiles, landmarks, theme, pools: [], rivers: [], owner: 'you', yours: true };
  const view: View = { ...base, site, dug: [], tried: [], misses: [], caches: [], focus: null, news: null, chief: null };
  const seed = hashText(site.id);
  const seen = seenOf(view);
  const lit = paintGround(measure(tiles, Array.from({ length: CELLS }, () => true), seed, TILE, site), seed);
  const bare = paintGround(measure(tiles, seen, seed, TILE, site), seed);
  const drawn = wholeMap(view, frame).getContext('2d')?.getImageData(0, 0, SHEET_W, SHEET_H);
  const out = canvasOf(SHEET_W, SHEET_H);
  const ctx = out.getContext('2d');
  if (!ctx || !drawn) return out;
  // Where the game's drawings may be carried over from: the land and the sea beside it, and wherever a thing stands.
  const open = new Uint8Array(SHEET_W * SHEET_H);
  const mark = (x0: number, y0: number, w: number, h: number) => {
    for (let y = Math.max(0, y0); y < Math.min(SHEET_H, y0 + h); y++) open.fill(1, y * SHEET_W + Math.max(0, x0), y * SHEET_W + Math.min(SHEET_W, x0 + w));
  };
  for (let cell = 0; cell < CELLS; cell++) if (seen[cell]) mark(xOf(cell) * TILE, yOf(cell) * TILE, TILE, TILE);
  for (const l of landmarks) {
    const sprite = THING_SPRITES[l.kind];
    const span = spanOf(l.kind);
    const cx = xOf(l.cell) * TILE + 8 + ((span.w - 1) / 2 - span.left) * TILE;
    mark(Math.floor(cx - widthOf(sprite) / 2) - 4, yOf(l.cell) * TILE + 13 - sprite.length - 6, widthOf(sprite) + 8, sprite.length + 14);
  }
  const [a, b, b0] = [lit.data, drawn.data, bare.data];
  for (let i = 0; i < SHEET_W * SHEET_H; i++) {
    const o = i * 4;
    if (!open[i] || (b[o] === b0[o] && b[o + 1] === b0[o + 1] && b[o + 2] === b0[o + 2])) continue;
    a[o] = b[o] ?? 0;
    a[o + 1] = b[o + 1] ?? 0;
    a[o + 2] = b[o + 2] ?? 0;
  }
  ctx.putImageData(lit, 0, 0);
  return out;
};

// ---- the banner ----

const THEME: Theme = 'mixed';
/** Art pixels, and how many of the screen's to each. */
const [BW, BH, BSCALE] = [640, 128, 3];
/** The first row of the island in the banner, and how far the sheet's corner is from the banner's left edge. */
const ROW0 = 16;
const LEFT = 24;

/** The banner's island: land down both sides and along the bottom, round a bay the name stands in. */
const bannerIsland = (): string => {
  const t: string[] = Array.from({ length: CELLS }, () => '~');
  const put = (c0: number, c1: number, r0: number, r1: number, kind = 'g') => {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) t[cellAt(c, r)] = kind;
  };
  // The two sides, from row 11 down: where the west coast and the east coast run, row by row.
  const WEST = [6, 5, 4, 4, 3, 4, 4, 3, 3, 4, 4, 3, 3, 4, 4, 5, 5, 6];
  const EAST = [29, 30, 31, 31, 32, 31, 32, 32, 31, 31, 32, 32, 32, 31, 31, 30, 30, 29];
  for (let r = 11; r <= 28; r++) {
    put(WEST[r - 11] ?? 4, 9, r, r);
    put(27, EAST[r - 11] ?? 31, r, r);
  }
  // The bay's shore, column by column, and the beach along it: three squares deep under the rainbow.
  const shore = (c: number) => (c <= 10 ? 18 : c === 11 ? 19 : c >= 26 ? 18 : c === 25 ? 19 : 20);
  for (let c = 10; c <= 26; c++) {
    put(c, c, shore(c), 27);
    put(c, c, shore(c), shore(c) + (c >= 16 && c <= 19 ? 3 : c >= 15 && c <= 21 ? 2 : c >= 13 && c <= 23 ? 1 : 0), '.');
  }
  put(32, 32, 20, 21, '.');
  for (const [c, r] of MEADOW) t[cellAt(c, r)] = 'f';
  return t.join('');
};
const MEADOW: readonly (readonly [number, number])[] = [
  [10, 22], [11, 22], [12, 22], [22, 22], [24, 21], [25, 21], [26, 20], [26, 21], [7, 23], [8, 23], [9, 23], [27, 22], [27, 23], [28, 23], [4, 20], [4, 21], [5, 20], [6, 20], [7, 20], [28, 20], [28, 21], [29, 20], [30, 20],
];

/** What stands on it: a kind, and the column and row of its own square. */
const CAST: readonly (readonly [LandmarkKind, number, number, Partial<Mark>?])[] = [
  ['ferris', 5, 19],
  ['bigtop', 8, 22],
  ['giraffe', 3, 23],
  ['elephant', 5, 23],
  ['rainbow', 17, 21],
  ['palm', 13, 20],
  ['palm', 23, 20],
  ['dragon', 13, 23],
  ['tortoise', 20, 23],
  ['sleepingdragon', 24, 23],
  ['pagoda', 30, 19],
  ['volcano', 30, 23],
];

/**
 * The chest, bigger than the one on the map and drawn for the banner and the icon: open, heaped with coins and
 * two stones, in the game's own colours.
 */
const BIG_CHEST: Sprite = [
  '....oooooooooooooooo....',
  '...o3333333333333333o...',
  '..o322222222222222221o..',
  '..oy2111111111111112yo..',
  '..oy2111YZ11ZYZ11112yo..',
  '..oy21YZYYwYYZYYZY12yo..',
  '..ooZYYZYwYYZYZYYwYYoo..',
  '.ooYYZYYZYsRrYYZYBQYYoo.',
  'ooyYZYYZYYRrrYZYYQqYYyoo',
  'o4oooooooooooooooooooo3o',
  'o3y333333oooooo333333y2o',
  'o3y333333oYYYYo333333y2o',
  'o3y333333oYooYo322222y2o',
  'o3y322222oYYYYo222222y2o',
  'o2y222222oooooo222222y1o',
  'o2y222222222222222211y1o',
  'o2yyyyyyyyyyyyyyyyyyyy1o',
  'oooooooooooooooooooooooo',
];
for (const row of BIG_CHEST) if (row.length !== 24) console.error('chest row is', row.length, row);

/** A red cross on the ground, as on any treasure map: two strokes with a dark edge, wider than tall, seen from above. */
const cross = (ctx: Ctx, cx: number, cy: number, half: number, wide = 3, thick = 2) => {
  const stroke = (colour: string, grow: number, dy: number) => {
    ctx.fillStyle = colour;
    for (let i = -half; i <= half; i++) {
      const y = Math.round(i * 0.6);
      ctx.fillRect(cx + i - 1 - grow, cy + y + dy - grow, wide + grow * 2, thick + grow * 2);
      ctx.fillRect(cx - i - 1 - grow, cy + y + dy - grow, wide + grow * 2, thick + grow * 2);
    }
  };
  stroke(OUTLINE, 1, 0);
  stroke(PAL.r ?? '#8c2a2c', 0, 1);
  stroke(RED, 0, 0);
};

/** A sprite standing with the middle of its foot at (cx, base). */
const stand = (ctx: Ctx, sprite: Sprite, cx: number, base: number, swap?: Record<string, string>) => drawSprite(ctx, sprite, Math.round(cx - widthOf(sprite) / 2), base - sprite.length + 1, swap);

const banner = async () => {
  const base = await call<View>('init');
  const landmarks: Mark[] = CAST.map(([kind, c, r, more]) => ({ cell: cellAt(c, r), kind, ...more }));
  const sheet = sheetOf(base, bannerIsland(), landmarks, THEME, 30);
  const art = canvasOf(BW, BH);
  const ctx = art.getContext('2d');
  if (!ctx) return;
  // Open sea past the sheet's own edges, ruled with the same dotted grid.
  const water = waterOf(THEME);
  const hex = (c: readonly [number, number, number]) => `rgb(${c[0]},${c[1]},${c[2]})`;
  ctx.fillStyle = hex(water.deep);
  ctx.fillRect(0, 0, BW, BH);
  ctx.fillStyle = hex(water.seaGrid);
  for (let y = 0; y < BH; y++) {
    for (let x = 0; x < BW; x++) {
      const [sx, sy] = [x - LEFT + SHEET_W, y + ROW0 * TILE];
      if ((sx % TILE === 0 || sy % TILE === 0) && (sx + sy) % 2 === 0) ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.drawImage(sheet, 2, ROW0 * TILE, SHEET_W - 4, BH, LEFT + 2, 0, SHEET_W - 4, BH);

  // The cache at the foot of the rainbow: the cross that marked the spot, the chest that came up, and the shovel that dug it.
  const [cx, foot] = [BW / 2, (21 - ROW0) * TILE + 13];
  cross(ctx, cx, foot + 15, 9);
  stand(ctx, BIG_CHEST, cx, foot + 5);
  drawSprite(ctx, SPARKLE, cx + 9, foot - 17);
  drawSprite(ctx, SPARKLE, cx - 15, foot - 9);
  drawSprite(ctx, ['.w.', 'wZw', '.w.'], cx - 5, foot - 16);
  drawSprite(ctx, ['.w.', 'wZw', '.w.'], cx + 14, foot - 4);
  drawSprite(ctx, flipped(SHOVEL), cx - 31, foot + 4);

  // Out at sea, and in the air over it.
  const sea = (kind: LandmarkKind, x: number, y: number, west = false) => drawSprite(ctx, west ? flipped(THING_SPRITES[kind]) : THING_SPRITES[kind], x, y);
  sea('galleon', 12, 30);
  sea('tentacle', 46, 92);
  sea('buoy', 18, 96);
  sea('whale', 584, 24, true);
  sea('longship', 572, 84);
  stand(ctx, THING_SPRITES.balloon, 168, 30, TINTS.red);
  stand(ctx, THING_SPRITES.balloon, 474, 34, TINTS.yellow);
  // A few glints on the open water, where nothing else is.
  const deep = hex(water.deep);
  const at = ctx.getImageData(0, 0, BW, BH).data;
  const isDeep = (x: number, y: number) => x >= 0 && y >= 0 && x < BW && y < BH && `rgb(${at[(y * BW + x) * 4]},${at[(y * BW + x) * 4 + 1]},${at[(y * BW + x) * 4 + 2]})` === deep;
  ctx.fillStyle = '#e9fbf2';
  for (let n = 0; n < 90; n++) {
    const x = (n * 211 + 17) % BW;
    const y = (n * 97 + 5 + Math.floor(n / 7) * 13) % BH;
    const w = 3 + (n % 3);
    if ([0, 1, 2, 3, 4, 5].every((d) => isDeep(x - 1 + d, y - 1) && isDeep(x - 1 + d, y) && isDeep(x - 1 + d, y + 1))) ctx.fillRect(x, y, w, 1);
  }

  const box = show('banner', art, BSCALE);
  box.append(...title(BH * BSCALE * 0.45));
};

/**
 * The name, in the game's font: gold, lit from above, on a dark edge with a shadow under it. Two layers, since
 * the gold is a gradient clipped to the letters and a clipped layer can't carry the edge too.
 */
const title = (size: number, where = `left:0;right:0;top:${q.get('top') ?? '5.5'}%;text-align:center`, text = 'UNDERCACHE'): HTMLDivElement[] => {
  const e = Math.round(size / 26);
  const place = `position:absolute;${where};font:400 ${size}px 'Jersey 15',monospace;letter-spacing:${e}px;line-height:1;white-space:nowrap`;
  const edge: string[] = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 2; dy++) if (dx !== 0 || dy !== 0) edge.push(`${dx * e}px ${dy * e}px 0 ${OUTLINE}`);
  const under = document.createElement('div');
  under.textContent = text;
  under.style.cssText = `${place};color:${OUTLINE};text-shadow:${edge.join(',')}`;
  const gold = document.createElement('div');
  gold.textContent = text;
  gold.style.cssText = `${place};color:transparent;background:linear-gradient(#fff3c0 0 ${GOLD[0]}%,#ffcf4d ${GOLD[0]}% ${GOLD[1]}%,#ee9f2e ${GOLD[1]}% 100%);-webkit-background-clip:text;background-clip:text`;
  return [under, gold];
};
/** Where the gold changes tone down the letters, as a share of the line's height. */
const GOLD = [Number(q.get('g1') ?? 33), Number(q.get('g2') ?? 66)] as const;

// ---- the icon ----

/** The icon (demo/icon.ts), and beside it how it looks in the circle it is shown in, large and small. */
const icon = () => {
  const art = canvasOf(ICON, ICON);
  const ctx = art.getContext('2d');
  if (!ctx) return;
  drawIcon(ctx);
  // Eight screen pixels to each pixel of the drawing: 512 square.
  show('icon', art, 8);
  const row = document.createElement('div');
  row.id = 'rounds';
  row.style.cssText = 'display:flex;gap:24px;align-items:center;padding:24px;background:#1a1a1b;width:max-content';
  for (const [size, ground] of [[256, '#1a1a1b'], [96, '#1a1a1b'], [48, '#1a1a1b'], [32, '#1a1a1b'], [24, '#1a1a1b'], [96, '#ffffff'], [48, '#ffffff'], [32, '#ffffff'], [24, '#ffffff']] as const) {
    const round = document.createElement('div');
    round.style.cssText = `padding:10px;background:${ground}`;
    const img = document.createElement('img');
    img.src = art.toDataURL();
    // Enlarged, each pixel stays a square. Made smaller, the browser blends them, as it will on the community's page.
    img.style.cssText = `width:${size}px;height:${size}px;border-radius:50%;display:block;${size >= ICON * 2 ? 'image-rendering:pixelated' : ''}`;
    round.append(img);
    row.append(round);
  }
  document.getElementById('root')?.append(row);
};

// ---- the app catalog ----

/** The name on a still: the words, how big, and where. */
type Name = readonly [text: string, size: number, where: string];

/**
 * A still for the app catalog: the icon's scene painted wider, ten screen pixels to each of its own, with the name
 * over it. Reddit cuts the top and bottom sixth off the video in some places, so on the video's card the chest,
 * the name and the line under it all sit between y = 170 and y = 830.
 */
const still = (id: string, w: number, h: number, setting: Setting, names: readonly Name[]) => {
  const art = canvasOf(w, h);
  const ctx = art.getContext('2d');
  if (!ctx) return;
  drawScene(ctx, w, h, setting);
  const box = show(id, art, 10);
  for (const [text, size, where] of names) box.append(...title(size, where, text));
};

/**
 * What the app catalog asks for (marketing/render.mjs photographs each): the icon at 1024, the featuring picture
 * at 1500 x 1000, the tile at 1760 x 800, and for the video the card it opens and closes on.
 */
const catalog = () => {
  const big = canvasOf(ICON, ICON);
  const ctx = big.getContext('2d');
  if (!ctx) return;
  drawIcon(ctx);
  show('icon-large', big, 16);
  still(
    'featuring',
    150,
    100,
    {
      at: [43, 32],
      bank: [46, 13],
      loose: [
        ['flat', 110, 44],
        ['tilt', 121, 56],
        ['stand', 131, 42],
        ['small', 139, 66],
        ['ruby', 122, 72],
        ['flat', 30, 50],
        ['stand', 19, 62],
        ['small', 34, 68],
        ['emerald', 14, 44],
        ['small', 118, 84],
      ],
      glints: [
        [2, 136, 54],
        [1, 24, 40],
        [0, 112, 62],
        [0, 8, 70],
      ],
    },
    [['UNDERCACHE', 292, 'left:0;right:0;top:3.2%;text-align:center']]
  );
  still(
    'tile',
    176,
    80,
    {
      at: [12, 13],
      bank: [34, 13],
      loose: [
        ['flat', 82, 44],
        ['tilt', 95, 52],
        ['stand', 108, 42],
        ['ruby', 122, 54],
        ['flat', 136, 46],
        ['small', 150, 58],
        ['emerald', 162, 44],
        ['small', 90, 66],
      ],
      glints: [
        [2, 116, 62],
        [1, 146, 40],
        [0, 166, 62],
      ],
    },
    [['UNDERCACHE', 184, 'right:2.6%;top:11%;text-align:right']]
  );
  still(
    'video-card',
    150,
    100,
    {
      at: [6, 18],
      bank: [32, 13],
      loose: [
        ['flat', 74, 87],
        ['stand', 93, 85],
        ['small', 113, 90],
      ],
    },
    [
      ['UNDER', 250, 'right:4%;top:15.4%;text-align:right'],
      ['CACHE', 250, 'right:4%;top:33.9%;text-align:right'],
    ]
  );
};

// ---- choosing the cast ----

const cast = (kinds: string[]) => {
  const root = document.getElementById('root');
  if (!root) return;
  root.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#8fc356;font:12px system-ui;color:#1c2b12;align-items:flex-end';
  for (const [kind, sprite] of Object.entries(THING_SPRITES)) {
    if (!kinds.includes(kind)) continue;
    const c = canvasOf(widthOf(sprite), sprite.length);
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    drawSprite(ctx, sprite, 0, 0);
    c.style.cssText = `width:${c.width * 3}px;height:${c.height * 3}px;image-rendering:pixelated;display:block`;
    const box = document.createElement('div');
    box.append(c, `${kind} ${c.width}x${c.height}`);
    root.append(box);
  }
  document.body.style.cssText = 'height:auto;overflow:auto;margin:0';
  document.documentElement.style.height = 'auto';
};

const run = async () => {
  await document.fonts.load("400 100px 'Jersey 15'");
  const wanted = q.get('cast');
  if (wanted) cast(wanted.split(','));
  else if (q.get('only') === 'catalog') catalog();
  else {
    if (q.get('only') !== 'icon') await banner();
    icon();
  }
  document.body.dataset.ready = '1';
};
void run();
