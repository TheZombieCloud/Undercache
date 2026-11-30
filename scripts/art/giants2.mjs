// Ten more giants: three squares wide (48 pixels) by two deep, standing on their bottom row.
// Each is drawn a pixel inside its canvas, so the outline has room. draw.mjs says how the art looks.
// Look at them with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs giants2
import { canvas } from './draw.mjs';

/** A giant's canvas: 48 wide, and at most 50 tall (two squares and the rise above them). */
const C = (h = 50) => canvas(48, h);
const TAU = Math.PI * 2;

/** The 4 x 4 ordered dither that draw.mjs uses, from -0.5 to 0.5. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;

/** The tone of a ramp (letters, dark to light) for a brightness from 0 to 1. `soft` dithers where two tones meet. */
const tone = (ramp, light, x = 0, y = 0, soft = 0) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(light * ramp.length + dither(x, y) * soft)))];

/** Repaints every pixel that holds one of `mask` with a tone of `ramp`, as bright as light(x, y) says. */
const shade = (c, mask, ramp, light, soft = 0) => {
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (mask.includes(c.get(x, y))) c.S(tone(ramp, light(x, y), x, y, soft), x, y);
  return c;
};

/** The shadow under a ledge: `from` turns to `to` wherever one of `ledge` is within `n` pixels above it. */
const cast = (c, from, to, ledge, n = 1) => {
  const hit = [];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    if (c.get(x, y) !== from) continue;
    for (let k = 1; k <= n; k++) if (ledge.includes(c.get(x, y - k))) { hit.push(x, y); break; }
  }
  return c.S(to, ...hit);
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

/** A round limb along a bent line, `r0` thick at its start and `r1` at its end, lit from the top left: [dark, middle, light]. */
const limb = (c, pts, r0, r1, [lo, mid, hi]) => {
  const steps = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) steps.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  const at = (k) => r0 + ((r1 - r0) * k) / Math.max(1, steps.length - 1);
  steps.forEach(([x, y], k) => c.E(x, y, at(k), at(k), mid));
  steps.forEach(([x, y], k) => c.E(x + at(k) * 0.4, y + at(k) * 0.45, at(k) * 0.55, at(k) * 0.55, lo, [mid]));
  steps.forEach(([x, y], k) => c.E(x - at(k) * 0.35, y - at(k) * 0.45, at(k) * 0.5, at(k) * 0.5, hi, [mid]));
  return c;
};

export const GIANTS2 = {
  // A red barn with a gambrel roof. Its doors are in the middle of the south side.
  barn: () => {
    const c = C(50);
    // The west half, mirrored further down. The gambrel roof seen end on: a band of slate.
    c.P([[2, 28], [9, 12], [27, 2.1], [27, 28]], 'I');
    // under it the gable and the wall, in red boards
    c.P([[5, 28], [5, 25], [11, 15], [27, 5.7], [27, 28]], 'R').R(5, 27, 27, 48, 'R');
    // the roof's edge catches the light on top, is dark underneath, and throws a shadow on the boards
    c.bevel('I', 'J', 'i');
    cast(c, 'R', 'r', 'iIJ', 2);
    // seams between the boards, and the lit corner of the wall
    for (let x = 8; x <= 20; x += 4) c.R(x, 9, x, 46, 'r', 'R');
    c.R(5, 28, 5, 46, 's', 'R');
    // a footing of stone
    c.R(5, 47, 23, 48, '6').R(5, 47, 23, 47, '7');
    // a window with four panes
    c.R(7, 31, 13, 37, 'w').R(8, 32, 12, 36, 'u').R(10, 32, 10, 36, 'w').R(8, 34, 12, 34, 'w').S('U', 8, 32, 11, 32);
    // one leaf of the big doors: white rails, a cross brace in the lower half
    c.R(15, 29, 23, 48, 'w').R(16, 30, 23, 37, 'R').R(16, 39, 23, 48, 'R');
    c.L(16, 39, 22, 48, 'w').L(22, 39, 16, 48, 'w').R(23, 30, 23, 48, 'r').R(19, 30, 19, 37, 'r');
    // the hayloft door, with hay in it
    c.R(19, 13, 23, 21, 'w').R(20, 14, 23, 20, 'N').R(20, 17, 23, 20, '4').S('4', 21, 16, 23, 16).S('Y', 20, 17, 22, 18).S('y', 21, 20, 23, 19);
    // the cupola on the ridge
    c.R(21, 3, 23, 6, 'w').R(23, 4, 23, 5, 'i').R(20, 2, 23, 2, 'I').R(22, 1, 23, 1, 'I');
    c.mirror();
    // the east slope of the roof and the east corner of the wall are in shade
    c.swap('I', 'i', 24, 0, 47, 28).swap('J', 'I', 24, 0, 47, 28).swap('w', 'W', 25, 3, 26, 6);
    c.swap('s', 'r', 40, 27, 43, 48).R(41, 28, 41, 46, 'r', 'R').swap('6', '5', 33, 47, 43, 48).swap('7', '6', 33, 47, 43, 48).swap('w', 'W', 32, 29, 32, 48);
    // wisps of hay hang over the sill
    c.S('Y', 21, 22, 26, 22, 27, 23);
    return c.rows();
  },

  // The sphinx lies facing west: head and paws at the west end, haunch and tail at the east.
  sphinx: () => {
    const c = C(40);
    const part = () => C(40);
    const stone = '234S';
    const leg = ['3', '4', 'S'];
    // the long back
    c.ball(30, 25.5, 15.5, 9.5, stone, { dither: true });
    // the tail, curled up over the rump
    limb(c, [[43, 33], [45, 28], [44, 23], [41, 20.5]], 1.3, 1.1, ['2', '3', '4']);
    // the haunch, and the hind paw out in front of it
    lay(c, part().ball(38, 27, 7.5, 8, stone, { dither: true }));
    lay(c, limb(part(), [[37, 32.5], [28.5, 32.5]], 2.4, 2.2, leg));
    // the chest, upright
    lay(c, part().ball(17, 25, 6.5, 10, stone, { dither: true }));
    // the forelegs stretched out to the west, with toes
    lay(c, limb(part(), [[17, 31.5], [4.2, 31.5]], 3.2, 2.8, leg));
    c.S('2', 3, 32, 3, 33, 5, 32, 5, 33);
    // the head, in its own part: first the striped headcloth, a wing behind the face
    const head = part();
    head.P([[9, 6], [12, 2], [19, 1], [24, 5], [26, 13], [27, 22], [18, 22], [17, 12]], '#');
    for (let y = 0; y < 24; y++) for (let x = 0; x < 30; x++) {
      if (head.get(x, y) !== '#') continue;
      const gold = Math.floor(Math.hypot(x - 11, y - 11) / 2) % 2 === 0;
      head.S(gold ? (x > 22 ? 'y' : 'Y') : x > 22 ? 'q' : 'Q', x, y);
    }
    // the face in profile, looking west: lit brow and nose, a shaded jaw
    head.P([[9, 5], [14, 5], [17, 8], [17, 16], [13, 19.5], [9, 19.5], [8, 17], [8, 16], [7, 15], [8, 14], [6, 13], [6, 12], [8, 10], [8, 7]], '4');
    head.R(9, 6, 13, 8, 'S', '4').S('S', 8, 10, 7, 11, 7, 12, 8, 11).R(12, 17, 16, 19, '3', '4').R(15, 9, 16, 16, '3', '4');
    // the long eye under its brow, the mouth
    head.S('o', 10, 10, 11, 10).S('2', 9, 9, 10, 9, 11, 9, 12, 10, 8, 15, 9, 15);
    // the gold band over the brow with its cobra, the lappet hanging in front of the shoulder, the beard
    head.R(8, 4, 14, 5, 'Z').S('Y', 7, 3, 7, 4, 13, 5, 14, 5);
    for (let y = 13; y <= 24; y++) head.R(13, y, 17, y, y % 4 < 2 ? 'Y' : 'Q').S(y % 4 < 2 ? 'Z' : 'B', 13, y);
    for (let y = 20; y <= 23; y++) head.R(8, y, 9, y, y % 2 ? 'Q' : 'Y');
    lay(c, head);
    // the plinth it lies on: one long slab of the same stone
    c.R(1, 35, 46, 38, '3').R(1, 35, 46, 35, 'S').R(1, 38, 46, 38, '2').R(40, 36, 46, 37, '2');
    for (let x = 9; x < 40; x += 10) c.R(x, 36, x, 37, '2');
    return c.rows();
  },

  // A ferris wheel: eight cars on a rim, on two legs.
  ferris: () => {
    const c = C(50);
    const [mx, my, r] = [23.5, 21.5, 19.5];
    // the legs that carry the axle, behind the wheel: the west one in the light
    c.L(mx - 1, my, 9, 46, 'I', 2).L(mx - 2, my, 8, 46, 'J').L(mx + 1, my, 38, 46, 'i', 2).L(mx, my, 37, 46, 'I');
    // the platform under it, with steps up in the middle
    c.R(5, 46, 42, 48, '6').R(5, 46, 42, 46, '8').R(30, 47, 42, 48, '5').R(19, 47, 28, 48, '7').R(19, 47, 28, 47, '8');
    // the rim: bright where the light falls, darker round the south east
    c.arc(mx, my, r, r, 0, TAU, 'J', 2).arc(mx, my, r, r, -0.5, 2.3, 'I', 2).arc(mx, my, r, r, 3.4, 4.6, '8');
    // a smaller hoop inside it
    c.arc(mx, my, 11, 11, 0, TAU, 'I').arc(mx, my, 11, 11, 3.2, 4.8, 'J');
    // eight cars, each its own paint: a pale roof, a window, a dark floor
    const paints = ['rRs', 'yYZ', 'qQB', 'bcd', 'gMG', 'OfF', 'vPL', 'uUV'];
    paints.forEach(([lo, mid, hi], k) => {
      const a = Math.PI / 8 + (k * Math.PI) / 4;
      const x = Math.round(mx + Math.cos(a) * r) - 2;
      const y = Math.round(my + Math.sin(a) * r) + 1;
      c.R(x, y, x + 4, y + 4, mid).R(x, y, x + 4, y, hi).R(x + 1, y + 1, x + 3, y + 2, 'V').S('w', x + 1, y + 1).R(x, y + 4, x + 4, y + 4, lo).R(x + 4, y + 1, x + 4, y + 3, lo);
    });
    // the hub
    c.ball(mx, my, 3.4, 3.4, 'yYZ').S('y', 23, 21, 24, 22);
    // the spokes are wires: thin dark lines, drawn after the outline so they stay thin
    c.outline();
    for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; c.L(mx + Math.cos(a) * 4, my + Math.sin(a) * 4, mx + Math.cos(a) * (r - 1), my + Math.sin(a) * (r - 1), 'o', 1, '.'); }
    return c.rows({ outline: false });
  },

  // The big top: a round striped tent. The way in is in the middle of the south side.
  bigtop: () => {
    const c = C(48);
    const mid = 23.5;
    // 1 at the middle of a round thing `half` wide, 0 at its edge
    const round = (x, half) => Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2));
    // the paint of a column: nine stripes counted round the tent, lit on the west and in shade on the east
    const paint = (x, half) => {
      const k = Math.min(8, Math.floor((Math.asin(Math.max(-1, Math.min(1, (x - mid) / half))) / Math.PI + 0.5) * 9));
      return k % 2 === 0 ? (k > 4 ? 'r' : 'R') : k === 7 ? 'x' : k === 5 ? 'W' : 'w';
    };
    // the wall: a drum whose foot curves toward us
    for (let x = 4; x <= 43; x++) for (let y = 24; y <= Math.round(43 + 3 * round(x, 20)); y++) c.S(paint(x, 20), x, y);
    // the roof: a sagging cone, its edge curving the same way
    for (let y = 6; y <= 27; y++) {
      const half = y <= 23 ? 0.6 + 21 * ((y - 6) / 17) ** 1.2 : 21.6;
      for (let x = 1; x <= 46; x++) if (Math.abs(x - mid) <= half && y <= 23.4 + 3 * round(x, 21.6)) c.S(paint(x, half), x, y);
    }
    c.S('s', 13, 17, 12, 18, 11, 19, 10, 20, 9, 21);
    // a scalloped gold valance round the edge of the roof, and its shadow on the wall
    for (let x = 2; x <= 45; x++) {
      const y = Math.round(23.4 + 3 * round(x, 21.6));
      const gold = x > 34 ? 'y' : 'Y';
      c.S(x < 22 ? 'Z' : gold, x, y).S(gold, x, y + 1);
      if (x % 4 !== 1) c.S(x > 30 ? 'y' : gold, x, y + 2);
    }
    cast(c, 'W', 'x', 'yYZ', 2);
    cast(c, 'w', 'W', 'yYZ', 2);
    cast(c, 'R', 'r', 'yYZ', 2);
    // the way in: the flaps drawn back from a dark doorway, sawdust on the floor inside
    c.P([[24, 30], [18.5, 47], [29.5, 47]], 'K', 'rRswWx').L(23, 31, 19, 46, 'Y', 1, 'K').L(24, 31, 28, 46, 'y', 1, 'K').R(21, 45, 26, 46, 'y', 'K').R(22, 46, 25, 46, '4', 'y');
    // the pole, and a pennant flying east
    c.R(23, 2, 23, 6, '3').R(24, 2, 24, 6, '2').P([[25, 1], [34, 3.5], [25, 6]], 'Q').L(25, 1, 31, 3, 'B').S('Z', 23, 1).S('Y', 24, 1);
    return c.rows();
  },

  // A temple: six columns under a gable. The steps and the door are in the middle of the south side.
  temple: () => {
    const c = C(46);
    // The west half, mirrored further down. Three steps: lit treads, shaded risers.
    c.R(1, 43, 23, 43, '8').R(1, 44, 23, 44, '6').R(3, 41, 23, 41, '8').R(3, 42, 23, 42, '6').R(5, 39, 23, 39, '8').R(5, 40, 23, 40, '6');
    // the wall of the inner room, in shadow behind the columns, and its doorway
    c.R(6, 19, 23, 38, '5').R(6, 19, 23, 21, 'i').R(21, 24, 23, 38, '6').R(22, 25, 23, 38, 'K');
    // the beam the roof rests on, carved along its middle, and the cornice over it
    c.R(4, 15, 23, 18, '7').R(4, 15, 23, 15, '8').R(4, 18, 23, 18, '6').R(2, 13, 23, 13, '8').R(2, 14, 23, 14, '7');
    for (let x = 6; x <= 22; x += 4) c.R(x, 16, x + 1, 17, '6');
    // the gable: a raking cornice round a sunk field
    c.P([[2, 13], [24, 2.5], [24, 13]], '8').P([[8, 13], [24, 5.3], [24, 13]], '6');
    c.mirror();
    // the east slope of the gable is in shade, and a gold disc hangs in its field
    c.swap('8', '7', 24, 2, 46, 12).ball(23.5, 9.2, 2.6, 2.6, 'yYZ').S('Y', 23, 1, 24, 1);
    // six columns: lit on the west, a capital and a foot, the beam's shadow across their tops
    for (const x of [6, 12, 18, 27, 33, 39]) {
      c.R(x, 20, x, 37, '8').R(x + 1, 20, x + 1, 37, '7').R(x + 2, 20, x + 2, 37, '6');
      c.R(x - 1, 19, x + 3, 19, '8').S('6', x + 3, 19).R(x - 1, 38, x + 3, 38, '7').S('8', x - 1, 38).S('5', x + 3, 38);
      c.S('7', x, 20).S('6', x + 1, 20).S('5', x + 2, 20);
    }
    // the east ends of the steps fall away from the light, and grass grows in the corners
    c.swap('8', '7', 40, 39, 46, 44).S('c', 1, 44, 2, 44, 45, 44).S('b', 46, 44, 3, 44);
    return c.rows();
  },

  // The whale lies facing west: head to the west, flukes raised at the east end, blowing.
  whale: () => {
    const c = C(36);
    const part = () => C(36);
    const hide = 'quuU';
    // the tail: a thick stock rising to the east, and the two lobes of the flukes
    limb(c, [[30, 24], [38, 21], [43, 15]], 6.5, 2.4, ['q', 'u', 'U']);
    c.P([[42, 16], [38, 10], [37.5, 5], [41, 7], [43, 10.5], [44.5, 7], [46.9, 3.5], [46.9, 9], [45, 16]], 'u');
    c.S('U', 38, 5, 38, 6, 39, 6, 40, 7, 41, 8, 46, 4, 45, 6, 45, 5).S('q', 46, 8, 46, 9, 45, 11, 45, 12, 44, 13, 40, 11, 41, 13);
    // the body: one great round form, flat on the sand
    lay(c, part().ball(19, 21.5, 18, 12.5, hide), null);
    c.S('V', 8, 14, 9, 13, 10, 12, 11, 12, 13, 11);
    // the pale belly under a long jaw, pleated at the throat
    const jaw = (x) => 27 + 0.012 * (x - 10) ** 2;
    for (let x = 1; x <= 36; x++) for (let y = Math.ceil(jaw(x)); y <= 34; y++) if (hide.includes(c.get(x, y))) c.S(y >= 33 ? 'U' : x < 12 && y < 31 ? 'C' : 'V', x, y);
    for (let x = 4; x <= 25; x += 3) c.L(x, Math.ceil(jaw(x)) + 1, x + 1, 33, 'U', 1, 'VC');
    // the line of the mouth, turning up in a smile under the eye
    for (let x = 1; x <= 16; x++) c.S('q', x, Math.ceil(jaw(x)) - 1);
    c.S('q', 17, 26, 18, 25);
    // the eye
    c.R(14, 21, 15, 22, 'K').S('w', 14, 21);
    // the flipper
    const fin = part().P([[19, 28], [27, 27], [30, 31], [26, 34], [21, 31.5]], 'u');
    fin.S('U', 20, 28, 21, 28, 22, 28, 23, 27, 24, 27, 25, 27).S('q', 23, 32, 24, 32, 25, 33, 26, 33, 27, 32, 28, 31, 22, 31);
    lay(c, fin);
    // the spout: a jet from the blowhole that parts and falls either side
    c.R(11, 5, 12, 9, 'V').arc(8.5, 5.5, 3, 3.5, Math.PI, TAU, 'V', 2).arc(14.5, 5.5, 3, 3.5, Math.PI, TAU, 'V', 2);
    c.S('V', 5, 7, 18, 7, 6, 6, 17, 6).S('w', 7, 3, 8, 2, 9, 2, 11, 6, 11, 7, 13, 3, 14, 2).S('U', 12, 8, 12, 9, 16, 3, 17, 5, 18, 7, 10, 4);
    return c.rows();
  },

  // A moon lander: a gold foil box on splayed legs, a grey cabin on top.
  lander: () => {
    const c = C(46);
    // The west half, mirrored further down. A footpad, a main strut to it, and a brace from higher up.
    c.R(1, 43, 8, 44, 'I').R(1, 43, 8, 43, 'J').L(13, 30, 5, 42, 'J', 2).L(9, 24, 6, 36, 'I');
    // the engine bell under the middle
    c.P([[18, 31], [24, 31], [24, 39], [16, 39]], 'i');
    // the descent stage: an eight sided box wrapped in gold foil
    c.P([[10, 20], [24, 20], [24, 32], [10, 32], [7, 29], [7, 23]], 'Y');
    // the cabin on top of it: a faceted grey shell with a three cornered window and half the hatch
    c.P([[14, 20], [14, 11], [18, 6], [24, 6], [24, 20]], '7').P([[16, 9], [22, 9], [22, 15]], 'u').R(21, 16, 23, 19, '5').R(22, 17, 23, 19, 'i');
    // a cluster of thrusters on its shoulder, and the docking port on top
    c.R(11, 9, 13, 11, 'I').S('i', 12, 10).R(21, 4, 23, 5, '6');
    c.mirror();
    // light: the west facets bright, the east ones dark
    c.P([[14, 20], [14, 11], [18, 6], [20, 6], [18, 20]], '8', '7').P([[29, 6], [33, 11], [33, 20], [30, 20]], '6', '7').S('V', 17, 9, 18, 9, 18, 10, 27, 9);
    c.R(7, 23, 11, 29, 'Z', 'Y').R(36, 23, 40, 29, 'y', 'Y').R(12, 20, 35, 20, 'Z', 'Y').R(10, 31, 37, 31, 'y', 'Y').speckle('Z', 'Y', 9, 3).speckle('y', 'Y', 9, 7);
    c.swap('J', 'I', 30, 21, 47, 44).P([[18, 31], [22, 31], [20, 39], [16, 39]], 'I', 'i').swap('I', 'i', 34, 9, 37, 11).swap('6', '5', 24, 4, 26, 5);
    // a black panel and a small striped flag on the foil
    c.R(27, 23, 33, 28, 'i').R(27, 23, 33, 23, 'I').R(12, 24, 16, 26, 'R').R(12, 25, 16, 25, 'w');
    // the leg in front, with the ladder down it, and its pad
    c.R(22, 32, 25, 42, 'J').R(23, 32, 24, 42, 'i');
    for (let y = 33; y <= 41; y += 2) c.R(23, y, 24, y, 'J');
    c.R(20, 43, 27, 44, 'I').R(20, 43, 27, 43, 'J');
    // a dish aerial on the east shoulder and a rod on the west
    c.L(28, 6, 32, 3, 'I').ball(34.5, 3, 2.6, 2.2, 'IJ8').L(17, 6, 14, 2, 'I').S('J', 13, 1, 14, 1);
    return c.rows();
  },

  // A crater: a ring of thrown earth round a dark hole, a hot stone at the bottom, smoke rising.
  crater: () => {
    const c = C(44);
    const mx = 23.5;
    // how far out a pixel is against an ellipse about the middle: 1 on its edge
    const out = (x, y, cy, rx, ry) => Math.hypot((x - mx) / rx, (y - cy) / ry);
    for (let y = 16; y <= 42; y++) for (let x = 1; x <= 46; x++) {
      if (out(x, y, 30, 22.6, 12.4) > 1) continue;
      // 1 where the ground faces the sun in the north west, -1 where it faces away
      const [dx, dy] = [(x - mx) / 22.6, (y - 29) / 12.4];
      const sun = -(dx * 0.6 + dy * 0.8) / Math.max(0.01, Math.hypot(dx, dy));
      const crest = out(x, y, 28, 17.5, 8.6);
      // the outer slope, the crest, the wall inside (lit on the side away from the sun), the bottom
      if (crest > 1.08) c.S(tone('Nnm4', 0.5 + sun * 0.45, x, y, 0.6), x, y);
      else if (crest > 0.94) c.S(sun > 0.1 ? 'S' : sun > -0.5 ? '4' : 'm', x, y);
      else if (out(x, y, 30.5, 12, 5) > 1) c.S(tone('KNnm', 0.42 - sun * 0.45, x, y, 0.6), x, y);
      else c.S('K', x, y);
    }
    // the glow of the stone on the floor of the hole, and the stone itself, cracked and red hot
    c.E(mx, 31.5, 8, 3, 'r', 'K').E(mx, 31.8, 5.5, 2, 'O', 'Kr');
    c.ball(mx, 29.5, 4.2, 3.2, 'KiIJ').S('F', 22, 29, 23, 30, 25, 28).S('O', 21, 30, 24, 31, 26, 29, 23, 28).S('f', 22, 32, 25, 32);
    // boulders thrown out onto the rim
    c.ball(9, 21.6, 2.8, 2.3, '5678').ball(37.5, 22.4, 2.5, 2.1, '5678').ball(4.6, 31, 2.3, 1.9, '5678').ball(41.5, 35.5, 2.7, 2.1, '5678').ball(16, 40.4, 2.6, 1.7, '5678');
    // smoke climbing from the hole, puff over puff
    lay(c, C(44).ball(22, 23.5, 2.8, 2.6, '678'));
    lay(c, C(44).ball(25.2, 18, 3.6, 3.2, '678'));
    lay(c, C(44).ball(22.4, 11.6, 4.2, 3.8, '6788'));
    lay(c, C(44).ball(26.4, 5.4, 3.8, 3.4, '6788'));
    return c.rows();
  },

  // A greenhouse of white frames and glass, plants inside. Its door is in the middle of the south side.
  greenhouse: () => {
    const c = C(44);
    // the glass of the gable and the wall: brightest toward the sun
    c.P([[3, 21], [23.5, 4], [45, 21]], '#').R(3, 21, 44, 39, '#');
    shade(c, '#', 'UVVC', (x, y) => 0.95 - (x + y * 1.3) / 95, 0.25);
    // what grows inside, seen through it: bushes, a tall palm, tomatoes, pots on the ground
    c.ball(10.5, 34.5, 5.2, 4.6, 'abcd').ball(36, 33.5, 5.6, 5.4, 'abcd').ball(15.5, 27, 3.2, 2.8, 'bcd').ball(31, 27.5, 2.8, 2.4, 'bcd');
    c.R(15, 29, 15, 38, 'b').R(31, 29, 31, 38, 'b').S('R', 9, 33, 12, 35, 34, 31, 38, 34, 36, 36).S('s', 9, 32, 34, 30).S('Y', 13, 32, 33, 35);
    c.R(8, 38, 13, 39, 'f').R(33, 38, 39, 39, 'f').R(14, 38, 16, 39, 'n').R(30, 38, 32, 39, 'n');
    // glints across the panes
    c.L(6, 37, 10, 33, 'C').L(12, 30, 16, 26, 'C').L(34, 29, 38, 25, 'V').L(38, 37, 41, 34, 'V').L(8, 28, 11, 25, 'w').L(13, 17, 18, 12, 'w').L(27, 16, 31, 12, 'C');
    // The frame, west half first: the corner post, the rafter, the rails and the glazing bars.
    c.R(3, 21, 4, 39, 'w').L(3, 21, 23, 5, 'w', 2).R(3, 21, 23, 21, 'w').R(3, 31, 23, 31, 'w').R(10, 22, 10, 39, 'w').R(17, 22, 17, 39, 'w');
    c.R(23, 6, 23, 20, 'w').R(14, 13, 23, 13, 'w').R(14, 13, 14, 20, 'w');
    // the low brick wall it stands on, under a stone coping
    c.R(3, 39, 23, 39, 'W').R(3, 40, 23, 42, 'm').R(3, 41, 23, 41, 'n');
    for (let x = 4; x <= 23; x += 4) c.S('n', x, 40, x + 2, 42);
    // one leaf of the door: darker glass over a panel, in a white frame
    c.R(19, 25, 23, 42, 'w').R(20, 26, 22, 34, 'U').R(20, 36, 22, 41, 'W').S('V', 20, 26, 21, 26, 20, 27).S('Y', 22, 35);
    // the finial at the top of the gable
    c.R(23, 2, 23, 4, 'w').S('Z', 23, 1);
    // mirror the frame, the wall and the door, and leave the glass and the plants as they are
    for (let y = 0; y < 44; y++) for (let x = 0; x < 24; x++) if ('wWmnUYZ'.includes(c.get(x, y)) && (x >= 19 || !'UYZ'.includes(c.get(x, y)))) c.S(c.get(x, y), 47 - x, y);
    // the east side of the frame is in shade
    c.swap('w', 'W', 43, 21, 44, 39).swap('w', 'x', 44, 21, 44, 39).L(44, 21, 24, 5, 'W', 1, 'w').swap('W', 'x', 25, 36, 27, 41).swap('m', 'n', 40, 40, 44, 42).S('y', 24, 1);
    return c.rows();
  },

  // A pagoda of three roofs with upswept corners. Its door is in the middle of the south side.
  pagoda: () => {
    const c = C(50);
    // The west half, mirrored further down. One roof: `ridge` and `eave` are how far its top and its edge reach from the middle.
    const roof = (top, ridge, eave) => {
      const reach = [ridge, ridge + Math.round((eave - ridge) * 0.25), ridge + Math.round((eave - ridge) * 0.55), eave, eave - 3];
      reach.forEach((w, row) => c.R(24 - w, top + row, 23, top + row, row === 0 ? 's' : row === 4 ? 'r' : 'R'));
      // tiles in rows, the corner swept up to a gold tip, and the brackets in shadow under the eave
      for (let x = 22; x > 24 - eave + 3; x -= 3) c.R(x, top + 2, x, top + 3, 'r');
      c.S('Y', 23 - eave, top + 2, 24 - eave, top + 3).R(24 - eave + 6, top + 5, 23, top + 5, 'N');
    };
    // one storey: a pale wall between red posts, in the roof's shadow at the top
    const storey = (top, foot, half) => c.R(24 - half, top, 23, foot, 'W').R(24 - half, top, 23, top, 'x').R(24 - half, top, 24 - half, foot, 'R').S('w', 25 - half, top + 1, 25 - half, top + 2);
    roof(9, 6, 12);
    storey(15, 19, 5);
    roof(20, 10, 17);
    storey(26, 31, 8);
    roof(32, 13, 22);
    storey(38, 45, 12);
    // windows on each floor, and half the door at the bottom
    c.R(22, 16, 23, 18, 'N').R(19, 27, 20, 30, 'N').R(23, 26, 23, 31, 'R').R(15, 39, 17, 43, 'N').R(16, 39, 16, 43, 'R').R(14, 41, 18, 41, 'R');
    c.R(20, 38, 23, 45, 'R').R(21, 39, 23, 45, 'N').S('Y', 23, 42);
    // the stone base, a step wider at the bottom
    c.R(9, 46, 23, 46, '8').R(7, 47, 23, 47, '7').R(7, 48, 23, 48, '6').R(19, 47, 19, 48, '5');
    // the spire: a gold rod with rings and a ball
    c.R(23, 2, 23, 8, 'Y').R(22, 4, 23, 4, 'Y').R(22, 6, 23, 6, 'Y').S('Z', 23, 1, 22, 4, 22, 6);
    c.mirror();
    // the east side is in shade: roofs, posts, walls, base and spire
    for (const [top, eave] of [[9, 12], [20, 17], [32, 22]]) c.swap('R', 'r', 24 + Math.round(eave * 0.5), top, 47, top + 4).swap('s', 'R', 24, top, 47, top);
    c.swap('R', 'r', 24, 14, 36, 19).swap('R', 'r', 24, 26, 36, 31).swap('R', 'r', 27, 38, 36, 45).swap('W', 'x', 33, 39, 34, 45).swap('W', 'x', 30, 27, 30, 31);
    c.swap('8', '7', 33, 46, 40, 46).swap('7', '6', 33, 47, 40, 47).swap('6', '5', 33, 48, 40, 48).swap('Y', 'y', 24, 2, 25, 8).S('Y', 24, 1);
    return c.rows();
  },
};
