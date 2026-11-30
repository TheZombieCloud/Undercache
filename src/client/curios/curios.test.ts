import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANDMARK_KINDS, THINGS, spanOf } from '../../shared/site.ts';
import { PAL } from '../sprites.ts';
import { THING_ALT, THING_SPRITES } from './index.ts';

test('every kind of thing has a drawing that fits the squares it stands on', () => {
  for (const kind of LANDMARK_KINDS) {
    const sprite = THING_SPRITES[kind];
    assert.ok(sprite && sprite.length > 0, `${kind} has no drawing`);
    const width = sprite[0]!.length;
    const span = spanOf(kind);
    // A big thing is as wide as its shape (give or take a tusk) and may stand a square taller than it. A bridge reaches both banks.
    const fits = THINGS[kind].shape ? width > (span.w - 1) * 16 && width <= span.w * 16 + 2 && sprite.length <= span.h * 16 + 18 : kind === 'bridge' ? width <= 28 && sprite.length <= 14 : width <= 20 && sprite.length <= 24;
    assert.ok(fits, `${kind} is ${width} x ${sprite.length}`);
    sprite.forEach((row, r) => {
      assert.equal(row.length, width, `${kind} row ${r} is ${row.length} wide, not ${width}`);
      for (const ch of row) assert.ok(ch === '.' || ch in PAL, `${kind} row ${r} uses unknown colour "${ch}"`);
    });
    // It stands on its last row.
    assert.match(sprite[sprite.length - 1]!, /[^.]/, `${kind} floats`);
  }
});

test('a second drawing is the same size as the first', () => {
  for (const [kind, alt] of Object.entries(THING_ALT)) {
    const first = Object.entries(THING_SPRITES).find(([k]) => k === kind)?.[1];
    assert.ok(first, `${kind} moves but has no first drawing`);
    assert.equal(alt.length, first.length, `${kind} changes height`);
    assert.equal(alt[0]!.length, first[0]!.length, `${kind} changes width`);
  }
});

test('a thing that comes in colours is painted with the three reds, which are what gets swapped', () => {
  for (const kind of LANDMARK_KINDS) {
    if (!THINGS[kind].tints) continue;
    const paint = THING_SPRITES[kind].join('');
    assert.ok(/[rRs]/.test(paint), `${kind} has no paint on it`);
  }
});
