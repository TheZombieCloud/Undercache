// Things of other shapes: long, tall, bent, or with a square left open inside. Sixteen
// pixels to a square. Each is drawn on a canvas as wide as its shape, and stands on the
// bottom row of it, so what is drawn in a band of sixteen rows lies on that row of squares
// (the bottom band is the last fourteen rows: a thing stands two pixels up from the edge of its square).
// Each is drawn a pixel inside its canvas, so the outline has room. draw.mjs says how the art looks.
// Look at them with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs shapes
import { canvas } from './draw.mjs';

const TAU = Math.PI * 2;

/** The 4 x 4 ordered dither that draw.mjs uses, from -0.5 to 0.5. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;

/** The tone of a ramp (letters, dark to light) for a brightness from 0 to 1. `soft` dithers where two tones meet. */
const tone = (ramp, light, x = 0, y = 0, soft = 0) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(light * ramp.length + dither(x, y) * soft)))];

/** The shadow under a ledge: `from` turns to `to` wherever one of `ledge` is within `n` pixels above it. */
const cast = (c, from, to, ledge, n = 1) => {
  const hit = [];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    if (c.get(x, y) !== from) continue;
    for (let k = 1; k <= n; k++) if (ledge.includes(c.get(x, y - k))) { hit.push(x, y); break; }
  }
  return c.S(to, ...hit);
};

/** Swaps each letter of `from` for the letter at the same place in `to`, inside a rectangle: for a band of paint over a shaded form. */
const repaint = (c, from, to, x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = from.indexOf(c.get(x, y)); if (k >= 0 && c.get(x, y) !== '.') c.S(to[k], x, y); }
  return c;
};

/**
 * Lays a finished part (its own canvas, the same size) over the picture. Where it covers what
 * is already there it gets a dark line round it, the way a hand-drawn sprite parts a leg from a body.
 */
const lay = (c, part, crease = 'o') => {
  const g = part.grid();
  const filled = (x, y) => (g[y]?.[x] ?? '.') !== '.';
  if (crease) {
    g.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.' && c.get(x, y) !== '.' && (filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1))) c.S(crease, x, y);
    }));
  }
  return c.paste(g, 0, 0);
};

/** The points along a bent line, every half pixel: for tails, necks and snakes. */
const along = (pts) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
};

/** A round limb along a bent line, `r0` thick at its start and `r1` at its end, lit from the top left: [dark, middle, light]. */
const limb = (c, pts, r0, r1, [lo, mid, hi]) => {
  const steps = along(pts);
  const at = (k) => r0 + ((r1 - r0) * k) / Math.max(1, steps.length - 1);
  steps.forEach(([x, y], k) => c.E(x, y, at(k), at(k), mid));
  steps.forEach(([x, y], k) => c.E(x + at(k) * 0.4, y + at(k) * 0.45, at(k) * 0.55, at(k) * 0.55, lo, [mid]));
  steps.forEach(([x, y], k) => c.E(x - at(k) * 0.35, y - at(k) * 0.45, at(k) * 0.5, at(k) * 0.5, hi, [mid]));
  return c;
};

/** The first filled row of a column, from the top. */
const topOf = (c, x) => { let y = 0; while (y < c.h && c.get(x, y) === '.') y++; return y; };

export const SHAPES = {
  // 2 x 1, head to the west: a crocodile with its jaws wide open
  croc: () => {
    const [W, H] = [32, 22];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    const hide = ['a', 'b', 'c'];
    // the tail: thick at the rump, raised to a point at the east end
    limb(c, [[21, 14], [26, 15.5], [29.3, 12], [29.8, 7.5]], 4, 1, hide);
    // the body, with a pale belly
    lay(c, part().ball(16, 13.5, 8, 5.5, 'abcd'), null);
    c.E(15.5, 19.5, 7, 2.8, 'e', 'abcd');
    // legs splayed out, with pale claws
    const legs = part();
    limb(legs, [[11, 15], [9.5, 19]], 2.2, 1.8, hide).R(6, 19, 10, 20, 'b').S('w', 6, 20, 8, 20).S('a', 10, 20);
    limb(legs, [[21, 15], [22.5, 19]], 2.4, 1.8, hide).R(21, 19, 26, 20, 'b').S('w', 24, 20, 26, 20).S('a', 21, 20);
    lay(c, legs);
    // the head, in its own part: first the red mouth and the tongue
    const head = part();
    head.P([[13, 13], [3, 9.5], [3, 16.5]], 'r').P([[12, 13.5], [6, 13], [6, 15.5]], 'G');
    // the lower jaw
    head.P([[13, 13], [14, 18.5], [3, 18.5], [1, 17.5], [2, 16]], 'b').L(3, 18, 13, 18, 'a');
    // the skull and the long upper jaw, raised: a bump for the eye, a bump for the nostril
    head.P([[13, 5.5], [13, 13], [1, 9], [1, 6.5], [2.5, 5], [6, 6.5], [8, 6], [10, 3.5], [12.5, 4]], 'c');
    head.L(2, 5, 6, 6, 'd').L(6, 6, 9, 5, 'd').L(10, 4, 12, 4, 'd').S('a', 2, 6);
    for (let x = 2; x <= 12; x++) head.S('b', x, Math.ceil(9 + (x - 0.99) / 3) - 1);
    // teeth, upper and lower, and a yellow eye
    head.S('w', 3, 10, 5, 11, 7, 11, 9, 12, 4, 15, 6, 14, 8, 14, 10, 13).S('Y', 10, 5).S('K', 11, 5);
    lay(c, head);
    // a row of scutes along the back and the tail
    for (const x of [14, 17, 20, 23, 26]) { const y = topOf(c, x); c.S('b', x, y - 1).S('a', x + 1, y - 1); }
    return c.rows();
  },

  // 4 x 1: the dragon head of the prow is at the west end
  longship: () => {
    const [W, H] = [64, 30];
    const c = canvas(W, H);
    const wood = ['1', '2', '3'];
    // the lines of the hull: the gunwale low amidships and sweeping up to both ends, the keel rising to meet it
    const sheer = (x) => 19 - 4.5 * ((x - 31.5) / 29.5) ** 2;
    const keel = (x) => 27 - 9 * ((x - 31.5) / 29.5) ** 6;
    // the mast and the yard
    c.R(31, 2, 32, 19, '2').R(31, 2, 31, 19, '3').R(17, 4, 46, 5, '2').R(17, 4, 46, 4, '3');
    // the sail: red and white stripes, in shade toward the east and under the yard
    for (let y = 6; y <= 15; y++) for (let x = 17 + (y < 11 ? 1 : 0); x <= 46 - (y < 11 ? 1 : 0); x++) {
      const red = Math.floor((x - 17) / 4) % 2 === 0;
      const dim = x > 37 || y === 6;
      c.S(red ? (dim ? 'r' : 'R') : dim ? (x > 42 ? 'x' : 'W') : 'w', x, y);
    }
    c.R(17, 7, 17, 14, 's', 'R').R(18, 6, 20, 6, 's', 'r');
    // the hull, built of overlapping planks: a lit gunwale, a seam, the dark turn of the bilge
    for (let x = 3; x <= 60; x++) for (let y = Math.ceil(sheer(x)); y <= Math.floor(keel(x)); y++) {
      const d = y - sheer(x);
      c.S(d < 1 ? '4' : d < 3 ? '3' : d < 4 ? '1' : d < 6.5 ? '2' : '1', x, y);
    }
    // the prow at the west end rises to a dragon's head: red, a gold crest, a gold eye
    limb(c, [[4, 16], [2.6, 10], [3.2, 6]], 1.6, 1.3, wood);
    c.P([[1, 2], [5, 1.5], [7, 4], [5, 7], [1, 6.5]], 'R').S('s', 2, 2, 3, 2, 4, 2).S('r', 4, 6, 5, 5).S('Y', 4, 3, 5, 1, 6, 2).S('K', 1, 4, 2, 4);
    // the stern post curls over at the east end
    limb(c, [[59, 16], [60.4, 10], [59.8, 6]], 1.6, 1.3, wood);
    c.S('2', 59, 4, 58, 4, 57, 5).S('3', 59, 4);
    // a row of round shields along the side, each with an iron boss
    ['rRs', 'yYZ', 'qQB', 'xWw', 'rRs', 'yYZ', 'qQB'].forEach((p, k) => c.ball(12 + k * 6.5, 21.5, 2.7, 2.7, p).S('J', Math.round(12 + k * 6.5), 21));
    // the rigging: thin dark ropes, drawn after the outline so they stay thin
    c.outline();
    c.L(30, 3, 5, 15, 'o', 1, '.').L(33, 3, 58, 15, 'o', 1, '.').L(17, 16, 12, 18, 'o', 1, '.').L(46, 16, 51, 18, 'o', 1, '.');
    return c.rows({ outline: false });
  },

  // .### over ##.. : the tail lies in the south west, the head is at the east end of the top row, looking east
  snake: () => {
    const [W, H] = [66, 34];
    const c = canvas(W, H);
    const skin = ['b', 'c', 'd'];
    // the body: from the tail tip, east along the bottom row, up through the second square, and east along the top row
    const spine = [[9, 27], [17, 28.6], [24, 26.5], [27.5, 20], [31, 13], [38, 10.5], [45, 13], [52, 10.5], [56, 10]];
    limb(c, [[2, 28.5], [9, 27]], 0.8, 3.2, skin);
    limb(c, spine, 3.2, 3.4, skin);
    // dark saddles along its back, a gold fleck between each
    along(spine).forEach(([x, y], k) => {
      if (k % 12 === 3) c.E(x - 0.3, y - 0.9, 1.8, 1.4, 'a', 'cd');
      if (k % 12 === 9) c.S('Y', Math.round(x), Math.round(y));
    });
    // the head: broader than the neck, a gold eye, the line of the mouth
    lay(c, canvas(W, H).ball(56.5, 10, 4.8, 3.7, 'bcde'));
    c.S('Y', 57, 8, 58, 8, 57, 9).S('K', 58, 9).S('a', 60, 9).L(56, 12, 60, 11, 'a');
    // the forked tongue, flicking east
    c.S('R', 62, 11, 63, 11, 64, 10, 64, 12);
    return c.rows();
  },

  // 5 x 1: a paper dragon carried on poles in a parade, its head at the west end
  dragon: () => {
    const [W, H] = [80, 30];
    const c = canvas(W, H);
    const wave = (x) => 12 + 3.2 * Math.sin((x - 14) / 7);
    // the poles the dancers hold it up on
    for (const x of [24, 38, 52, 66]) c.R(x, Math.round(wave(x)), x, 28, '3').R(x + 1, Math.round(wave(x)), x + 1, 28, '2');
    c.R(9, 16, 9, 28, '3').R(10, 16, 10, 28, '2');
    // the tail: a tuft of flame at the east end
    c.P([[73, 9], [78.9, 4], [77, 10], [78.9, 15], [73, 14]], 'f').S('F', 75, 8, 76, 7, 77, 6, 74, 10, 75, 11, 76, 12);
    // the cloth body, rising and falling between the poles
    const spine = [];
    for (let x = 15; x <= 74; x += 2) spine.push([x, wave(x)]);
    limb(c, spine, 4.6, 3.6, ['r', 'R', 's']);
    // hoops of gold round it
    for (let x = 20; x <= 72; x += 6) repaint(c, 'rRs', 'yYZ', x, 1, x + 1, 22);
    // a crest of flame along its back
    for (let x = 17; x <= 71; x += 6) { const y = topOf(c, x); c.S('f', x, y - 1, x + 1, y - 1).S('F', x, y - 2); }
    // the head, in its own part: a mane of flame behind it
    const head = canvas(W, H);
    head.P([[11, 4], [17, 3], [15, 8], [18, 10], [15, 13], [17, 17], [11, 17]], 'f').S('F', 14, 5, 15, 4, 15, 10, 16, 10, 14, 15, 15, 16);
    // the skull, and the snout pushed out to the west
    head.ball(8.5, 10, 6, 5.6, 'rRs').ball(4.5, 12.5, 3.6, 2.8, 'rRs');
    // the open mouth with its teeth, the lower jaw, and a beard of gold and flame
    head.R(2, 15, 9, 16, 'N').S('w', 2, 15, 4, 15, 6, 15, 8, 15).R(2, 17, 10, 18, 'r').R(2, 17, 9, 17, 'R');
    head.L(3, 19, 2, 22, 'F').L(6, 19, 6, 22, 'Y').L(9, 19, 10, 22, 'F');
    // a staring eye under a gold brow, a nostril
    head.E(8, 8.5, 2.2, 2.2, 'w').S('K', 7, 9, 8, 9).S('Y', 5, 6, 6, 6, 7, 5, 8, 5, 9, 5, 10, 6).S('s', 2, 11, 3, 10).S('K', 2, 12);
    // two gold horns
    head.L(10, 5, 13, 1, 'Y', 2).L(6, 5, 4, 1, 'Y', 2).S('Z', 13, 1, 4, 1);
    lay(c, head);
    return c.rows();
  },

  // #.. / #.. / ### : the corner is in the south west; one arm runs north, one runs east
  wall: () => {
    const [W, H] = [48, 56];
    const c = canvas(W, H);
    // The east arm, along the south: the top of the wall, five rows deep, and under it the face. It is broken down in steps at its east end.
    for (let x = 2; x <= 43; x++) {
      const top = x <= 36 ? 41 : x <= 39 ? 43 : x <= 41 ? 47 : 50;
      c.R(x, top, x, Math.min(54, top + 4), '8').R(x, top + 5, x, 54, '7');
    }
    // courses of stone on the face, and the joints across the top
    c.R(2, 48, 43, 48, '6', '7').R(2, 51, 43, 51, '6', '7').R(2, 54, 43, 54, '5', '7');
    for (let x = 5; x <= 43; x += 8) c.R(x, 46, x, 47, '6', '7').R(x + 4, 49, x + 4, 50, '6', '7').R(x, 52, x, 53, '6', '7');
    for (let x = 14; x <= 40; x += 6) c.R(x, 41, x, 47, '7', '8');
    c.R(2, 45, 36, 45, '7', '8');
    // The north arm: its top runs up the picture, with its east face beside it in shade. Its north end is broken off in steps.
    c.R(2, 3, 4, 40, '8').R(5, 5, 6, 40, '8').R(7, 7, 8, 40, '8').R(9, 9, 12, 40, '6').R(9, 9, 12, 9, '7');
    for (let y = 8; y <= 38; y += 5) c.R(2, y, 8, y, '7', '8').R(9, y + 2, 12, y + 2, '5', '6');
    for (let y = 10; y <= 38; y += 10) c.R(5, y + 1, 5, y + 4, '7', '8').R(11, y, 11, y + 1, '5', '6');
    c.R(8, 7, 8, 40, '7', '8');
    // ivy on the corner, moss along the foot, and stones fallen from the broken ends
    c.S('c', 4, 47, 5, 46, 6, 47, 5, 48, 7, 48, 4, 44, 3, 43, 6, 30, 7, 29).S('b', 5, 47, 4, 48, 6, 49, 5, 50, 3, 44, 6, 31).S('b', 20, 54, 21, 54, 30, 54, 31, 54);
    c.ball(44.8, 53.2, 1.7, 1.4, '678').ball(10.5, 5.6, 1.6, 1.3, '678');
    return c.rows();
  },

  // 2 x 1: a red double decker, its cab at the west end and the open platform at the back
  bus: () => {
    const c = canvas(32, 26);
    // the body: lit along the roof, dark along the skirt and at the back
    c.R(1, 3, 30, 21, 'R').R(2, 2, 29, 2, 's').R(1, 3, 28, 3, 's').R(1, 20, 30, 21, 'r').R(30, 4, 30, 21, 'r').S('R', 29, 2);
    // the cream band between the decks
    c.R(1, 11, 30, 12, 'W').R(1, 11, 28, 11, 'w').R(29, 11, 30, 12, 'x');
    // a window: glass with a glint at its corner and a shaded sill
    const pane = (x, y) => c.R(x, y, x + 3, y + 3, 'V').R(x, y + 3, x + 3, y + 3, 'U').S('C', x, y, x + 1, y, x, y + 1).S('U', x + 3, y + 2);
    // upstairs, five windows; downstairs, the driver's cab and three more
    for (let x = 3; x <= 23; x += 5) pane(x, 5);
    for (const x of [2, 8, 13, 18]) pane(x, 14);
    c.R(6, 14, 7, 19, 'r');
    // the open platform at the back, with its pole
    c.R(24, 13, 28, 21, 'N').R(26, 13, 26, 21, 'Y').R(24, 20, 28, 21, '5').S('Z', 26, 14, 26, 15);
    // a lamp and a bumper at the front
    c.S('Z', 1, 17, 1, 18).S('J', 1, 21, 2, 21);
    // the wheels: black tyres, grey hubs, a dark arch over each
    for (const x of [8, 20]) c.E(x, 20.5, 4.2, 4, 'r').E(x, 21.5, 3.2, 3.2, 'K').R(x - 1, 21, x, 22, 'J').S('8', x - 1, 21).S('i', x + 2, 23, x + 1, 24);
    return c.rows();
  },

  // .#. / ### / .#. : seen from above, nose to the north
  plane: () => {
    const [W, H] = [48, 48];
    const c = canvas(W, H);
    // the wings, across the middle row of squares, and the tailplane: lit along the leading edge, dark along the trailing one
    c.P([[1, 24], [24, 19], [47, 24], [47, 29], [24, 32], [1, 29]], '7').P([[16, 41], [24, 38], [32, 41], [32, 45], [16, 45]], '7');
    c.bevel('7', '8', '6');
    // flaps, a red band near each wingtip, a hole torn in the west wing and a crack across the east one
    c.L(10, 27, 19, 29, '6', 1, '7').L(37, 27, 28, 29, '6', 1, '7');
    repaint(c, '678', 'rRs', 5, 19, 8, 32);
    repaint(c, '678', 'rRs', 39, 19, 42, 32);
    c.E(14, 25.5, 2.2, 1.6, 'i').S('K', 14, 25, 13, 26).L(35, 21, 36, 25, 'o').L(36, 25, 34, 30, 'o');
    // the bent propeller at the nose
    c.R(15, 1, 22, 2, 'i').S('I', 15, 1, 16, 1, 17, 1).L(25, 2, 30, 6, 'i', 2).S('Y', 23, 1, 24, 1);
    // the body: a long round hull
    const hull = canvas(W, H);
    hull.E(23.5, 24, 4.4, 22.4, '#').cyl(19, 1, 28, 47, '678w', '#');
    // the engine cowl in dark iron, a red band before the tail, scorch marks
    repaint(hull, '678w', 'iIJJ', 19, 2, 28, 6);
    repaint(hull, '678w', 'rRRs', 19, 34, 28, 36);
    hull.S('5', 21, 8, 22, 9, 25, 7, 26, 8, 24, 10);
    // the cockpit glass
    hull.E(23.5, 15, 2.4, 3.6, 'U').S('V', 22, 13, 23, 12, 22, 14).S('u', 25, 17, 24, 18).R(21, 16, 26, 16, 'I', 'U');
    lay(c, hull);
    // smoke from the engine
    lay(c, canvas(W, H).ball(28, 5.2, 2.2, 2, '567'));
    lay(c, canvas(W, H).ball(29.6, 2.8, 1.9, 1.6, '678'));
    return c.rows();
  },

  // ### over #o# : a foot on each outer square, the square under the arch open ground
  rainbow: () => {
    const [W, H] = [48, 36];
    const c = canvas(W, H);
    const [mx, my] = [23.5, 27];
    // six bands of colour, red outside: each its paint and the same in light
    const bands = [['R', 's'], ['f', 'F'], ['Y', 'Z'], ['c', 'd'], ['Q', 'B'], ['P', 'L']];
    bands.forEach(([paint], k) => c.E(mx, my, 22.5 - k * 2, 25 - k * 2, paint).R(1 + k * 2, my, 2 + k * 2, 33, paint).R(45 - k * 2, my, 46 - k * 2, 33, paint));
    // the open sky under the arch, and the open ground between its feet
    c.E(mx, my, 10.5, 13, '.').R(13, my, 34, 35, '.');
    // each band catches the light where it climbs from the west
    bands.forEach(([, light], k) => c.arc(mx, my, 22.5 - k * 2, 25 - k * 2, Math.PI * 1.05, Math.PI * 1.45, light));
    // a cloud at each foot
    const cloud = (flip) => {
      const p = canvas(W, H);
      const at = (x) => (flip ? 47 - x : x);
      p.ball(at(4), 31, 3.2, 2.8, 'VCw').ball(at(12), 31.6, 2.6, 2.4, 'VCw').ball(at(8.5), 29.6, 3.8, 3.6, 'VCw');
      p.R(Math.min(at(2), at(13)), 32, Math.max(at(2), at(13)), 34, 'w').R(Math.min(at(2), at(13)), 34, Math.max(at(2), at(13)), 34, 'V').R(Math.min(at(8), at(13)), 33, Math.max(at(8), at(13)), 33, 'C');
      return lay(c, p);
    };
    cloud(false);
    cloud(true);
    return c.rows();
  },

  // ### / #o# / ### : a ring of standing stones, the square in the middle open
  henge: () => {
    const [W, H] = [48, 54];
    const c = canvas(W, H);
    // one stone on its own layer: lit on the west, dark on the east, a worn top, moss at its foot
    const stone = (x, top, w, foot) => {
      const p = canvas(W, H);
      p.cyl(x, top, x + w - 1, foot, '5678').S('.', x, top, x + w - 1, top).R(x + 1, top, x + w - 3, top, '8').R(x + 1, foot, x + w - 1, foot, '5');
      p.S('5', x + 3, top + 4, x + 3, top + 5, x + 4, top + 6, x + w - 3, foot - 4).S('c', x, foot, x + 1, foot).S('b', x + 2, foot);
      return lay(c, p);
    };
    // a stone lying flat: across two uprights, or fallen
    const slab = (x0, y0, x1, y1) => {
      const p = canvas(W, H);
      p.R(x0, y0, x1, y1, '7').R(x0, y0, x1, y0, '8').R(x0, y0, x0, y1 - 1, '8').R(x0 + 1, y1, x1, y1, '5').R(x1, y0 + 1, x1, y1, '6').S('6', x0 + 6, y0 + 1, x0 + 6, y0 + 2, x1 - 5, y0 + 2);
      return lay(c, p);
    };
    // the north side of the ring: three uprights under two lintels
    stone(6, 7, 8, 21);
    stone(20, 7, 8, 21);
    stone(34, 7, 8, 21);
    slab(5, 3, 23, 6);
    slab(24, 3, 42, 6);
    // the west and east sides
    stone(1, 22, 8, 37);
    stone(39, 22, 8, 37);
    // the south side: two uprights, and between them one that has fallen and lies low
    stone(5, 37, 9, 52);
    stone(34, 37, 9, 52);
    slab(17, 48, 30, 52);
    c.S('c', 17, 52, 18, 52, 29, 52).S('b', 19, 52, 30, 52);
    return c.rows();
  },

  // 3 x 3, seen from above: the way in is in the middle of the south side
  maze: () => {
    const c = canvas(48, 46);
    // the gravel of the paths
    c.R(1, 2, 46, 44, '4');
    // three hedges, one inside the next, each with one gap
    const ring = (i, gap) => {
      const [x0, y0, x1, y1] = [1 + i, 2 + i, 46 - i, 44 - i];
      c.R(x0, y0, x1, y0 + 2, 'c').R(x0, y1 - 2, x1, y1, 'c').R(x0, y0, x0 + 2, y1, 'c').R(x1 - 2, y0, x1, y1, 'c');
      if (gap === 'n') c.R(22, y0, 25, y0 + 2, '4');
      if (gap === 's') c.R(22, y1 - 2, 25, y1, '4');
      if (gap === 'e') c.R(x1 - 2, 21, x1, 24, '4');
      if (gap === 'w') c.R(x0, 21, x0 + 2, 24, '4');
    };
    ring(0, 's');
    ring(6, 'e');
    ring(12, 'n');
    // dead ends: a hedge across the path here and there
    c.R(4, 12, 6, 14, 'c').R(34, 5, 36, 7, 'c').R(41, 31, 43, 33, 'c').R(10, 34, 12, 36, 'c').R(15, 39, 17, 41, 'c').R(29, 11, 31, 13, 'c').R(35, 26, 37, 28, 'c');
    // a last hedge round the middle, open to the west
    c.R(19, 19, 28, 20, 'c').R(19, 26, 28, 27, 'c').R(27, 19, 28, 27, 'c').R(19, 19, 20, 21, 'c').R(19, 25, 20, 27, 'c');
    // the hedges have height: lit on top and to the west, dark to the south and east, a shadow on the path
    c.bevel('c', 'd', 'a');
    cast(c, '4', '3', 'a', 1);
    c.speckle('3', '4', 23, 4);
    // the pool in the middle, and flowers in the hedges
    c.R(22, 22, 25, 24, 'U').S('V', 22, 22, 23, 22).S('u', 25, 24).S('R', 9, 9, 38, 36, 26, 15).S('Y', 37, 9, 9, 37, 20, 33).S('G', 15, 21, 32, 24);
    return c.rows();
  },

  // 4 x 3: its one door is at the bottom, in the second square from the west
  greatpyramid: () => {
    const [W, H] = [64, 50];
    const c = canvas(W, H);
    // the peak, the bottom row, and where the edge between the two faces we see meets the ground
    const [ax, ay, foot, edge] = [33, 2, 48, 42];
    for (let y = ay; y <= foot; y++) {
      const t = (y - ay) / (foot - ay);
      const [x0, x1, xe] = [Math.round(ax - t * (ax - 1)), Math.round(ax + t * (62 - ax)), Math.round(ax + t * (edge - ax))];
      // each course of blocks is four rows: a lit top, two rows of face, a joint; the blocks break joint from course to course
      const row = (y - ay) % 4;
      const course = Math.floor((y - ay) / 4);
      for (let x = x0; x <= x1; x++) {
        const joint = row === 3 || (row !== 0 && (x + course * 4) % 8 === 0);
        const far = x > xe + (x1 - xe) * 0.55;
        // the south face in the sun, the east face in shade and darker still toward its far side
        if (x <= xe) c.S(row === 0 ? 'S' : joint ? '3' : '4', x, y);
        else c.S(joint ? (far ? '1' : '2') : far ? '2' : '3', x, y);
      }
    }
    // weathering on the sunny face
    c.speckle('3', '4', 19, 2);
    // the gold cap
    repaint(c, 'S4321', 'ZZYyy', 20, 2, 46, 6);
    // the door: a dark way in under a pale lintel, between heavy jambs
    c.R(19, 38, 28, 48, '2').R(18, 37, 29, 38, 'S').R(18, 38, 29, 38, '3').R(21, 40, 26, 48, 'K').R(21, 47, 26, 48, 'N');
    return c.rows();
  },

  // 2 x 2, facing west: trunk and tusk at the west end
  elephant: () => {
    const [W, H] = [32, 32];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    const skin = '5678';
    // the far legs, in shadow, and the tail
    c.R(12, 20, 15, 30, '5').R(24, 20, 27, 30, '5').L(29, 12, 30, 20, '6').S('5', 30, 21, 30, 22);
    // the body
    lay(c, part().ball(18.5, 14.5, 10.5, 8.5, skin, { dither: true }));
    // the near legs: thick columns with pale toenails
    const legs = part();
    legs.cyl(8, 19, 12, 30, '567').cyl(20, 19, 24, 30, '567').S('W', 8, 30, 10, 30, 12, 30, 20, 30, 22, 30, 24, 30);
    lay(c, legs);
    // the head
    lay(c, part().ball(8.5, 11.5, 6.5, 6.5, skin, { dither: true }));
    // the trunk, hanging down and curling forward at the tip, wrinkled
    lay(c, limb(part(), [[5, 14], [3.2, 19], [2.8, 25], [4.6, 28.6]], 2.4, 1.5, ['5', '6', '7']));
    c.S('5', 2, 20, 3, 20, 2, 23, 3, 23);
    // the ear: a great flap with a pink lining
    const ear = part().ball(14, 12, 4.4, 6.4, '567');
    ear.E(14.2, 12.6, 2.2, 4.2, 'G').E(15, 13.4, 1.4, 3, 'g', 'G');
    lay(c, ear);
    // a tusk, and the eye
    lay(c, limb(part(), [[8, 17], [6, 20.5], [2.5, 21.5]], 1.3, 0.7, ['x', 'W', 'w']));
    c.S('K', 6, 11).S('8', 5, 9, 6, 9);
    return c.rows();
  },

  // 1 x 2: its feet are on the southern square, its head looks west
  giraffe: () => {
    const [W, H] = [18, 48];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    const coat = ['y', 'Y', 'Z'];
    // the far legs, darker, and the tail with its dark tuft
    c.R(8, 31, 9, 46, 'y').R(14, 31, 15, 46, 'y').R(8, 45, 9, 46, 'N').R(14, 45, 15, 46, 'N').L(15, 27, 16, 33, 'y').S('1', 16, 34, 16, 35);
    // the body, and the long neck rising from the shoulders
    lay(c, part().ball(10.5, 28, 5.6, 4.4, 'yYYZ'), null);
    lay(c, limb(part(), [[8, 26], [6.5, 17], [5.5, 9]], 2.4, 1.6, coat), null);
    // the near legs, with knees and hooves
    c.R(6, 30, 7, 46, 'Y').R(12, 30, 13, 46, 'Y').R(6, 31, 6, 44, 'Z').S('y', 7, 38, 13, 38).R(6, 45, 7, 46, '1').R(12, 45, 13, 46, '1');
    // the mane down the back of the neck
    c.L(10, 24, 7.6, 9.5, '2');
    // brown patches on the coat
    for (let y = 11; y <= 36; y += 3) for (let x = 3; x <= 15; x += 3) c.R(x + (y % 2), y, x + 1 + (y % 2), y + 1, '2', 'yYZ');
    // the head: a pale muzzle, two horns, an ear
    c.ball(5, 6.5, 2.8, 2.3, 'yYZ').ball(2.8, 7.6, 2, 1.7, 'xWw').S('K', 4, 6).S('1', 5, 2, 7, 2).S('Y', 5, 3, 7, 3, 8, 5, 9, 4).S('2', 1, 8);
    return c.rows();
  },

  // 1 x 3: it grows from the southern square up into a cloud
  beanstalk: () => {
    const [W, H] = [18, 64];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    const sway = (y) => 8.5 + 2 * Math.sin(y / 5);
    // a second, thinner vine twining the other way behind the stalk
    for (let y = 10; y <= 61; y++) { const x = Math.round(8.5 - 2.6 * Math.sin(y / 5)); c.S('b', x, y).S('a', x + 1, y); }
    // broad leaves by turns to the west and the east
    for (let k = 0, y = 17; y <= 53; y += 9, k++) {
      const side = k % 2 ? 1 : -1;
      const x = Math.max(4.6, Math.min(12.4, sway(y) + side * 4.6));
      const leaf = part().ball(x, y, 3.5, 2.5, 'bcd');
      leaf.L(x - side * 2, y, x + side * 2, y, 'b').S('c', Math.round(x + side * 3.8), y);
      lay(c, leaf);
    }
    // the stalk itself: three wide, lit on the west
    for (let y = 10; y <= 62; y++) { const x = Math.round(sway(y)); c.S('d', x - 1, y).S('c', x, y).S('b', x + 1, y); }
    // pods hanging from it, and pink flowers
    c.R(5, 36, 6, 39, 'd').S('e', 5, 36, 5, 37).R(12, 45, 13, 48, 'd').S('e', 12, 45, 12, 46).S('G', 11, 22, 6, 30, 11, 40).S('M', 12, 22, 5, 30);
    // leaves round its foot
    lay(c, part().ball(4.6, 61, 3.2, 1.9, 'bcd'));
    lay(c, part().ball(12.6, 61, 3.2, 1.9, 'abc'));
    // the cloud it climbs into
    const cloud = part();
    cloud.ball(4.8, 7.6, 3.6, 3, 'VCw').ball(13, 7.8, 3.2, 2.8, 'VCw').ball(9.4, 5.2, 4.4, 3.9, 'VCw').R(3, 8, 14, 10, 'w').R(3, 10, 14, 10, 'V').R(9, 9, 14, 9, 'C');
    lay(c, cloud);
    return c.rows();
  },

  // 4 x 2: nose to the west, fins to the east; it rides at its moorings just off the ground
  airship: () => {
    const [W, H] = [64, 40];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    // the fins at the east end, one up and one down, behind the hull
    c.P([[49, 7], [61.9, 1], [61.9, 10], [55, 10]], 'R').P([[49, 21], [61.9, 27], [61.9, 18], [55, 18]], 'r').L(51, 6, 61, 2, 's').R(60, 4, 61, 9, 'r', 'R');
    // the hull: silver, lit from above
    const hull = part().ball(31, 14, 30, 11, 'iIJ8');
    // the seams between its panels, running nose to tail
    for (const ry of [4, 8]) hull.arc(31, 14, 30, ry, 0, TAU, 'I', 1, 'J').arc(31, 14, 30, ry, 0, TAU, 'J', 1, '8');
    // a red nose and a red band before the fins
    repaint(hull, 'iIJ8', 'rrRs', 1, 3, 7, 25);
    repaint(hull, 'iIJ8', 'rrRs', 45, 3, 48, 25);
    lay(c, hull);
    // the fin on the near side, flat against the hull
    lay(c, part().R(52, 13, 61, 15, 'R').R(52, 13, 61, 13, 's').R(52, 15, 61, 15, 'r'));
    // the gondola slung under it: windows along its side, a propeller at the back
    c.R(25, 26, 38, 26, 'I').R(23, 27, 40, 31, 'W').R(23, 27, 40, 27, 'w').R(24, 31, 40, 31, 'x').R(40, 28, 40, 30, 'x').S('.', 23, 31, 40, 31);
    for (let x = 25; x <= 37; x += 3) c.R(x, 28, x + 1, 29, 'U').S('V', x, 28);
    c.R(41, 28, 41, 30, 'i').S('J', 42, 29);
    // the stakes it is moored to
    c.R(1, 37, 2, 38, '2').R(60, 37, 61, 38, '2').S('3', 1, 37, 60, 37);
    // mooring ropes and a rope ladder, thin, and its shadow on the ground: drawn after the outline
    c.outline();
    c.L(3, 20, 2, 36, 'o', 1, '.').L(58, 22, 60, 36, 'o', 1, '.').L(30, 33, 30, 37, 'o', 1, '.').L(33, 33, 33, 37, 'o', 1, '.').S('o', 31, 34, 32, 34, 31, 36, 32, 36).R(16, 38, 47, 38, 'o', '.');
    return c.rows({ outline: false });
  },

  // 2 x 2, head to the west: a giant tortoise under a high domed shell
  tortoise: () => {
    const [W, H] = [32, 28];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    const skin = ['b', 'c', 'd'];
    // the far legs and the stub of a tail
    c.R(12, 20, 15, 25, 'b').R(24, 20, 27, 25, 'b').S('c', 30, 20, 30, 21, 29, 21);
    // the neck stretched out to the west, and the head: an eye, a mouth, wrinkles
    limb(c, [[9, 18], [5.5, 15], [4, 12.5]], 2.2, 2, skin);
    c.ball(3.8, 10.8, 2.9, 2.5, 'bcd').S('K', 3, 10).S('a', 1, 12, 2, 12, 3, 12).S('b', 6, 16, 7, 17);
    // the shell: a high dome
    const shell = part().ball(18, 20, 12, 15, '1234', { dither: true });
    shell.R(0, 20, W - 1, H - 1, '.');
    // its plates: a ring round the three on top, seams running down from it
    shell.arc(18, 20, 8, 10, Math.PI, TAU, '1').L(14.5, 11, 14.5, 17, '1').L(21.5, 11, 21.5, 17, '1');
    shell.L(10.2, 14, 7.4, 15.4, '1').L(13, 10.8, 11.4, 7.8, '1').L(23, 10.8, 24.6, 7.8, '1').L(25.8, 14, 28.6, 15.4, '1');
    // the rim of the shell, turned out over the legs
    shell.R(6, 18, 30, 19, '3').R(6, 18, 18, 18, '4').R(7, 19, 30, 19, '2');
    for (let x = 9; x <= 29; x += 4) shell.R(x, 18, x, 19, '1');
    lay(c, shell);
    // the near legs: stout, with pale claws
    const legs = part();
    limb(legs, [[10.5, 20], [9.5, 24]], 2.7, 2.4, skin).S('W', 7, 26, 9, 26, 11, 26);
    limb(legs, [[24.5, 20], [25.5, 24]], 2.7, 2.4, skin).S('W', 23, 26, 25, 26, 27, 26);
    lay(c, legs);
    return c.rows();
  },

  // 4 x 1: an aqueduct on arches, long dry, broken off at the east end
  aqueduct: () => {
    const [W, H] = [64, 32];
    const c = canvas(W, H);
    // the wall, and the channel along its top: a lit rim, the dry trough, the cornice and its shadow
    c.R(1, 3, 56, 30, '7').R(1, 3, 56, 3, '8').R(1, 4, 56, 4, '5').R(1, 5, 56, 5, '8').R(1, 6, 56, 6, '6');
    // courses of stone, breaking joint
    for (let y = 9; y <= 30; y += 3) c.R(1, y, 56, y, '6', '7');
    for (let y = 7, k = 0; y <= 30; y += 3, k++) for (let x = 3 + (k % 2) * 3; x <= 56; x += 6) c.R(x, y, x, y + 1, '6', '7');
    // three arches and the springing of a fourth: a ring of pale stones round each, the dark underside of the vault inside
    for (const x of [10, 26, 42, 58]) {
      c.E(x, 17, 6.7, 6.7, '8', '76').R(x - 5, 17, x + 5, 30, '.').E(x, 17, 5.5, 5.5, '.').R(x - 6, 17, x + 6, 30, '7', '8');
      c.arc(x, 17, 5.5, 5.5, Math.PI, TAU, '5', 2).R(x - 5, 17, x + 5, 30, '.').S('8', x, 10).S('6', x - 1, 10, x + 1, 10);
    }
    // the piers: a block where each arch springs, a lit west side, a shaded east side, a wider foot
    for (const [x0, x1] of [[1, 4], [16, 20], [32, 36], [48, 52]]) {
      c.R(x0, 17, x1, 18, '8').R(x0, 19, x1, 19, '6').R(x0, 20, x0, 28, '8').R(x1, 20, x1, 28, '6').R(x0, 29, x1, 30, '6').R(x0, 29, x1 - 1, 29, '7').S('5', x1, 30);
    }
    // the east end, broken off: a ragged edge, row by row
    for (let y = 1; y <= 30; y++) c.R((y <= 6 ? 56 : y <= 9 ? 55 : y <= 12 ? 54 : y <= 15 ? 55 : y <= 18 ? 53 : 52) + 1, y, W - 1, y, '.');
    // blocks fallen from it, lying on the ground
    c.R(55, 27, 58, 30, '7').R(55, 27, 58, 27, '8').R(58, 28, 58, 30, '6').R(59, 28, 62, 30, '6').R(59, 28, 62, 28, '7').S('5', 62, 30, 62, 29).S('7', 57, 26, 56, 26);
    // weeds in the dry channel, ivy down a pier
    c.S('c', 20, 2, 21, 2, 38, 2, 9, 2).S('b', 22, 2, 39, 2).S('b', 33, 20, 34, 21, 33, 22, 35, 23, 34, 25).S('c', 34, 20, 33, 21, 34, 22, 34, 24, 60, 27);
    return c.rows();
  },

  // 1 x 4: four poplars in a line from north to south, one to a square
  avenue: () => {
    const [W, H] = [16, 72];
    const c = canvas(W, H);
    // one poplar on its own layer: a narrow flame of leaves on a short trunk. `foot` is its bottom row.
    const poplar = (foot, tall, lean) => {
      const p = canvas(W, H);
      const mid = 7.5 + lean;
      const top = foot - 2 - tall;
      p.R(7, foot - 3, 8, foot, '2').S('1', 8, foot - 2, 8, foot - 1, 8, foot).S('3', 7, foot - 1);
      for (let y = top; y <= foot - 3; y++) {
        // 0 at the tip, 1 at the bottom of the crown: it swells to its widest low down, then tucks in
        const t = (y - top) / (foot - 3 - top);
        const half = (0.6 + 4.6 * Math.sin((Math.min(1, t * 1.25) * Math.PI) / 2)) * (t > 0.85 ? 1 - (t - 0.85) * 3 : 1);
        for (let x = Math.ceil(mid - half); x <= Math.floor(mid + half); x++) p.S(tone('abcd', 0.62 - ((x - mid) / 5) * 0.42 - (t - 0.4) * 0.35, x, y, 0.8), x, y);
      }
      p.speckle('e', 'd', 6, foot).speckle('a', 'b', 7, foot + 1);
      p.outline();
      return c.paste(p.grid(), 0, 0);
    };
    // the northern tree first, so each stands in front of the one behind
    poplar(22, 18, 0);
    poplar(38, 19, 0.5);
    poplar(54, 18, -0.5);
    poplar(70, 19, 0);
    return c.rows({ outline: false });
  },

  // #.. / .#. / ..# : three prints pressed into the ground, running from the north west to the south east, toes first
  tracks: () => {
    const c = canvas(48, 47);
    // one print: a heel, and three clawed toes pointing east, south east and south
    const print = (x, y) => {
      c.E(x + 3, y + 3, 2.4, 2.4, 'n');
      c.L(x + 4, y + 3, x + 10, y + 4, 'n', 2).S('n', x + 11, y + 4, x + 12, y + 5);
      c.L(x + 4.5, y + 4.5, x + 9.5, y + 9.5, 'n', 2).S('n', x + 11, y + 11, x + 12, y + 12);
      c.L(x + 3, y + 4, x + 4, y + 10, 'n', 2).S('n', x + 4, y + 11, x + 5, y + 12);
    };
    print(1, 1);
    print(17, 17);
    print(33, 33);
    // sunk into the ground: the edge nearest the sun is in shadow, the far edge catches the light
    c.bevel('n', 'N', 'm');
    return c.rows({ outline: false });
  },

  // 2 x 2: a board laid on the ground, seen from above, with a white king and a black pawn left standing on it
  chessboard: () => {
    const [W, H] = [32, 44];
    const c = canvas(W, H);
    // the board: a wooden rim, and under its south edge the thickness of it
    c.R(1, 10, 30, 39, '3').R(1, 10, 30, 10, '4').R(1, 10, 1, 39, '4').R(30, 11, 30, 39, '2').R(2, 39, 30, 39, '2').R(1, 40, 30, 42, '2').R(1, 42, 30, 42, '1').R(27, 40, 30, 41, '1');
    // seven squares by seven
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) c.R(2 + i * 4, 11 + j * 4, 5 + i * 4, 14 + j * 4, (i + j) % 2 ? 'W' : 'i');
    // the shadows of the two pieces on the board
    for (const [x, y] of [[16, 28.5], [27.5, 34]]) for (let yy = 26; yy <= 36; yy++) for (let xx = 10; xx <= 30; xx++) {
      if (((xx - x) / 3.6) ** 2 + ((yy - y) / 1.6) ** 2 <= 1) c.S(c.get(xx, yy) === 'W' ? 'x' : c.get(xx, yy) === 'i' ? 'K' : c.get(xx, yy), xx, yy);
    }
    // the white king: a wide foot, a waisted body, a collar, a crown, a cross on top
    const king = canvas(W, H);
    king.cyl(6, 26, 14, 28, 'xWw').cyl(8, 18, 12, 25, 'xWw').cyl(7, 24, 13, 25, 'xWw').cyl(7, 16, 13, 17, 'xWw').cyl(8, 11, 12, 15, 'xWw').cyl(7, 11, 13, 12, 'xWw');
    king.R(10, 5, 10, 10, 'W').R(8, 7, 12, 7, 'W').S('w', 10, 5, 8, 7, 9, 7).S('x', 12, 7);
    lay(c, king);
    // the black pawn: a foot, a body, a collar, a round head
    const pawn = canvas(W, H);
    pawn.cyl(18, 32, 26, 34, 'KiI').cyl(20, 27, 24, 31, 'KiI').cyl(19, 25, 25, 26, 'KiI').ball(22, 21.6, 3.3, 3.3, 'KiIJ');
    lay(c, pawn);
    return c.rows();
  },

  // 4 x 2: a roller coaster: a lift hill, a loop and a last hump, with a train at the top of the hill
  coaster: () => {
    const [W, H] = [64, 48];
    const c = canvas(W, H);
    // where the rail runs over the big hill in the west and the small hump in the east
    const hill = (x) => 24 + 16 * Math.cos((TAU * (x - 2)) / 26);
    const hump = (x) => 35 + 5 * Math.cos((TAU * (x - 46)) / 16);
    // the ground beam everything stands on
    c.R(1, 45, 62, 46, '6').R(1, 45, 62, 45, '7');
    // the posts that carry the rail, lit on the west
    const post = (x, top) => c.R(x, top, x, 44, 'J').R(x + 1, top, x + 1, 44, 'I');
    for (const x of [6, 11, 16, 21, 26]) post(x, Math.round(hill(x)) + 1);
    for (const x of [50, 54, 58]) post(x, Math.round(hump(x)) + 1);
    post(31, 41);
    post(42, 41);
    // the rail: up the hill and down, along the ground, round the loop, over the hump
    for (let x = 2; x < 28; x += 0.5) c.L(x, hill(x), x + 0.5, hill(x + 0.5), 'R', 2);
    for (let x = 46; x < 62; x += 0.5) c.L(x, hump(x), x + 0.5, hump(x + 0.5), 'R', 2);
    c.L(28, 40, 46, 40, 'R', 2).arc(37, 31, 9, 9, 0, TAU, 'R', 2);
    c.bevel('R', 's', 'r');
    // the train at the top of the hill: three yellow cars, a rider in each
    for (const [x, y] of [[10, 8], [14, 5], [19, 7]]) c.R(x, y, x + 3, y + 3, 'Y').R(x, y, x + 3, y, 'Z').R(x + 3, y + 1, x + 3, y + 3, 'y').S('S', x + 1, y - 1).S('N', x + 2, y - 1);
    // braces between the posts: thin, drawn after the outline
    c.outline();
    for (const x of [6, 11, 16, 21]) { const top = Math.round(Math.max(hill(x), hill(x + 5))) + 4; if (top < 40) c.L(x + 2, 44, x + 4, top, 'o', 1, '.').L(x + 2, top, x + 4, 44, 'o', 1, '.'); }
    c.L(52, 44, 53, 36, 'o', 1, '.').L(56, 44, 57, 36, 'o', 1, '.');
    return c.rows({ outline: false });
  },

  // 5 x 1: a plank walk along the shore, with a rail along its back
  boardwalk: () => {
    const [W, H] = [80, 20];
    const c = canvas(W, H);
    // the rail along the back, on posts
    c.R(1, 1, 78, 2, '3').R(1, 1, 78, 1, '4');
    for (const x of [2, 14, 27, 39, 52, 64, 76]) c.R(x, 1, x + 1, 7, '2').S('3', x, 1, x, 2, x, 3);
    // the deck: planks laid across, a lit front edge
    for (let x = 1; x <= 78; x++) {
      const seam = (x - 1) % 4 === 3;
      const pale = Math.floor((x - 1) / 4) % 3 === 1;
      c.R(x, 7, x, 12, seam ? '2' : pale ? '4' : '3').S(seam ? '3' : 'S', x, 7);
    }
    // the beam under the front of it, and the piles that hold it off the sand
    c.R(1, 13, 78, 14, '2').R(1, 14, 78, 14, '1');
    for (const x of [3, 16, 28, 40, 53, 65, 75]) c.R(x, 15, x + 2, 18, '2').R(x + 2, 15, x + 2, 18, '1');
    // a life ring hung on the rail
    c.ball(33.5, 4.5, 2.7, 2.7, 'rRs').S('w', 33, 2, 34, 2, 33, 7, 34, 7, 31, 4, 31, 5, 36, 4, 36, 5).S('o', 33, 4, 34, 4, 33, 5, 34, 5);
    return c.rows();
  },

  // 3 x 1: a fallen tree, its roots torn up at the west end
  log: () => {
    const [W, H] = [48, 20];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    const wood = ['1', '2', '3'];
    // a broken branch standing up from it, with a last sprig of leaves
    limb(c, [[24, 9], [26, 4]], 1.6, 1.1, wood);
    c.ball(27.6, 2.8, 2.1, 1.5, 'bcd');
    // the trunk: a round log lying east to west, lit along the top, a little thicker toward the roots
    for (let x = 8; x <= 44; x++) {
      const top = Math.round(7 + ((x - 8) / 36) * 1.4);
      for (let y = top; y <= 17; y++) c.S(tone('1234', 0.98 - ((y - top) / (17 - top)) * 0.95, x, y, 0.5), x, y);
    }
    // streaks of bark, and a knot hole
    for (const [x, y] of [[12, 10], [20, 12], [27, 10], [35, 12], [15, 14], [30, 14], [38, 14], [23, 15]]) c.R(x, y, x + 3, y, '1', '23');
    c.E(33, 12.6, 1.8, 1.5, '1').S('N', 33, 12, 33, 13);
    // the sawn end at the east: pale wood in rings
    c.E(43.5, 12.5, 2.7, 4.7, 'S').E(43.5, 12.5, 1.6, 3, '4').S('3', 43, 12, 44, 13);
    // moss along the top, and two red toadstools
    c.R(29, 8, 38, 8, 'c', '34').R(31, 9, 36, 9, 'b', '34').S('d', 30, 8, 33, 8, 36, 8);
    c.R(14, 4, 18, 5, 'R').R(15, 3, 17, 3, 'R').S('s', 15, 3, 14, 4).S('w', 16, 4, 18, 5).R(15, 6, 17, 6, 'W').R(20, 5, 22, 5, 'R').S('s', 20, 5).S('W', 21, 6);
    // the roots: a plate of earth torn out of the ground, roots sticking out of it all ways
    const root = part().ball(6, 12, 4.6, 6.2, 'N1nm');
    limb(root, [[7, 11], [3.4, 5], [2, 2.6]], 1.5, 0.8, wood);
    limb(root, [[6, 12], [2.4, 10], [1.4, 8.6]], 1.2, 0.7, wood);
    limb(root, [[7, 13], [3.2, 16.4], [1.8, 17.6]], 1.4, 0.8, wood);
    limb(root, [[8, 9], [8.4, 4], [9.6, 2]], 1.2, 0.7, wood);
    lay(c, root);
    return c.rows();
  },

  // 2 x 2: an igloo of snow blocks, its low doorway facing us
  igloo: () => {
    const [W, H] = [32, 26];
    const c = canvas(W, H);
    const [mx, foot] = [15.5, 24];
    // how wide the dome is at a row
    const half = (y) => 13.5 * Math.sqrt(Math.max(0, 1 - ((foot - y) / 20) ** 2));
    // the dome: white where the light falls, blue in the shade
    c.ball(mx, foot, 13.5, 20, 'AVCw', { dither: true }).R(0, 25, W - 1, 25, '.');
    // the joints between the blocks, one tone darker than the snow they cross: courses that sag toward us, blocks breaking joint
    const joint = (x, y) => { const ch = c.get(x, y); if ('wCV'.includes(ch)) c.S(ch === 'V' ? 'A' : 'V', x, y); };
    const course = (y, x) => Math.round(y + 1.2 * Math.sqrt(Math.max(0, 1 - ((x - mx) / half(y)) ** 2)));
    for (const y of [8, 12, 16, 20]) for (let x = 1; x <= 30; x++) if (Math.abs(x - mx) < half(y)) joint(x, course(y, x));
    [4, 8, 12, 16, 20].forEach((y, k) => {
      for (let x = (k % 2 ? 3 : 6); x <= 30; x += 6) if (Math.abs(x - mx) < half(y + 2) - 1) for (let yy = Math.max(course(y, x), 5) + 1; yy < Math.min(course(y + 4, x), 25); yy++) joint(x, yy);
    });
    // the doorway: an arch of blocks round a dark tunnel
    c.E(mx, foot, 6.4, 9.4, 'w').E(mx + 1.2, foot, 5.2, 8.6, 'C', 'w').E(mx, foot, 4.2, 7, 'u').E(mx, foot + 0.5, 3, 5.2, 'q').E(mx, foot + 1, 1.8, 3.4, 'K').R(0, 25, W - 1, 25, '.');
    c.S('V', 10, 19, 11, 19, 20, 19, 21, 19, 12, 16, 19, 16, 15, 15, 16, 15);
    // drifts of snow against its foot
    c.ball(3, 23.6, 2.6, 1.5, 'VCw').ball(28, 23.6, 2.6, 1.5, 'AVC').R(0, 25, W - 1, 25, '.');
    return c.rows();
  },

  // 1 x 3: a radio mast of red and white lattice, standing on the southern square
  mast: () => {
    const [W, H] = [16, 64];
    const c = canvas(W, H);
    // where the two legs stand at a row: together at the top, apart at the foot
    const legs = (y) => [Math.round(6.4 - ((y - 10) / 50) * 4.4), Math.round(8.6 + ((y - 10) / 50) * 4.4)];
    // the concrete foot
    c.R(2, 61, 13, 62, '6').R(2, 61, 13, 61, '7');
    // the legs, in bands of red and white paint, lit on the west, and a beam across at each change of paint
    for (let y = 10; y <= 60; y++) {
      const [xl, xr] = legs(y);
      const band = Math.floor((y - 10) / 8.5);
      const [hi, mid, lo] = band % 2 === 0 ? ['s', 'R', 'r'] : ['w', 'W', 'x'];
      if (Math.floor((y - 11) / 8.5) !== band && y > 10) c.R(xl, y, xr, y, 'J');
      c.S(hi, xl, y).S(mid, xl + 1, y).S(mid, xr - 1, y).S(lo, xr, y);
    }
    // the spike on top with its red lamp, two aerials across it, and a dish on either side lower down
    c.R(7, 3, 8, 9, 'J').R(8, 3, 8, 9, 'I').S('R', 7, 1, 8, 1, 7, 2, 8, 2).S('s', 7, 1).R(4, 13, 11, 13, 'J').R(3, 17, 12, 17, 'J').S('I', 4, 13, 11, 13, 3, 17, 12, 17);
    c.ball(3.2, 27, 2.1, 2.1, 'IJ8').ball(12.8, 35, 2.1, 2.1, 'iIJ');
    // the lattice between the legs: thin braces, drawn after the outline
    c.outline();
    for (let band = 1; band < 6; band++) {
      const [y0, y1] = [Math.ceil(10 + band * 8.5) + 2, Math.ceil(10 + (band + 1) * 8.5) - 2];
      const [[l0, r0], [l1, r1]] = [legs(y0), legs(Math.min(60, y1))];
      c.L(l0 + 2, y0, r1 - 2, Math.min(60, y1), 'o', 1, '.').L(r0 - 2, y0, l1 + 2, Math.min(60, y1), 'o', 1, '.');
    }
    return c.rows({ outline: false });
  },

  // 2 x 1, facing west: a green tractor, small wheels in front and big ones behind
  tractor: () => {
    const [W, H] = [32, 28];
    const c = canvas(W, H);
    // the exhaust stack
    c.R(7, 3, 8, 10, 'i').R(6, 3, 9, 3, 'I').S('I', 7, 4, 7, 5, 7, 6);
    // the bonnet: long and green, a grille and a lamp at the front
    c.R(2, 10, 17, 16, 'c').R(2, 10, 17, 11, 'd').R(2, 15, 17, 16, 'b').R(2, 11, 3, 16, 'i').S('Z', 2, 12, 2, 13).S('I', 3, 14, 3, 15).S('e', 4, 10, 5, 10, 6, 10);
    // the engine under it
    c.R(5, 17, 15, 20, 'I').R(5, 17, 15, 17, 'J').R(5, 20, 15, 20, 'i').S('i', 8, 18, 11, 18, 8, 19, 11, 19);
    // the cab: green posts and roof round a big window, the wheel and the seat inside
    c.R(15, 2, 26, 3, 'c').R(15, 2, 26, 2, 'd').R(15, 4, 16, 13, 'c').R(24, 4, 25, 13, 'b').R(17, 4, 23, 13, 'V').S('C', 17, 4, 18, 4, 19, 4, 17, 5, 18, 5, 17, 6);
    c.R(21, 9, 23, 13, 'U').L(17, 10, 19, 8, 'i').R(21, 11, 23, 13, 'i');
    // the mudguard arching over the back wheel
    c.arc(22, 18, 9.5, 9.5, Math.PI * 1.02, Math.PI * 1.78, 'c', 2).arc(22, 18, 9.5, 9.5, Math.PI * 1.02, Math.PI * 1.4, 'd');
    // a wheel: a black tyre with lugs round it, a yellow rim, a dark hub
    const wheel = (x, y, r, rim) => {
      const p = canvas(W, H);
      p.E(x, y, r, r, 'K');
      for (let k = 0; k < Math.round(r * 2.2); k++) { const a = (k / Math.round(r * 2.2)) * TAU; p.S('i', Math.round(x + Math.cos(a) * (r - 0.7)), Math.round(y + Math.sin(a) * (r - 0.7))); }
      p.ball(x, y, rim, rim, 'yYZ').E(x, y, rim * 0.34, rim * 0.34, 'y');
      return lay(c, p);
    };
    wheel(22, 18, 8, 4.4);
    wheel(6.5, 21.5, 4.5, 2.3);
    return c.rows();
  },

  // 2 x 2: a bouncy castle: fat tubes of air, two towers, a way in at the front
  bouncy: () => {
    const [W, H] = [32, 34];
    const c = canvas(W, H);
    // the back wall: yellow tubes side by side, with battlements on top
    for (let x = 8; x <= 20; x += 4) c.cyl(x, 9, x + 3, 25, 'yYZ');
    for (const x of [8, 16]) c.cyl(x, 6, x + 3, 8, 'yYZ').cyl(x + 4, 8, x + 7, 8, 'yYZ');
    // the arch in it
    c.E(15.5, 26, 5.6, 10.4, 'Q').E(15.5, 26, 4.2, 8.8, 'q').E(15.5, 27, 2.6, 6, 'K', 'q').R(0, 33, W - 1, 33, '.');
    // two towers: blue tubes, a red cone on each, a gold ball on top
    for (const x of [2, 24]) {
      c.cyl(x, 10, x + 5, 25, 'qQB').R(x, 17, x + 5, 17, 'q');
      c.P([[x - 1, 10], [x + 3, 2], [x + 7, 10]], 'R').L(x, 9, x + 2, 3, 's').L(x + 5, 9, x + 3, 4, 'r').S('Y', x + 2, 1, x + 3, 1).S('Z', x + 2, 1);
    }
    // the bed you bounce on, along the front: fat red and yellow tubes, lit on top, dark underneath
    for (let k = 0; k < 6; k++) c.cyl(1 + k * 5, 26, 5 + k * 5, 32, k % 2 ? 'yYZ' : 'rRs');
    repaint(c, 'RsYZ', 'rRyY', 1, 32, 30, 32);
    repaint(c, 'rRyY', 'RsYZ', 1, 26, 30, 26);
    return c.rows();
  },

  // 3 x 1, head to the west: a giant caterpillar, humped like an inchworm
  caterpillar: () => {
    const [W, H] = [48, 22];
    const c = canvas(W, H);
    const part = () => canvas(W, H);
    // six round segments, laid from the tail in toward the head, humped in the middle
    const ys = [15.5, 13, 10.5, 10.5, 13, 15.5];
    for (let k = 5; k >= 0; k--) {
      const [x, y] = [13.5 + k * 5.5, ys[k]];
      const seg = part().ball(x, y, 4.1, 4.1, k % 2 ? 'abcd' : 'bcde');
      seg.S('Y', Math.round(x), Math.round(y) + 1, Math.round(x) + 1, Math.round(y) + 1);
      // feet under the ones that touch the ground
      if (k === 0 || k === 5) seg.R(Math.round(x) - 2, 19, Math.round(x) - 1, 20, 'a').R(Math.round(x) + 1, 19, Math.round(x) + 2, 20, 'a');
      if (k === 4) seg.R(Math.round(x) - 1, 16, Math.round(x), 20, 'a');
      lay(c, seg);
    }
    // the head: bigger and paler, a wide eye, a smile, a pink cheek
    const head = part().ball(7, 13.5, 5.6, 5.6, 'bcde');
    head.E(5, 12, 1.8, 2, 'w').S('K', 4, 12, 4, 13).S('a', 3, 16, 4, 17, 5, 17, 6, 16).S('G', 8, 15, 9, 15);
    lay(c, head);
    // two feelers with orange tips
    c.L(6, 8, 4, 4, 'a').L(9, 8, 11, 4, 'a').S('f', 3, 2, 4, 2, 3, 3, 4, 3, 11, 2, 12, 2, 11, 3, 12, 3).S('F', 3, 2, 11, 2);
    return c.rows();
  },

  // one square of river, with an end on either bank: a small arched footbridge, seen from the side
  bridge: () => {
    const c = canvas(28, 14);
    // how high the deck is at a column: it rises to the middle
    const deck = (x) => 9 - Math.round(4 * Math.sin(((x - 1) / 25) * Math.PI));
    // a stone footing on either bank
    c.R(1, 9, 4, 12, '7').R(1, 9, 4, 9, '8').R(23, 9, 26, 12, '6').R(23, 9, 26, 9, '7').S('6', 4, 12, 3, 12).S('5', 26, 12, 25, 12);
    // the handrail, and the posts that hold it
    for (let x = 1; x <= 26; x++) c.S(x < 14 ? '4' : '3', x, deck(x) - 4);
    for (let x = 1; x <= 26; x += 5) c.R(x, deck(x) - 4, x, deck(x), '2');
    // the deck of planks, arching over the water: lit on top, dark underneath
    for (let x = 1; x <= 26; x++) {
      c.S('4', x, deck(x)).S(x % 3 === 0 ? '2' : '3', x, deck(x) + 1);
      if (x >= 5 && x <= 22) c.S('2', x, deck(x) + 2);
    }
    return c.rows();
  },
};
