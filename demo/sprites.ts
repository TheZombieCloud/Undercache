// A sheet of every hand-drawn sprite, enlarged, in colour and as its ink drawing.
// For looking at the art on its own: npm run demo, then node scripts/sheet.mjs.
// With ?keeps it shows only the keepsakes, big, on the game's parchment, with their names.
// With ?things it shows the 72 things that can stand on an island, each in colour and as the chart draws it under the fog.
import { THING_ALT, THING_SPRITES, fogged } from '../src/client/curios';
import { ALL_SPRITES, INKED, KEEPSAKE_SPRITES, drawSprite, widthOf } from '../src/client/sprites';
import { KEEPSAKES } from '../src/shared/keepsakes';
import { LANDMARK_KINDS, THINGS } from '../src/shared/site';

const SCALE = 6;
const root = document.getElementById('root');
if (root && location.search.includes('keeps')) {
  const BIG = 8;
  root.style.cssText = 'display:grid;grid-template-columns:repeat(6,150px);gap:10px;padding:14px;background:#ecdcb0;font:13px system-ui;color:#2b2118;height:auto';
  document.documentElement.style.height = 'auto';
  document.body.style.cssText = 'height:auto;overflow:auto;background:#ecdcb0';
  for (const k of KEEPSAKES) {
    const sprite = KEEPSAKE_SPRITES[k.id];
    const canvas = document.createElement('canvas');
    canvas.width = widthOf(sprite);
    canvas.height = sprite.length;
    canvas.style.cssText = `width:${canvas.width * BIG}px;height:${canvas.height * BIG}px;image-rendering:pixelated;display:block;margin:0 auto 6px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    drawSprite(ctx, sprite, 0, 0);
    const box = document.createElement('div');
    box.style.cssText = 'background:#f8edcb;padding:12px 6px 8px;text-align:center;min-height:150px;display:flex;flex-direction:column;justify-content:flex-end';
    box.append(canvas, `${k.name} (${k.rarity})`);
    root.append(box);
  }
} else if (root && location.search.includes('things')) {
  const BIG = 4;
  const W = 20;
  const H = 23;
  root.style.cssText = 'display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;padding:14px;background:#ecdcb0;font:13px system-ui;color:#2b2118;height:auto';
  document.documentElement.style.height = 'auto';
  document.body.style.cssText = 'height:auto;overflow:auto;background:#ecdcb0';
  for (const kind of LANDMARK_KINDS) {
    const sprite = THING_SPRITES[kind];
    const canvas = document.createElement('canvas');
    canvas.width = W * 2;
    canvas.height = H;
    canvas.style.cssText = `width:${W * 2 * BIG}px;max-width:100%;image-rendering:pixelated;display:block;margin:0 auto 4px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    // In colour on grass, and beside it the ink drawing the old chart shows. Both stand on the same line.
    ctx.fillStyle = '#8fc356';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e7d2a0';
    ctx.fillRect(W, 0, W, H);
    const left = Math.floor((W - widthOf(sprite)) / 2);
    drawSprite(ctx, sprite, left, H - 1 - sprite.length);
    drawSprite(ctx, sprite, W + left, H - 1 - sprite.length, fogged(kind));
    const box = document.createElement('div');
    box.style.cssText = 'background:#f8edcb;padding:6px 4px 6px;text-align:center';
    const notes = [THINGS[kind].tints ? 'in 5 colours' : '', THINGS[kind].points ? 'points east or west' : '', THING_ALT[kind] ? 'moves' : ''].filter(Boolean).join(', ');
    box.append(canvas, THINGS[kind].name);
    if (notes) {
      const small = document.createElement('div');
      small.style.cssText = 'font-size:11px;color:#5f4630';
      small.textContent = notes;
      box.append(small);
    }
    root.append(box);
  }
} else if (root) {
  root.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;padding:14px;background:#1f3533;font:12px system-ui;color:#fff3d6;height:auto';
  document.documentElement.style.height = 'auto';
  document.body.style.cssText = 'height:auto;overflow:auto';
  for (const [name, sprite] of Object.entries({ ...ALL_SPRITES, ...THING_SPRITES })) {
    const w = widthOf(sprite) + 4;
    const h = sprite.length + 4;
    const canvas = document.createElement('canvas');
    canvas.width = w * 3;
    canvas.height = h;
    canvas.style.cssText = `width:${w * 3 * SCALE}px;height:${h * SCALE}px;image-rendering:pixelated;display:block`;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#8fc356';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2dc9c';
    ctx.fillRect(w, 0, w, h);
    ctx.fillStyle = '#e7d2a0';
    ctx.fillRect(w * 2, 0, w, h);
    drawSprite(ctx, sprite, 2, 2);
    drawSprite(ctx, sprite, w + 2, 2);
    drawSprite(ctx, sprite, w * 2 + 2, 2, INKED);
    const box = document.createElement('div');
    box.append(canvas, name);
    root.append(box);
  }
}
