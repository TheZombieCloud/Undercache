import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_SPRITES, DIGITS, GRASS_BITS, LETTERS, PAL, SAND_BITS } from './sprites.ts';

// Keys that are given a colour where the sprite is drawn, not in the palette.
const LOCAL = new Set(['h', 'l', 'p', 'k']);

test('every sprite is a rectangle drawn only with known colours', () => {
  const all = { ...ALL_SPRITES, ...Object.fromEntries([...GRASS_BITS, ...SAND_BITS].map((s, i) => [`bit${i}`, s])) };
  for (const [name, sprite] of Object.entries(all)) {
    const width = sprite[0]!.length;
    sprite.forEach((row, r) => {
      assert.equal(row.length, width, `${name} row ${r} is ${row.length} wide, not ${width}`);
      for (const ch of row) assert.ok(ch === '.' || ch in PAL || LOCAL.has(ch), `${name} row ${r} uses unknown colour "${ch}"`);
    });
  }
});

test('digits and letters are five rows of equal width', () => {
  for (const [name, glyph] of Object.entries({ ...DIGITS, ...LETTERS })) {
    assert.equal(glyph.length, 5, name);
    assert.ok(glyph.every((row) => row.length === glyph[0]!.length), name);
  }
});
