// Draws the five giants as pixel sprites (rows of palette letters, like every other sprite in
// the game), writes them to src/client/curios/giants.ts and a preview PNG to look at.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const PAL = { o: '#3a2832', 1: '#5b3a29', 2: '#8b5a35', 3: '#b9844c', 4: '#dcae70', 5: '#62606b', 6: '#908e98', 7: '#bdbbbd', 8: '#e4e2da', a: '#244e3a', b: '#36763f', c: '#55a046', d: '#86c955', e: '#bfe777', r: '#8c2a2c', R: '#cc4336', s: '#ee7a5b', w: '#fff9ec', W: '#ece2c9', x: '#c7b795', y: '#c2862a', Y: '#f2bd48', Z: '#ffe9a3', u: '#2f6c96', U: '#55b5c8', V: '#b9ecec', f: '#e8702a', F: '#ffbd3d', i: '#3d4450', I: '#66707d', J: '#9aa5b1', n: '#7d5236', m: '#a9744a' };

const canvas = (w, h) => {
  const g = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  const set = (x, y, ch) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = ch; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? g[y][x] : '.');
  const api = {
    w, h, g, set, get,
    rect: (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, ch); },
    ell: (cx, cy, rx, ry, ch, only) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!only || only.includes(get(x, y)))) set(x, y, ch); },
    line: (x0, y0, x1, y1, ch, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) set(x + a - (t - 1) / 2, y + b - (t - 1) / 2, ch); } },
    poly: (pts, ch, only) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; } if (inside && (!only || only.includes(get(x, y)))) set(x, y, ch); } },
    // A dark line round everything, the way every sprite in the game is drawn.
    outline: () => { const add = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(x + dx, y + dy) !== '.' )) add.push([x, y]); for (const [x, y] of add) g[y][x] = 'o'; },
    rows: () => { let rows = g.map((r) => r.join('')); while (rows.length && /^\.+$/.test(rows[0])) rows.shift(); while (rows.length && !/[^.]/.test(rows[rows.length - 1])) rows.pop(); return rows; },
  };
  return api;
};

// ---- dinosaur bones: a skeleton lying where it fell, skull to the west on the ground ----
const dino = () => {
  const c = canvas(48, 30);
  // spine, rising from the neck and falling to the tail
  const spine = [[11, 19], [15, 12], [22, 8], [30, 8], [37, 12], [42, 19], [46, 25]];
  for (let i = 0; i < spine.length - 1; i++) c.line(...spine[i], ...spine[i + 1], 'W', 2);
  for (let i = 0; i < spine.length - 1; i++) c.line(spine[i][0], spine[i][1] - 1, spine[i + 1][0], spine[i + 1][1] - 1, 'w', 1);
  // knobs of the backbone
  for (const [x, y] of [[18, 9], [22, 7], [26, 6], [30, 7], [34, 9]]) c.rect(x, y - 1, x + 1, y, 'w');
  // ribs
  for (let k = 0; k < 6; k++) { const x = 18 + k * 3; const top = k < 1 || k > 4 ? 11 : 9; c.line(x, top, x - 2, 23 - Math.abs(k - 2.5), 'W', 1); c.set(x - 2, 23 - Math.abs(k - 2.5), 'x'); }
  // hips and legs
  c.ell(36, 13, 3, 2, 'W');
  c.line(36, 14, 39, 22, 'W', 2); c.line(39, 22, 36, 27, 'W', 2); c.rect(33, 27, 37, 28, 'W');
  c.line(17, 12, 15, 21, 'W', 2); c.line(15, 21, 17, 27, 'W', 2); c.rect(15, 27, 19, 28, 'W');
  // skull on the ground, jaws open, looking west
  c.ell(7, 20, 6.5, 4, 'W'); c.ell(4, 19, 3.5, 2.5, 'W');
  c.ell(6, 18.5, 5, 2, 'w', ['W']);
  c.rect(7, 19, 9, 21, 'o'); c.set(8, 20, '1');
  c.rect(1, 20, 2, 20, 'o');
  c.line(2, 26, 11, 25, 'W', 2); c.line(2, 27, 10, 27, 'x', 1);
  for (let x = 2; x <= 9; x += 2) { c.set(x, 23, 'w'); c.set(x, 24, 'w'); }
  // shade under the bones
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (c.get(x, y) === 'W' && c.get(x, y + 1) === '.') c.set(x, y, 'x');
  c.outline();
  return c.rows();
};

// ---- volcano: a smoking cone with lava running down it ----
const volcano = () => {
  const c = canvas(48, 44);
  c.poly([[2, 43], [17, 14], [31, 14], [46, 43]], '5');
  c.poly([[2, 43], [17, 14], [22, 14], [13, 43]], '6', ['5']);
  c.poly([[36, 43], [28, 14], [31, 14], [46, 43]], 'i', ['5']);
  // ridges
  c.line(20, 20, 16, 34, 'I'); c.line(27, 24, 30, 40, 'i'); c.line(12, 30, 9, 40, '7');
  // crater and what comes out of it
  c.ell(24, 14, 7, 2.5, 'r'); c.ell(24, 14, 5, 1.5, 'f'); c.ell(24, 14, 3, 1, 'F');
  const flow = (pts, wide) => { for (let i = 0; i < pts.length - 1; i++) c.line(...pts[i], ...pts[i + 1], 'R', wide); for (let i = 0; i < pts.length - 1; i++) c.line(...pts[i], ...pts[i + 1], 'f', Math.max(1, wide - 1)); for (let i = 0; i < pts.length - 1; i++) c.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 'F', 1); };
  flow([[23, 15], [21, 22], [23, 29], [20, 36], [21, 42]], 3);
  flow([[27, 15], [31, 23], [30, 30], [34, 37]], 2);
  flow([[19, 15], [15, 22], [14, 27]], 2);
  c.ell(21, 42, 4, 1.5, 'f'); c.ell(21, 42, 2, 1, 'F');
  // smoke
  c.ell(23, 8, 4, 3, '7'); c.ell(28, 5, 4, 3, '8'); c.ell(20, 4, 3, 2.5, '8'); c.ell(26, 9, 3, 2, '8'); c.ell(31, 2, 2.5, 2, '7');
  c.outline();
  return c.rows();
};

// ---- castle ruin: two towers, a broken wall between them, a gate in the middle ----
const castle = () => {
  const c = canvas(48, 42);
  // wall
  c.rect(10, 20, 37, 40, '6');
  c.rect(10, 20, 37, 22, '7');
  for (let x = 10; x <= 36; x += 4) c.rect(x, 17, x + 1, 19, '7');
  // the wall has fallen in on the east side
  c.poly([[28, 16], [38, 16], [38, 27], [33, 24], [31, 20]], '.');
  // towers
  c.rect(2, 8, 12, 40, '7'); c.rect(2, 8, 4, 40, '8'); c.rect(10, 8, 12, 40, '6');
  c.rect(35, 14, 45, 40, '7'); c.rect(35, 14, 37, 40, '8'); c.rect(43, 14, 45, 40, '6');
  for (const x of [2, 6, 10]) c.rect(x, 5, x + 2, 7, '7');
  for (const x of [35, 43]) c.rect(x, 11, x + 2, 13, '7');
  c.poly([[38, 14], [42, 14], [42, 10]], '7');
  // stones
  for (const [x, y] of [[14, 26], [20, 30], [26, 26], [15, 34], [29, 34], [5, 18], [7, 28], [39, 24], [41, 33], [6, 36]]) c.rect(x, y, x + 2, y, '5');
  // gate, windows, a flag still flying
  c.rect(20, 29, 27, 40, 'o'); c.ell(23.5, 29, 4, 4, 'o'); c.rect(21, 32, 26, 40, '1'); c.ell(23.5, 31, 3, 3, '1', ['o']);
  for (let x = 22; x <= 25; x += 3) c.line(x, 30, x, 40, 'o');
  c.rect(6, 13, 7, 16, 'o'); c.rect(39, 18, 40, 21, 'o'); c.rect(6, 23, 7, 25, 'o');
  c.line(7, 0, 7, 5, '1'); c.poly([[8, 0], [14, 2], [8, 4]], 'R'); c.set(9, 1, 's'); c.set(10, 2, 's');
  // moss and rubble
  for (const [x, y] of [[11, 39], [12, 40], [34, 40], [30, 39], [3, 40], [44, 40]]) c.set(x, y, 'c');
  c.rect(29, 38, 32, 40, '6'); c.rect(31, 36, 33, 37, '7');
  c.outline();
  return c.rows();
};

// ---- galleon: a big ship aground, bow to the east, one mast still up ----
const galleon = () => {
  const c = canvas(48, 44);
  // hull, heeled over a little
  c.poly([[2, 26], [40, 28], [47, 24], [42, 40], [8, 41], [3, 34]], '2');
  c.poly([[2, 26], [40, 28], [47, 24], [45, 29], [4, 29]], '3', ['2']);
  c.poly([[5, 37], [43, 36], [42, 40], [8, 41]], '1', ['2']);
  for (let y = 31; y <= 35; y += 2) c.line(5, y, 43, y - 1, '1');
  // stern castle, with windows
  c.poly([[2, 18], [13, 19], [13, 27], [2, 26]], '2'); c.rect(2, 18, 13, 19, '3');
  c.rect(4, 21, 5, 23, 'Y'); c.rect(8, 21, 9, 23, 'Y');
  // a hole stove in the side
  c.ell(27, 34, 4, 3, 'o'); c.ell(28, 34, 2.5, 2, '1');
  // gun ports
  for (const x of [15, 21, 36]) c.rect(x, 31, x + 1, 32, 'o');
  // mast, yard and a torn sail
  c.line(24, 2, 23, 28, '1', 2); c.line(13, 8, 35, 9, '1', 2);
  c.poly([[14, 10], [34, 11], [32, 22], [27, 19], [22, 24], [16, 20]], 'W');
  c.poly([[14, 10], [34, 11], [33, 13], [15, 12]], 'w', ['W']);
  c.poly([[26, 15], [32, 16], [32, 22], [27, 19]], 'x', ['W']);
  c.line(24, 2, 24, 1, '1'); c.poly([[25, 0], [31, 2], [25, 4]], 'R');
  // bowsprit
  c.line(45, 25, 47, 19, '1', 2);
  // a second mast, snapped off
  c.line(38, 18, 38, 27, '1', 2); c.set(37, 17, '2'); c.set(39, 18, '2');
  c.outline();
  return c.rows();
};

// ---- great oak: a tree as wide as a house, with a door in the trunk ----
const oak = () => {
  const c = canvas(48, 48);
  // trunk and roots
  c.poly([[17, 46], [20, 26], [28, 26], [31, 46]], '2');
  c.poly([[17, 46], [20, 26], [22, 26], [20, 46]], '3', ['2']);
  c.poly([[28, 46], [27, 26], [28, 26], [31, 46]], '1', ['2']);
  c.poly([[12, 47], [18, 41], [18, 47]], '2'); c.poly([[36, 47], [30, 41], [30, 47]], '1');
  c.line(22, 30, 23, 38, '1'); c.line(26, 28, 25, 34, '1');
  // a small round door
  c.ell(24, 43, 2.5, 3.5, 'o'); c.ell(24, 43.5, 1.5, 2.5, 'R'); c.set(25, 44, 'Y');
  // canopy: dark underneath, lighter on top
  for (const [x, y, rx, ry] of [[24, 18, 21, 11], [10, 21, 8, 7], [38, 21, 8, 7], [24, 9, 13, 8], [15, 12, 9, 7], [33, 12, 9, 7]]) c.ell(x, y, rx, ry, 'b');
  for (const [x, y, rx, ry] of [[24, 15, 19, 9], [10, 19, 6, 5], [38, 19, 6, 5], [24, 8, 11, 6], [15, 11, 7, 5], [33, 11, 7, 5]]) c.ell(x, y, rx, ry, 'c', ['b']);
  for (const [x, y, rx, ry] of [[20, 8, 8, 4], [12, 13, 5, 3], [30, 11, 6, 3], [22, 16, 6, 3], [36, 17, 4, 2.5]]) c.ell(x, y, rx, ry, 'd', ['c']);
  for (const [x, y] of [[18, 6], [20, 7], [11, 12], [29, 10], [21, 15], [35, 16], [24, 5]]) c.rect(x, y, x + 1, y, 'e');
  // shadowed gaps between the boughs
  for (const [x, y] of [[16, 22], [31, 23], [24, 24], [8, 24], [40, 24], [20, 20], [28, 19]]) c.rect(x, y, x + 1, y + 1, 'a');
  c.outline();
  return c.rows();
};

const sprites = { dino: dino(), volcano: volcano(), keep: castle(), galleon: galleon(), oak: oak() };

// ---- the file ----
const names = { dino: 'DINO', volcano: 'VOLCANO', keep: 'CASTLE', galleon: 'GALLEON', oak: 'OAK' };
let ts = `import type { Sprite } from '../sprites.ts';

/*
 * The giants: things that take up three squares by two, so they are drawn three cells
 * wide (48 pixels) and stand on the middle square of their bottom row. Drawn by
 * scratch code and pasted in, in the same letters as every other sprite.
 */
`;
for (const [k, rows] of Object.entries(sprites)) ts += `\nconst ${names[k]}: Sprite = [\n${rows.map((r) => `  '${r}',`).join('\n')}\n];\n`;
ts += `\nexport const GIANT_SPRITES = { ${Object.entries(names).map(([k, n]) => `${k}: ${n}`).join(', ')} } satisfies Record<string, Sprite>;\n`;
if (process.argv[2]) writeFileSync(process.argv[2] + '/src/client/curios/giants.ts', ts);

// ---- a preview PNG: each sprite on grass, four times life size ----
const S = 5;
const pad = 4;
const W = Object.values(sprites).reduce((s, r) => s + r[0].length + pad, pad) * S;
const Hh = (Math.max(...Object.values(sprites).map((r) => r.length)) + pad * 2) * S;
const px = Buffer.alloc(W * Hh * 3);
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
for (let i = 0; i < W * Hh; i++) { const [r, g, b] = hex(i % W < W / 2 ? '#8fc356' : '#f2dc9c'); px[i * 3] = r; px[i * 3 + 1] = g; px[i * 3 + 2] = b; }
let ox = pad;
for (const rows of Object.values(sprites)) {
  const oy = Hh / S - pad - rows.length;
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; const [r, g, b] = hex(PAL[ch] ?? '#ff00ff'); for (let a = 0; a < S; a++) for (let b2 = 0; b2 < S; b2++) { const i = ((oy + y) * S + a) * W + (ox + x) * S + b2; px[i * 3] = r; px[i * 3 + 1] = g; px[i * 3 + 2] = b; } }));
  ox += rows[0].length + pad;
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(Hh, 4); ihdr[8] = 8; ihdr[9] = 2;
const raw = Buffer.alloc((W * 3 + 1) * Hh);
for (let y = 0; y < Hh; y++) px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
writeFileSync(process.argv[3] ?? 'giants.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(Object.entries(sprites).map(([k, r]) => `${k} ${r[0].length}x${r.length}`).join(', '));
