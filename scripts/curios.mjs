// A sheet of the sprites in one file, enlarged, without a browser: for looking at art while drawing it.
//   node scripts/curios.mjs src/client/curios/shore.ts            -> recordings/look/curios-shore.png
//   node scripts/curios.mjs src/client/curios/shore.ts boat flag  -> only those
// Each sprite is shown four ways: on grass, on sand, as its ink drawing on the chart's
// paper, and facing the other way in blue paint (what a tinted, flipped one looks like).
// It also checks every sprite: rows of one width, known colours, and small enough to stand on a cell.
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { PAL, INKED, LETTERS, DIGITS, TINTS, flipped } = await import(pathToFileURL(join(root, 'src/client/sprites.ts')).href);

const file = process.argv[2];
if (!file) {
  console.log('usage: node scripts/curios.mjs <file.ts> [names...]');
  process.exit(1);
}
const only = process.argv.slice(3);
const mod = await import(`${pathToFileURL(resolve(file)).href}?t=${Date.now()}`);

const isSprite = (v) => Array.isArray(v) && v.length > 0 && v.every((r) => typeof r === 'string');
const sprites = [];
for (const [exportName, value] of Object.entries(mod)) {
  if (isSprite(value)) sprites.push([exportName, value]);
  else if (value && typeof value === 'object') {
    for (const [name, sprite] of Object.entries(value)) {
      if (isSprite(sprite)) sprites.push([exportName.endsWith('_ALT') ? `${name}2` : name, sprite]);
      else if (Array.isArray(sprite)) sprite.forEach((s, i) => isSprite(s) && sprites.push([`${name}${i + 2}`, s]));
    }
  }
}
const shown = only.length > 0 ? sprites.filter(([name]) => only.includes(name)) : sprites;

// ---- checks ----
const MAX_W = 18;
const MAX_H = 22;
let problems = 0;
for (const [name, sprite] of shown) {
  const w = sprite[0].length;
  sprite.forEach((row, r) => {
    if (row.length !== w) {
      console.log(`!! ${name}: row ${r} is ${row.length} wide, row 0 is ${w}`);
      problems++;
    }
    for (const ch of row) {
      if (ch !== '.' && !(ch in PAL)) {
        console.log(`!! ${name}: row ${r} uses unknown colour "${ch}"`);
        problems++;
      }
    }
  });
  if (w > MAX_W || sprite.length > MAX_H) {
    console.log(`!! ${name}: ${w} x ${sprite.length} is bigger than ${MAX_W} x ${MAX_H}`);
    problems++;
  }
  const last = sprite[sprite.length - 1];
  if (!/[^.]/.test(last)) {
    console.log(`!! ${name}: the last row is empty, so it would float above the ground`);
    problems++;
  }
}

// ---- the sheet ----
const S = 5;
const PANEL_W = MAX_W + 4;
const PANEL_H = MAX_H + 4;
const PANELS = 4;
const PER_ROW = 2;
const LABEL = 14;
const cellW = PANEL_W * PANELS * S + 10;
const cellH = PANEL_H * S + LABEL + 8;
const rows = Math.ceil(shown.length / PER_ROW);
const W = cellW * PER_ROW + 10;
const H = cellH * rows + 10;
const px = new Uint8Array(W * H * 4);

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const rect = (x, y, w, h, colour) => {
  const [r, g, b] = hex(colour);
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++) {
    for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) {
      const i = (yy * W + xx) * 4;
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      px[i + 3] = 255;
    }
  }
};
const draw = (sprite, x, y, swap) => {
  sprite.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const colour = swap?.[ch] ?? PAL[ch];
      if (colour) rect(x + c * S, y + r * S, S, S, colour);
    }
  });
};
const text = (label, x, y, colour) => {
  let at = x;
  for (const ch of label.toUpperCase()) {
    const g = LETTERS[ch] ?? DIGITS[ch];
    if (!g) {
      at += 8;
      continue;
    }
    for (let r = 0; r < 5; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === '#') rect(at + c * 2, y + r * 2, 2, 2, colour);
    at += (g[0].length + 1) * 2;
  }
};

rect(0, 0, W, H, '#1f3533');
shown.forEach(([name, sprite], i) => {
  const x0 = 10 + (i % PER_ROW) * cellW;
  const y0 = 10 + Math.floor(i / PER_ROW) * cellH;
  const w = sprite[0].length;
  const grounds = ['#8fc356', '#f2dc9c', '#e7d2a0', '#8fc356'];
  const swaps = [undefined, undefined, INKED, TINTS.blue];
  for (let p = 0; p < PANELS; p++) {
    const px0 = x0 + p * PANEL_W * S;
    rect(px0, y0, PANEL_W * S, PANEL_H * S, grounds[p]);
    // The ground line, where the sprite's last row stands.
    rect(px0, y0 + (PANEL_H - 2) * S, PANEL_W * S, 1, '#00000022'.slice(0, 7));
    const art = p === 3 ? flipped(sprite) : sprite;
    draw(art, px0 + Math.floor((PANEL_W - w) / 2) * S, y0 + (PANEL_H - 2 - sprite.length) * S, swaps[p]);
  }
  text(`${name} ${w}x${sprite.length}`, x0, y0 + PANEL_H * S + 3, '#fff3d6');
});

// ---- PNG ----
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body) >>> 0, body.length + 4);
  return out;
};
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
}
const head = Buffer.alloc(13);
head.writeUInt32BE(W, 0);
head.writeUInt32BE(H, 4);
head[8] = 8;
head[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
const outDir = join(root, 'recordings', 'look');
mkdirSync(outDir, { recursive: true });
const out = join(outDir, `curios-${basename(file).replace(/\.ts$/, '')}${only.length > 0 ? '-part' : ''}.png`);
writeFileSync(out, png);
console.log(`${shown.length} sprites, ${problems} problems -> ${out}`);
