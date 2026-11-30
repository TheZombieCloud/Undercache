// A small pixel canvas for drawing sprites with code: rows of palette letters, as every
// sprite in the game is. Used by the scripts in this folder, never by the game itself.
//
// HOW THE GAME'S ART LOOKS (keep to this, so new drawings sit beside the old ones):
//   - One art pixel is one letter. '.' is see-through. A square of the map is 16 x 16.
//   - A thing on one square is at most 19 wide and 22 tall. It stands on its LAST row
//     (no empty row under it), a little taller than its square so it overlaps the row behind.
//   - A big thing is drawn on a canvas 16 wide for every square it is wide, and stands on
//     the bottom row of squares it covers. It may rise up to 18 above its top row.
//   - Everything has the same dark plum outline ('o'), one pixel, all the way round.
//     rows() adds it: draw fills and details, never the outline yourself.
//   - Light comes from the TOP LEFT. Every material is a ramp from dark to light (below).
//     Lit edges (top, left) take the lighter letter, shaded edges (bottom, right) the darker.
//     Big flat areas of one letter look cheap: break them with the next letter of the ramp.
//   - Read at a glance. The silhouette alone should say what it is: exaggerate the one
//     feature that names it (a toucan's beak, a camel's hump). No text, no tiny detail that
//     turns to noise. Two or three materials a sprite, each with two or three tones.
//   - Faces: a one pixel eye in 'o' or 'K', with a 'w' glint beside it only on big heads.
//
// THE PALETTE (the game has the same letters in src/client/sprites.ts):
//   o outline          K night (near black)    N dark umber
//   1 2 3 4   wood, dark to light (4 is also straw, 3 4 S are sand and fur)
//   5 6 7 8   stone, dark to light            i I J  iron and slate, dark to light
//   a b c d e leaves, dark to light           T teal
//   r R s     red, dark to light  (these three are swapped for other paints: avoid large
//             reds on things that are not meant to be repainted... they are safe on new things)
//   y Y Z     gold, dark to light             f F  flame orange and flame yellow   O lava red
//   w W x     white, cream, cream in shade    S pale sand, skin
//   u U V     water and glass, dark to light  A glacier blue   C ice white
//   q Q B     blue paint, dark to light       v P L  purple, dark to light
//   g G       pink, dark and light            M magenta       n m  earth, dark and light
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export const PAL = {
  o: '#3a2832', 1: '#5b3a29', 2: '#8b5a35', 3: '#b9844c', 4: '#dcae70', 5: '#62606b', 6: '#908e98', 7: '#bdbbbd', 8: '#e4e2da',
  a: '#244e3a', b: '#36763f', c: '#55a046', d: '#86c955', e: '#bfe777', r: '#8c2a2c', R: '#cc4336', s: '#ee7a5b',
  w: '#fff9ec', W: '#ece2c9', x: '#c7b795', y: '#c2862a', Y: '#f2bd48', Z: '#ffe9a3', u: '#2f6c96', U: '#55b5c8', V: '#b9ecec',
  f: '#e8702a', F: '#ffbd3d', i: '#3d4450', I: '#66707d', J: '#9aa5b1', n: '#7d5236', m: '#a9744a',
  q: '#2a3f86', Q: '#4472d3', B: '#8ab4f4', v: '#4d3884', P: '#7c5cc4', L: '#b9a0f0', g: '#b5487a', G: '#f094b8',
  K: '#241c2c', N: '#3d2a1e', S: '#f4d3a6', O: '#ff5d2c', C: '#e4f6fb', T: '#2f9485', M: '#d84a94', A: '#74b9e0',
};

/** Ramps, dark to light, for the shading helpers: ball('wood') is the same as ball('1234'). */
export const RAMPS = {
  wood: '1234', fur: '234S', sand: '34S', stone: '5678', iron: 'iIJ', slate: 'KiIJ', leaf: 'abcde', red: 'rRs', gold: 'yYZ',
  water: 'uUV', ice: 'AVCw', blue: 'qQB', purple: 'vPL', pink: 'gG', fire: 'rOfFZ', earth: 'Nnm', snow: 'JVCw', cream: 'xWw', night: 'Kvi',
};
const ramp = (r) => [...(RAMPS[r] ?? r)];

/** The 4 x 4 ordered dither pattern, 0 to 1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const hash = (x, y, seed = 0) => { let h = (seed ^ Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

/**
 * A canvas `w` by `h`. '.' is nothing. Shapes take a letter, and `only` (a string or list of
 * letters) limits them to pixels that already hold one of those letters. Every call returns
 * the canvas, so calls chain.
 */
export const canvas = (w, h) => {
  const g = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  const get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? g[y][x] : '.');
  const put = (x, y, ch, only) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h && (!only || only.includes(g[y][x]))) g[y][x] = ch; };
  const each = (fn) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) fn(x, y, g[y][x]); };
  const c = {
    w, h, get,
    /** One pixel, or several: S('R', 3,4, 5,6). */
    S: (ch, ...xy) => { for (let i = 0; i < xy.length; i += 2) put(xy[i], xy[i + 1], ch); return c; },
    /** A filled rectangle, corners included. */
    R: (x0, y0, x1, y1, ch, only) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, ch, only); return c; },
    /** A filled ellipse: centre and radii. */
    E: (cx, cy, rx, ry, ch, only) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(x, y, ch, only); return c; },
    /** A line `t` pixels thick. */
    L: (x0, y0, x1, y1, ch, t = 1, only) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) put(x + a - (t - 1) / 2, y + b - (t - 1) / 2, ch, only); } return c; },
    /** A filled polygon: P([[x, y], ...], letter). */
    P: (pts, ch, only) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y + 0.01 !== yj > y + 0.01 && x + 0.01 < ((xj - xi) * (y + 0.01 - yi)) / (yj - yi) + xi) inside = !inside; } if (inside) put(x, y, ch, only); } return c; },
    /** A star with `n` points. */
    star: (cx, cy, r1, r2, n, ch) => c.P(Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2; const r = i % 2 ? r2 : r1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }), ch),
    /** Part of an ellipse's outline, from angle a0 to a1 (radians, 0 is east, clockwise on screen), `t` thick. */
    arc: (cx, cy, rx, ry, a0, a1, ch, t = 1, only) => { const n = Math.ceil(Math.max(rx, ry) * Math.abs(a1 - a0) * 2) + 2; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; for (let k = 0; k < t; k++) put(cx + Math.cos(a) * (rx - k), cy + Math.sin(a) * (ry - k), ch, only); } return c; },
    /**
     * A shaded ball or egg: a ramp (a name from RAMPS or letters dark to light), lit from the
     * top left. Use it for heads, bodies, boulders, bushes, fruit, anything round.
     * `dither: true` blends the bands where the ball is big enough (8 pixels or more across).
     */
    ball: (cx, cy, rx, ry, r, { only, dither = false } = {}) => {
      const tones = ramp(r);
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        // Bright toward the top left, falling off toward the far rim.
        const light = 0.5 - (nx * 0.55 + ny * 0.7) * 0.62 - (nx * nx + ny * ny) * 0.12 + (dither ? (bayer(x, y) - 0.5) * 0.22 : 0);
        put(x, y, tones[Math.max(0, Math.min(tones.length - 1, Math.floor(light * tones.length)))], only);
      }
      return c;
    },
    /** A rectangle shaded as an upright cylinder (a trunk, a column, a barrel): dark at the right edge, a highlight left of the middle. */
    cyl: (x0, y0, x1, y1, r, only) => {
      const tones = ramp(r);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = x1 === x0 ? 0.3 : (x - x0) / (x1 - x0);
        const light = 1 - Math.abs(t - 0.3) * 1.45;
        put(x, y, tones[Math.max(0, Math.min(tones.length - 1, Math.floor(light * tones.length)))], only);
      }
      return c;
    },
    /** A rectangle filled with a ramp in bands: 'v' light at the top to dark at the bottom, 'h' light at the left to dark at the right. `dither` blends them. */
    grad: (x0, y0, x1, y1, r, dir = 'v', { only, dither = false } = {}) => {
      const tones = ramp(r);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = dir === 'v' ? (y - y0) / Math.max(1, y1 - y0) : (x - x0) / Math.max(1, x1 - x0);
        const light = 1 - t + (dither ? (bayer(x, y) - 0.5) / tones.length : 0);
        put(x, y, tones[Math.max(0, Math.min(tones.length - 1, Math.floor(light * tones.length * 0.999)))], only);
      }
      return c;
    },
    /**
     * Lights every area drawn in `base`: its top and left edges turn to `hi`, its bottom and
     * right edges to `lo`. The quickest way to give a flat shape some volume. Call it after
     * the shape is drawn and before details go on top.
     */
    bevel: (base, hi, lo) => {
      const change = [];
      each((x, y, ch) => {
        if (ch !== base) return;
        const open = (dx, dy) => get(x + dx, y + dy) !== base && get(x + dx, y + dy) !== hi && get(x + dx, y + dy) !== lo;
        const lit = open(0, -1) || open(-1, 0);
        const dark = open(0, 1) || open(1, 0);
        if (lit && !dark && hi) change.push([x, y, hi]);
        else if (dark && !lit && lo) change.push([x, y, lo]);
      });
      for (const [x, y, ch] of change) g[y][x] = ch;
      return c;
    },
    /** Darkens the underside of everything drawn in `from` to `to`. */
    under: (from, to) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === from && get(x, y + 1) === '.') g[y][x] = to; return c; },
    /** Scatters `ch` over pixels that hold one of `only`, about one in `every`: fur, speckled stone, leaves, snow. The same every run. */
    speckle: (ch, only, every = 5, seed = 1) => { each((x, y, cur) => { if (only.includes(cur) && hash(x, y, seed) % every === 0) g[y][x] = ch; }); return c; },
    /** Swaps one letter for another everywhere, or only inside a rectangle. */
    swap: (from, to, x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (get(x, y) === from) g[y][x] = to; return c; },
    /** Copies the left half onto the right, mirrored: draw half of a symmetric thing and call this. */
    mirror: () => { for (let y = 0; y < h; y++) for (let x = 0; x < Math.floor(w / 2); x++) g[y][w - 1 - x] = g[y][x]; return c; },
    /** Flips the whole drawing left to right. */
    flip: () => { for (let y = 0; y < h; y++) g[y].reverse(); return c; },
    /** Pastes finished rows (from another canvas's rows()) with their corner at x, y. */
    paste: (rows, x, y) => { rows.forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') put(x + k, y + r, ch); })); return c; },
    /** A dark line round everything, the way every sprite in the game is drawn. */
    outline: (ch = 'o') => { const add = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(x + dx, y + dy) !== '.')) add.push([x, y]); for (const [x, y] of add) g[y][x] = ch; return c; },
    /** The grid as it is, untrimmed (for frames()). */
    grid: () => g.map((r) => r.join('')),
    /** The finished sprite: outlined, with empty rows and columns cut away. `outline: false` leaves it without one (for flat marks on the ground, like tracks). */
    rows: ({ outline = true } = {}) => {
      if (outline) c.outline();
      return trim([g.map((r) => r.join(''))])[0];
    },
  };
  return c;
};

/** Cuts the empty rows and columns that every one of these grids has in common, so they stay the same size. */
const trim = (grids) => {
  const height = grids[0].length;
  const width = grids[0][0].length;
  const used = (x, y) => grids.some((g) => g[y][x] !== '.');
  let [x0, y0, x1, y1] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (used(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return grids;
  return grids.map((g) => g.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1)));
};

/**
 * Two or more drawings of one thing (it moves: the game shows them turn and turn about),
 * outlined and trimmed TOGETHER so they are the same size. Give canvases of the same size:
 * const [a, b] = frames(c1, c2).
 */
export const frames = (...canvases) => trim(canvases.map((c) => { c.outline(); return c.grid(); }));
/** The same without an outline: for water, smoke and light, which have none. */
export const still = (...canvases) => trim(canvases.map((c) => c.grid()));

const hex = (col) => [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];

/** A PNG from RGB bytes. */
const png = (file, W, H, px) => {
  const crcT = Array.from({ length: 256 }, (_, n) => { let v = n; for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1; return v >>> 0; });
  const crc = (buf) => { let v = 0xffffffff; for (const b of buf) v = crcT[(v ^ b) & 255] ^ (v >>> 8); return (v ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};

/**
 * Writes a PNG of sprites side by side, `S` times life size, `per` to a row, on a checker
 * of two ground colours (grass and sand unless `ground` gives others, e.g. snow).
 */
export const sheet = (file, sprites, S = 6, per = 13, ground = ['#8fc356', '#f2dc9c']) => {
  const list = Object.values(sprites);
  const cw = Math.max(...list.map((r) => r[0].length)) + 3;
  const chh = Math.max(...list.map((r) => r.length)) + 3;
  const W = Math.min(per, list.length) * cw * S;
  const H = Math.ceil(list.length / per) * chh * S;
  const px = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cell = Math.floor(x / (cw * S)) + Math.floor(y / (chh * S)); const [r, g, b] = hex(ground[cell % 2]); const i = (y * W + x) * 3; px[i] = r; px[i + 1] = g; px[i + 2] = b; }
  list.forEach((rows, n) => {
    const ox = (n % per) * cw + Math.floor((cw - rows[0].length) / 2);
    const oy = Math.floor(n / per) * chh + chh - 1 - rows.length;
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; const [r, g, b] = hex(PAL[ch] ?? '#ff00ff'); for (let a = 0; a < S; a++) for (let b2 = 0; b2 < S; b2++) { const i = (((oy + y) * S + a) * W + (ox + x) * S + b2) * 3; px[i] = r; px[i + 1] = g; px[i + 2] = b; } }));
  });
  png(file, W, H, px);
};

/** The TypeScript for a file of sprites: one constant each, and a record of them by kind. */
export const source = (comment, record, sprites) => {
  let ts = `import type { Sprite } from '../sprites.ts';\n\n/*\n${comment.split('\n').map((l) => ` * ${l}`).join('\n')}\n */\n`;
  for (const [k, rows] of Object.entries(sprites)) ts += `\nconst ${k.toUpperCase()}: Sprite = [\n${rows.map((r) => `  '${r}',`).join('\n')}\n];\n`;
  return ts + `\nexport const ${record} = { ${Object.keys(sprites).map((k) => `${k}: ${k.toUpperCase()}`).join(', ')} } satisfies Record<string, Sprite>;\n`;
};

/** Checks finished rows the way the game's tests do, and returns what is wrong with them (nothing, if they are fine). */
export const faults = (name, rows, { maxW = 20, maxH = 24, minW = 1 } = {}) => {
  const out = [];
  const width = rows[0]?.length ?? 0;
  if (rows.length === 0 || width === 0) return [`${name}: empty`];
  if (width > maxW || width < minW || rows.length > maxH) out.push(`${name}: ${width} x ${rows.length}, wanted ${minW} to ${maxW} wide and at most ${maxH} tall`);
  rows.forEach((row, r) => {
    if (row.length !== width) out.push(`${name}: row ${r} is ${row.length} wide, not ${width}`);
    for (const ch of row) if (ch !== '.' && !(ch in PAL)) out.push(`${name}: row ${r} uses "${ch}", which is not in the palette`);
  });
  if (!/[^.]/.test(rows[rows.length - 1])) out.push(`${name}: floats (its last row is empty)`);
  return [...new Set(out)];
};
