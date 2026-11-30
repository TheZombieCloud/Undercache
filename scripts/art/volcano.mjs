// The volcano world: a burning island. Ash on the ground, lava where the water would be, charred trees.
// Sixteen pixels to a square. draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs volcano
import { canvas, frames } from './draw.mjs';

/** The two ground colours of this world, for the preview sheet. */
export const GROUND = ['#6f6763', '#4d464b'];

/**
 * Every thing of this world: its plain name, the ground it likes ('.' shore, 'g' open ground,
 * 't' woods, 'r' rock), its shape if it stands on more than one square (rows from the north,
 * '#' a square it stands on), whether it moves (two frames), and what the drawing shows.
 */
export const VOLCANO_INFO = {
  lavapool: { name: "Lava pool", home: ['r', 'g'], moves: true, draw: "a small pool of glowing lava in a ring of black rock, a bubble on its surface" },
  obsidian: { name: "Obsidian", home: ['r'], draw: "a cluster of sharp black glassy shards with purple and blue glints on their edges" },
  salamander: { name: "Fire salamander", home: ['r', 'g'], draw: "a black salamander with bright yellow spots, facing west, tail curled" },
  phoenix: { name: "Phoenix", home: ['r'], moves: true, draw: "a fire bird on a nest of embers, wings half raised, tail of flame" },
  hydrant: { name: "Fire hydrant", home: ['g', '.'], draw: "a red fire hydrant with silver caps: out of place and unmistakable" },
  forge: { name: "Forge", home: ['g', 'r'], moves: true, draw: "a blacksmith forge: a stone hearth with glowing coals and a pair of bellows" },
  golem: { name: "Rock golem", home: ['r', 'g'], draw: "a squat creature made of boulders with glowing orange cracks and two bright eyes" },
  chimney: { name: "Smoking chimney", home: ['r'], moves: true, draw: "a tall crooked chimney of dark rock rising from the ground with grey smoke at its top" },
  imp: { name: "Imp", home: ['r', 'g'], draw: "a small red imp with horns, little wings and a pointed tail, grinning" },
  ruby: { name: "Giant ruby", home: ['r', 'g'], draw: "one huge cut ruby standing on its point in a little pile of rock, bright facets" },
  thermometer: { name: "Thermometer", home: ['g', '.'], draw: "a giant thermometer standing upright, its red column right at the top" },
  fireworks: { name: "Fireworks", home: ['g', '.'], draw: "a crate of fireworks: striped rockets standing in a box, fuses out" },
  marshmallow: { name: "Marshmallow", home: ['g', '.'], draw: "a giant marshmallow on a stick leaning over a few embers, one side toasted brown" },
  sleepingdragon: { name: "Sleeping dragon", home: ['r', 'g'], shape: ['####', '####'], moves: true, draw: "a dragon asleep, curled, head at the west end resting on its claws, wings folded, a wisp of smoke from its nostrils" },
  causeway: { name: "Stone causeway", home: ['.', 'r'], shape: ['####'], draw: "a row of six sided basalt stepping stones of uneven height, four squares long, seen a little from above" },
};

/**
 * Black rock, dark to light. On ash this dark, a black thing only shows by its lit edges, so
 * everything of basalt, obsidian or charcoal here carries the two light tones along its top and left.
 */
const ROCK = 'KiIJ';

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

/** The points along a bent line, every half pixel: for tails, necks and smoke. */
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

/**
 * A round limb along a bent line, `r0` thick at its start and `r1` at its end, lit from the
 * top left: [dark, middle, light].
 */
const limb = (c, pts, r0, r1, [lo, mid, hi]) => {
  const steps = along(pts);
  const at = (k) => r0 + ((r1 - r0) * k) / Math.max(1, steps.length - 1);
  steps.forEach(([x, y], k) => c.E(x, y, at(k), at(k), mid));
  steps.forEach(([x, y], k) => c.E(x + at(k) * 0.4, y + at(k) * 0.45, at(k) * 0.55, at(k) * 0.55, lo, [mid]));
  steps.forEach(([x, y], k) => c.E(x - at(k) * 0.35, y - at(k) * 0.45, at(k) * 0.5, at(k) * 0.5, hi, [mid]));
  return c;
};

/** The drawings, by kind: () => rows. A thing that moves returns two frames of the same size: frames(c1, c2). */
export const VOLCANO = {
  lavapool: () => {
    // `burst` is the second frame: the big bubble has popped and a new one swells beside it.
    const pool = (burst) => {
      const c = canvas(19, 15);
      // the far side of the ring: lumps of black rock, lit along the top
      c.ball(4.5, 4.5, 3, 2.6, ROCK).ball(9, 3.8, 3.4, 2.9, ROCK).ball(13.5, 4.5, 3, 2.6, ROCK);
      c.ball(2.6, 7.6, 1.9, 2.6, ROCK).ball(15.4, 7.6, 1.9, 2.6, ROCK);
      // the lava: red at the rim, hotter toward the middle
      c.E(9, 7.6, 6.3, 3.4, 'O').E(9, 7.8, 5, 2.4, 'f').E(8.6, 7.6, 3.2, 1.3, 'F');
      // its glow on the rock behind it
      c.S('r', 5, 5, 6, 5, 12, 5, 13, 5, 3, 7, 15, 7);
      // the near side of the ring, in front of the lava
      c.ball(4.5, 11.4, 3.3, 2.2, ROCK).ball(9.6, 12, 3.2, 1.9, ROCK).ball(14.4, 11.4, 3.2, 2.2, ROCK);
      if (!burst) {
        // a fat bubble about to go
        c.R(6, 6, 9, 8, 'F').S('Z', 7, 6, 8, 6, 6, 7, 8, 7).S('w', 7, 7).S('f', 9, 8, 6, 8).S('O', 10, 7, 10, 8);
        c.S('Z', 11, 8, 12, 8);
      } else {
        // it has gone: a ring of spatter, and the next one rising to the east
        c.S('Z', 6, 6, 9, 6, 5, 8, 10, 8).S('f', 7, 7, 8, 7).S('F', 7, 6, 8, 6, 6, 7, 9, 7);
        c.R(11, 7, 12, 8, 'F').S('Z', 11, 7).S('w', 11, 7).S('Z', 7, 9, 8, 9);
      }
      return c;
    };
    return frames(pool(false), pool(true));
  },

  obsidian: () => {
    const c = canvas(19, 22);
    // one shard: a lit face on the west, a black face on the east, a bright edge where they meet
    const shard = ([tx, ty], left, right, foot, ridge, lit, edge, glint) => {
      c.P([[tx, ty], [left, foot], [ridge, foot]], lit).P([[tx + 1, ty], [ridge, foot], [right + 1, foot]], 'K').S(lit, tx, ty);
      c.L(tx, ty, ridge, foot - 1, edge).L(tx, ty, (tx * 2 + ridge) / 3, (ty * 2 + foot) / 3, glint);
    };
    shard([9, 1], 5, 13, 21, 8, 'v', 'P', 'L'); // the tall one in the middle
    shard([3, 7], 1, 7, 21, 3, 'i', 'Q', 'B'); // one leaning west
    shard([15, 9], 11, 17, 21, 14, 'v', 'P', 'L'); // one leaning east
    shard([6, 13], 3, 9, 21, 6, 'i', 'Q', 'B'); // two short ones in front
    shard([12, 15], 10, 15, 21, 12, 'v', 'P', 'L');
    // glints at the tips
    c.S('w', 9, 1, 3, 7, 12, 15);
    return c.rows();
  },

  salamander: () => {
    const c = canvas(19, 14);
    // seen from above, head to the west: the tail curls round to the north east
    c.paste([
      '....iii...iii......',
      '.....iI...iI..iII..',
      '......iI..ii.iI.iI.',
      '..III.iI..ii.i...i.',
      '.IIIIIIIIIIII....i.',
      '.iIiiiiiiiiiiii.ii.',
      '.iiiiiiiiiiiiiiii..',
      '.KiiiiKKKKKKKKK....',
      '..KKK.iK..iK.......',
      '.....iK....iK......',
      '....iiK....iiK.....',
    ], 0, 1);
    // bright yellow blotches down the back, on the head and the tail
    c.S('Y', 3, 5, 3, 6, 7, 5, 8, 5, 10, 7, 11, 7, 12, 5, 7, 7, 15, 6, 16, 3).S('Z', 2, 5, 7, 5, 12, 5);
    // an eye on either side of the head
    c.S('K', 2, 4, 2, 8);
    return c.rows();
  },

  phoenix: () => {
    // `up` is the second frame: wings a little higher, the flames leaning the other way.
    const bird = (up) => {
      const c = canvas(19, 22);
      const d = up ? 1 : 0;
      // the nest: a bowl of charred twigs with embers glowing in it
      c.E(8.5, 18, 7.5, 2.6, '1').R(2, 16, 15, 17, 'N').S('2', 2, 18, 5, 19, 9, 18, 12, 19, 14, 18);
      c.S('F', 3, 17, 7, 17, 12, 17).S('f', 4, 17, 8, 17, 13, 17, 15, 17, 10, 19).S('O', 5, 17, 14, 17, 6, 19, 3, 19);
      if (up) c.swap('F', 'f', 0, 16, 18, 21).S('F', 5, 17, 14, 17, 10, 19);
      // the tail: three plumes of flame streaming east
      c.L(11, 13, 16, 12 - d, 'f', 2).L(16, 12 - d, 17, 8 - d, 'f', 2).L(11, 14, 16, 15, 'O', 2).S('O', 17, 14 + d, 17, 13 + d);
      c.L(12, 13, 16, 11 - d, 'F').S('Z', 17, 8 - d, 17, 7 - d, 16, 10 - d).S('F', 16, 15, 17, 14 + d);
      // the far wing, then the near one, both half raised
      c.P([[7, 9], [8, 2 - d], [10, 1 - d], [11, 8]], 'O').S('f', 9, 1 - d, 9, 2 - d);
      c.P([[8, 10], [11, 3 - d], [14, 2 - d], [15, 5 - d], [13, 10]], 'f').L(11, 3 - d, 14, 2 - d, 'F').L(12, 4 - d, 14, 3 - d, 'F');
      c.S('Z', 14, 2 - d, 13, 2 - d).L(10, 9, 13, 9, 'O').S('O', 14, 6 - d, 14, 7 - d, 13, 8);
      // the body, breast to the west
      c.ball(8, 11.5, 3.6, 3.8, 'rOfF').S('Z', 5, 10, 5, 11, 6, 9);
      // the head, a hooked beak and a crest of three flames
      c.ball(5.5, 6.5, 2.5, 2.5, 'OfFZ').S('K', 5, 6).S('Y', 2, 6, 1, 7, 2, 7).S('y', 2, 8);
      c.S('F', 5, 3, 6, 2 - d, 7, 3).S('f', 7, 2, 6, 3).S('Z', 5, 2 - d);
      // legs
      c.S('y', 7, 15, 9, 15);
      return c;
    };
    return frames(bird(false), bird(true));
  },

  hydrant: () => {
    const c = canvas(17, 21);
    // the barrel
    c.cyl(5, 8, 11, 17, 'rRRs');
    // the bonnet: a dome with a rim under it
    c.ball(8, 6.4, 4.4, 4, 'rRs').R(3, 7, 13, 8, 'R').R(3, 7, 6, 7, 's').R(10, 8, 13, 8, 'r').R(3, 9, 13, 20, '.', ['.']);
    // the silver nut on top
    c.R(7, 1, 9, 2, 'J').S('8', 7, 1).S('I', 9, 2);
    // an outlet on either side, capped in silver
    c.R(3, 11, 4, 13, 'R').R(12, 11, 13, 13, 'r').S('s', 3, 11, 4, 11).R(1, 10, 2, 14, 'J').S('8', 1, 10, 1, 11).S('I', 2, 14, 1, 14).R(14, 10, 15, 14, 'I').S('J', 14, 10, 14, 11).S('i', 15, 14, 15, 13);
    // the big outlet at the front
    c.ball(8, 12, 2.4, 2.4, 'iIJ8').S('i', 8, 12);
    // the foot: a bolted flange
    c.R(4, 18, 12, 18, 'R').R(3, 19, 13, 19, 'r').S('s', 4, 18, 5, 18).S('r', 11, 18, 12, 18).S('J', 5, 19, 8, 19, 11, 19);
    return c.rows();
  },

  forge: () => {
    // `blow` is the second frame: the bellows squeezed shut and the coals flaring.
    const smithy = (blow) => {
      const c = canvas(19, 20);
      // the chimney stack behind the fire
      c.R(1, 1, 5, 9, '6').R(1, 1, 2, 9, '7').R(5, 1, 5, 9, '5').R(0, 1, 6, 2, '7').S('8', 1, 1, 2, 1).S('5', 3, 5, 4, 5, 2, 7, 3, 7);
      // the hearth: a block of stone
      c.R(1, 10, 10, 18, '6').R(1, 10, 10, 10, '8').R(1, 11, 1, 18, '7').R(10, 11, 10, 18, '5').R(2, 18, 10, 18, '5');
      c.R(2, 13, 9, 13, '5').R(2, 16, 9, 16, '5').S('5', 5, 11, 5, 12, 3, 14, 3, 15, 7, 14, 7, 15, 5, 17);
      // the coals on top of it
      c.R(2, 8, 9, 9, 'K').R(3, 7, 8, 7, 'K').S('O', 3, 8, 5, 9, 8, 8, 6, 7).S('f', 4, 8, 7, 9, 2, 9).S('F', 5, 8, 6, 8);
      if (blow) c.S('F', 4, 8, 7, 8, 6, 7).S('Z', 5, 8, 6, 8).S('F', 5, 7, 5, 6, 6, 5).S('f', 6, 6, 4, 7, 7, 7);
      // the bellows on a stand: nose to the fire
      const lift = blow ? 2 : 0;
      c.R(12, 13, 12, 18, '2').R(16, 13, 16, 18, '2').R(11, 12, 17, 12, '3').S('1', 12, 18, 16, 18);
      c.P([[11, 11], [17, 6 + lift], [17, 11.5]], 'n').L(11, 10, 17, 5 + lift, '3').L(11, 11, 17, 11, '2').R(9, 10, 10, 10, 'I');
      c.S('1', 13, 10, 15, 9 + lift, 15, 10).S('4', 17, 5 + lift, 18, 5 + lift).S('3', 18, 11);
      return c;
    };
    return frames(smithy(false), smithy(true));
  },

  golem: () => {
    const c = canvas(19, 20);
    // two stub legs
    c.ball(6, 16.5, 2.6, 2.4, ROCK).ball(12, 16.5, 2.6, 2.4, ROCK);
    // arms: a boulder for a shoulder, a bigger one for a fist that reaches the ground
    c.ball(3, 8.5, 2.4, 2.4, ROCK).ball(15, 8.5, 2.4, 2.4, ROCK).ball(2.8, 14.4, 2.4, 3.4, ROCK).ball(15.2, 14.4, 2.4, 3.4, ROCK);
    // the body: one great boulder
    c.ball(9, 10.6, 5.6, 4.8, ROCK);
    // the head, sunk between the shoulders
    c.ball(9, 4.6, 3.6, 3.2, ROCK);
    // cracks with the fire showing through
    c.S('f', 7, 8, 8, 9, 8, 10, 9, 11, 10, 12, 10, 13, 11, 9, 12, 10).S('F', 8, 9, 9, 11, 10, 12).S('f', 2, 13, 3, 14, 15, 14, 16, 15, 6, 16, 12, 16);
    // two bright eyes under a heavy brow
    c.R(6, 3, 12, 3, 'K').S('Z', 7, 4, 11, 4).S('F', 8, 4, 10, 4).S('K', 9, 6, 8, 6, 10, 6);
    return c.rows();
  },

  chimney: () => {
    // `drift` is the second frame: the smoke has moved up and over.
    const stack = (drift) => {
      const c = canvas(17, 24);
      // the rock: a crooked spire, wide at the foot
      for (let y = 8; y <= 22; y++) {
        const mid = 7.5 + Math.sin((y - 8) / 2.4) * 1.3 + (y > 18 ? 0 : -0.4);
        const half = 1.8 + ((y - 8) / 14) * 2.4 + (y > 19 ? (y - 19) * 0.6 : 0);
        c.cyl(Math.round(mid - half), y, Math.round(mid + half), y, ROCK);
      }
      // ledges and a crack, and the glow in its throat
      c.S('K', 6, 12, 7, 12, 8, 16, 9, 16, 5, 19, 6, 19).S('J', 6, 13, 8, 17).S('O', 7, 8, 8, 8).S('r', 6, 8);
      // the smoke
      const dx = drift ? 2 : 0;
      const dy = drift ? -1 : 0;
      c.ball(7 + dx * 0.5, 6 + dy, 2, 1.8, '678').ball(9 + dx, 4 + dy, 2.6, 2.2, '678').ball(11.5 + dx, 2.4, 2.2, 1.6, '678');
      return c;
    };
    return frames(stack(false), stack(true));
  },

  imp: () => {
    const c = canvas(19, 20);
    // little bat wings behind the shoulders
    c.P([[5, 10], [1, 8], [1, 12], [3, 11], [4, 13]], 'P').P([[13, 10], [17, 8], [17, 12], [15, 11], [14, 13]], 'v').S('L', 1, 8, 2, 9).S('P', 17, 8);
    // the tail: out to the east and up, with an arrow at its tip
    c.L(11, 15, 15, 16, 'r').L(15, 16, 16, 14, 'r').P([[14, 13], [16, 11], [18, 13]], 'R');
    // body, arms and legs
    c.ball(9, 13, 3, 3, 'rRs').R(7, 16, 8, 18, 'R').R(10, 16, 11, 18, 'r').S('r', 6, 18, 12, 18).L(6, 12, 4, 14, 'R').L(12, 12, 14, 14, 'r');
    // the head: big, with two horns
    c.ball(9, 6.5, 4.6, 3.8, 'rRs').P([[5, 4], [4, 1], [7, 3]], 'W').P([[13, 4], [14, 1], [11, 3]], 'x').S('w', 4, 1);
    // slanted yellow eyes and a grin full of teeth
    c.S('Z', 6, 6, 7, 6, 11, 6, 12, 6).S('K', 7, 6, 11, 6).S('r', 6, 5, 12, 5).R(7, 8, 11, 8, 'w').S('K', 6, 8, 12, 8).S('r', 6, 7, 12, 7);
    return c.rows();
  },

  ruby: () => {
    const c = canvas(19, 21);
    // the crown: four facets under the flat top
    c.P([[6, 1], [9, 1], [6, 6], [3, 6]], 's').P([[9, 1], [13, 1], [13, 6], [6, 6]], 'R').P([[6, 1], [3, 6], [2, 6]], 'w').P([[13, 1], [16, 6], [13, 6]], 'r');
    c.R(6, 1, 12, 1, 's').S('w', 6, 1, 7, 1, 7, 2, 6, 3);
    // the pavilion: four facets running down to the point
    c.P([[2, 6], [6, 6], [9, 17]], 'R').P([[6, 6], [9, 6], [9, 17]], 's').P([[9, 6], [13, 6], [9, 17]], 'R').P([[13, 6], [17, 6], [9, 17]], 'r');
    c.S('w', 7, 8, 7, 9, 8, 11).S('s', 3, 6, 4, 6, 5, 6);
    // the little pile of rock it stands in
    c.ball(5, 17.5, 2.6, 2, ROCK).ball(13, 17.5, 2.6, 2, ROCK).ball(9, 18.4, 3, 1.5, ROCK);
    return c.rows();
  },

  thermometer: () => {
    const c = canvas(15, 24);
    // the board, with its scale
    c.R(3, 2, 11, 18, 'W').R(4, 1, 10, 1, 'W').R(3, 2, 3, 18, 'w').R(4, 1, 9, 1, 'w').R(11, 3, 11, 18, 'x');
    for (let y = 3; y <= 14; y += 2) c.R(4, y, y % 4 === 3 ? 5 : 4, y, 'i');
    // the glass, and the red in it right to the top
    c.R(6, 2, 9, 16, 'V').R(7, 3, 8, 16, 'R').R(7, 3, 7, 16, 's').S('U', 9, 3, 9, 6, 9, 9, 9, 12, 9, 15);
    // the bulb
    c.ball(7.5, 18.5, 3.2, 3.2, 'rRs').S('w', 6, 17);
    // the foot it stands on
    c.R(3, 21, 12, 22, '2').R(3, 21, 12, 21, '3').S('1', 12, 22);
    return c.rows();
  },

  fireworks: () => {
    const c = canvas(19, 22);
    // one rocket: bands of paint and white, a pointed nose
    const rocket = (x, top, [dark, mid, light], nose) => {
      for (let y = top + 3; y <= 13; y++) {
        const band = Math.floor((y - top) / 2) % 2 === 0;
        c.S(band ? light : 'w', x, y).S(band ? mid : 'w', x + 1, y).S(band ? dark : 'x', x + 2, y);
      }
      c.S(nose[1], x + 1, top).R(x, top + 1, x + 2, top + 2, nose[1]).S(nose[2], x, top + 2, x + 1, top + 1).S(nose[0], x + 2, top + 2).S('.', x, top + 1, x + 2, top + 1);
    };
    rocket(2, 4, 'rRs', 'qQB');
    rocket(6, 1, 'qQB', 'rRs');
    rocket(10, 3, 'yYZ', 'rRs');
    rocket(14, 6, 'rRs', 'yYZ');
    // the crate
    c.R(1, 13, 17, 20, '3').R(1, 13, 17, 13, '4').R(1, 16, 17, 16, '2').R(1, 20, 17, 20, '2').R(1, 13, 2, 20, '2').R(16, 13, 17, 20, '2').S('1', 17, 14, 17, 15, 17, 17, 17, 18, 17, 19, 17, 20);
    // fuses hanging out over its edge
    c.S('W', 5, 12, 5, 13, 4, 14, 13, 12, 13, 13, 14, 14, 9, 13, 9, 14);
    return c.rows();
  },

  marshmallow: () => {
    const c = canvas(19, 21);
    // the stick, stuck in the ground at the east
    c.L(16, 19, 9, 8, '2', 2).L(16, 18, 10, 9, '3');
    // the marshmallow: white on top, toasted brown underneath
    c.R(2, 3, 11, 10, 'W').R(3, 2, 10, 11, 'W').R(3, 2, 9, 4, 'w').R(2, 3, 4, 6, 'w').R(11, 4, 11, 9, 'x');
    c.R(3, 9, 10, 11, '3').R(2, 8, 11, 8, '4').R(2, 9, 2, 10, '3').R(11, 9, 11, 10, '2').R(4, 11, 10, 11, '2').S('2', 5, 10, 8, 10).S('S', 4, 8, 7, 8);
    // a few embers under it
    c.ball(3.5, 18, 2.4, 1.6, 'KNr').ball(8, 18.4, 2.6, 1.4, 'KNr').S('F', 3, 17, 8, 18).S('f', 4, 17, 7, 18, 9, 18, 2, 18).S('O', 5, 18, 6, 18);
    // a stone to prop the stick
    c.ball(15.5, 18.6, 2, 1.4, ROCK);
    return c.rows();
  },

  sleepingdragon: () => {
    // `breath` is 1 on the in-breath: the back and the wing rise a pixel and the smoke drifts.
    const dragon = (breath) => {
      const W = 64;
      const H = 38;
      const c = canvas(W, H);
      const hide = ['r', 'R', 's']; // dark, middle, light
      const part = () => canvas(W, H);

      // the tail, from the rump round the east end and back along the ground to the west
      const tail = [[50, 28], [57, 28], [60.5, 31], [57, 34], [49, 34.4], [41, 34.6], [34, 35]];
      lay(c, limb(part(), tail.slice(0, 4), 3.6, 2.8, hide), null);
      // the body: one great mound
      const body = part().ball(39, 25.5 - breath * 0.5, 17, 11 + breath * 0.5, 'NrRs', { dither: true });
      lay(c, body, null);
      // the pale belly, between the foreleg and the haunch
      c.E(31, 34, 9, 5, 'Y', ['N', 'r', 'R', 's']);
      for (let x = 24; x <= 40; x += 3) c.L(x, 29, x - 1, 36, 'y', 1, ['Y']);
      // the haunch
      lay(c, part().ball(46, 28, 7.6, 6.6, 'NrRs', { dither: true }));
      // the rest of the tail, in front of everything, and the spade at its tip
      const front = part();
      limb(front, tail.slice(2), 2.8, 1.2, hide).P([[35, 35], [30, 32], [28, 35.5], [31, 36.6]], 'R');
      lay(c, front);
      // the wing, folded along the back: an arm up to the wrist, three fingers running back, skin between them
      const wy = -breath;
      const wing = part();
      const wrist = [33, 5 + wy];
      const tips = [[58, 13 + wy], [56, 20 + wy], [49, 25 + wy]];
      wing.P([wrist, tips[0], [57, 17 + wy], tips[1], [53, 23 + wy], tips[2], [38, 24 + wy], [29, 20 + wy]], 'Y');
      wing.P([wrist, tips[1], [53, 23 + wy], tips[2]], 'y');
      tips.forEach(([x, y]) => wing.L(wrist[0], wrist[1], x, y, 'R', 2));
      wing.L(wrist[0], wrist[1], 29, 20 + wy, 'R', 3).L(wrist[0] - 1, wrist[1], 28, 19 + wy, 's').S('W', 33, 3 + wy, 34, 4 + wy);
      lay(c, wing);
      // the neck, down to the head
      const neck = part();
      limb(neck, [[28, 23], [22, 25], [16, 29]], 5, 4.2, hide);
      lay(c, neck);
      // the foreleg: an elbow against the chest, and the paw out under the chin
      const leg = part();
      leg.ball(24, 31.5, 4, 4.4, 'NrRs');
      limb(leg, [[22, 34.6], [8, 35]], 2, 1.8, hide).S('W', 3, 36, 4, 36, 5, 35, 6, 36, 2, 35);
      lay(c, leg);
      // the head: a far horn, the skull, the snout, a near horn
      const head = part();
      limb(head, [[12, 25.5], [18, 19]], 1.4, 0.6, ['x', 'x', 'W']);
      head.ball(12, 29.5, 5.4, 4.8, 'NrRs').ball(5.6, 31, 4.8, 3.2, 'rRs').ball(2.6, 29, 1.6, 1.6, 'rRs');
      limb(head, [[14.5, 26], [21, 21]], 1.6, 0.6, ['x', 'W', 'w']);
      // the shut eye, the nostril, the line of the mouth and one fang
      head.S('o', 9, 29, 10, 30, 11, 30, 12, 30, 13, 29).S('s', 9, 28, 10, 28, 11, 28, 12, 28).S('K', 2, 29);
      head.L(1, 32, 9, 33, 'o').S('o', 10, 32, 11, 31).S('w', 4, 33);
      lay(c, head);
      // spines along the neck and the rump
      for (const [x, y] of [[19, 23], [22, 21], [25, 19], [55, 16], [57, 20]]) c.S('Y', x, y, x + 1, y, x, y - 1);
      // a wisp of smoke from the nostril
      const sx = breath ? 1 : 0;
      c.L(3, 26, 2 + sx, 23, '7', 2).L(2 + sx, 23, 4 - sx, 20, '7', 2).ball(4 - sx, 18 - breath, 1.8, 1.6, '678');
      return c;
    };
    return frames(dragon(0), dragon(1));
  },

  causeway: () => {
    const c = canvas(64, 24);
    // one six sided column: its flat top, and the three sides that show under it
    const column = (x, top, foot) => {
      const p = canvas(64, 24);
      // west side, front and east side, each darker than the last
      p.R(x, top + 3, x, foot - 2, 'I').R(x + 1, top + 4, x + 1, foot - 1, 'I').R(x + 2, top + 5, x + 6, foot, 'i').R(x + 7, top + 4, x + 7, foot - 1, 'K').R(x + 8, top + 3, x + 8, foot - 2, 'K');
      // the top
      p.R(x + 2, top, x + 6, top + 4, 'J').R(x + 1, top + 1, x + 7, top + 3, 'J').R(x, top + 2, x + 8, top + 2, 'J');
      p.R(x + 2, top, x + 5, top, '8').S('8', x + 1, top + 1, x, top + 2).S('I', x + 6, top + 4, x + 7, top + 3, x + 5, top + 4);
      return lay(c, p);
    };
    // the back ones first, then the ones that stand a little nearer
    const heights = [6, 3, 10, 5, 8, 2, 11, 6];
    heights.forEach((h, k) => { if (k % 2 === 0) column(2 + k * 7, 17 - 4 - h, 20); });
    heights.forEach((h, k) => { if (k % 2 === 1) column(2 + k * 7, 19 - 4 - h, 22); });
    return c.rows();
  },
};

/**
 * What the ground of this world is dressed with, each () => rows.
 * trees: three charred trees (black trunks, a few embers, one with a last tuft of red leaves). rocks: two lumps of dark basalt with a glowing crack. peaks: two small volcanic cones with a red glow at the tip. reeds: dry yellow sulphur grass. bush: two ash grey shrubs with ember dots. bits: four tiny things for ashy ground (an ember, a crack, a cinder, a wisp of dry grass).
 */
export const VOLCANO_DECOR = {
  trees: [
    // a bare forked tree, embers at the ends of its branches
    () => {
      const c = canvas(16, 19);
      c.R(7, 8, 8, 17, 'K').R(7, 8, 7, 17, 'I').S('I', 6, 17).S('K', 9, 17);
      c.L(7, 8, 3, 3, 'I').L(8, 8, 12, 2, 'i').L(4, 5, 1, 5, 'I').L(11, 4, 14, 5, 'i').L(5, 5, 6, 1, 'I').L(10, 5, 9, 2, 'i');
      c.S('F', 3, 3, 12, 2, 14, 5).S('f', 1, 5, 6, 1).S('O', 8, 12, 8, 13).S('f', 8, 11);
      return c.rows();
    },
    // a broken trunk, split, the fire still in it
    () => {
      const c = canvas(14, 19);
      c.R(5, 4, 8, 17, 'i').R(5, 4, 5, 17, 'I').R(8, 5, 8, 17, 'K').S('I', 5, 2, 5, 3, 6, 3).S('i', 7, 3).S('.', 8, 4);
      c.L(8, 9, 11, 6, 'i').S('I', 4, 17, 3, 17).S('K', 9, 17, 10, 17).S('I', 4, 16).S('K', 9, 16);
      c.S('O', 6, 6, 7, 8, 6, 10, 6, 12).S('f', 6, 7, 7, 9, 6, 11).S('F', 6, 8, 7, 10).S('F', 11, 6);
      return c.rows();
    },
    // one with a last tuft of red leaves
    () => {
      const c = canvas(16, 19);
      c.R(7, 7, 8, 17, 'K').R(7, 7, 7, 17, 'I').S('I', 6, 17).S('K', 9, 17).L(8, 8, 12, 4, 'i').L(11, 5, 14, 6, 'i').L(7, 9, 4, 7, 'I');
      c.ball(5, 4, 3.6, 3, 'rRs').S('f', 4, 3, 6, 5).S('F', 12, 4).S('f', 14, 6);
      return c.rows();
    },
  ],
  rocks: [
    // a round lump of basalt, cracked, the glow showing
    () => {
      const c = canvas(16, 12);
      c.ball(7.5, 6, 6.4, 4.4, ROCK, { dither: true }).R(1, 10, 14, 11, '.');
      c.S('f', 7, 3, 8, 4, 8, 5, 9, 6, 9, 7, 10, 8).S('F', 8, 5, 9, 6).S('O', 7, 4, 10, 7);
      return c.rows();
    },
    // a taller crag with a smaller one beside it
    () => {
      const c = canvas(16, 13);
      c.P([[2, 11], [3, 5], [6, 1], [9, 4], [10, 11]], 'I').P([[6, 1], [9, 4], [10, 11], [7, 11]], 'i').P([[10, 11], [11, 7], [13, 6], [14, 11]], 'i').S('I', 11, 7, 12, 7, 11, 8).S('J', 6, 1, 5, 2, 4, 4, 3, 6);
      c.S('f', 5, 5, 5, 6, 6, 7, 6, 8).S('F', 5, 6, 6, 7).S('K', 9, 9, 9, 10, 13, 10);
      return c.rows();
    },
  ],
  peaks: [
    // a cone with its crater alight and a thread of lava down the west side
    () => {
      const c = canvas(15, 12);
      c.P([[1, 11], [5, 2], [9, 2], [14, 11]], 'I').P([[8, 2], [9, 2], [14, 11], [9, 11]], 'i').R(5, 2, 9, 2, 'f').S('F', 6, 2, 7, 2).S('O', 5, 3, 9, 3);
      c.S('O', 5, 4, 4, 5, 4, 6).S('f', 5, 3, 4, 4).S('J', 3, 6, 2, 8, 2, 9).S('K', 12, 9, 12, 10, 11, 10);
      return c.rows();
    },
    // two cones, a big one and a small one
    () => {
      const c = canvas(15, 12);
      c.P([[5, 11], [8, 1], [11, 1], [14, 11]], 'I').P([[10, 1], [11, 1], [14, 11], [11, 11]], 'i').R(8, 1, 10, 1, 'f').S('F', 9, 1).S('O', 8, 2, 10, 2);
      c.P([[1, 11], [3, 5], [5, 5], [8, 11]], 'I').P([[5, 5], [8, 11], [5, 11]], 'i').S('f', 3, 5, 4, 5).S('O', 4, 6);
      return c.rows();
    },
  ],
  reeds: [
    // a tuft of dry sulphur grass
    () => {
      const c = canvas(9, 8);
      c.L(4, 6, 4, 1, 'Y').L(3, 6, 1, 2, 'Y').L(5, 6, 7, 2, 'y').L(2, 6, 1, 4, 'y').L(6, 6, 7, 4, 'Y').S('Z', 4, 1, 1, 2);
      return c.rows();
    },
  ],
  bush: [
    // a round ash grey shrub with embers in it
    () => {
      const c = canvas(10, 8);
      c.ball(4.5, 3.5, 3.6, 2.6, '5678').S('f', 3, 3, 6, 4).S('F', 5, 2);
      return c.rows();
    },
    // a lower, twiggier one
    () => {
      const c = canvas(10, 8);
      c.ball(3, 4, 2.2, 2, '567').ball(6, 4.4, 2.4, 1.8, '567').S('f', 2, 4, 6, 4).S('O', 7, 5);
      return c.rows();
    },
  ],
  bits: [
    // an ember
    () => canvas(5, 4).S('f', 1, 1, 3, 1, 2, 2).S('F', 2, 1).S('O', 2, 0).rows({ outline: false }),
    // a crack in the ground
    () => canvas(5, 4).S('o', 0, 0, 1, 1, 2, 1, 3, 2, 4, 3).rows({ outline: false }),
    // a cinder
    () => canvas(5, 4).S('K', 1, 2, 2, 2, 3, 2, 2, 1).S('i', 1, 1).S('I', 2, 0).rows({ outline: false }),
    // a wisp of dry grass
    () => canvas(5, 4).S('Y', 0, 0, 2, 0, 4, 1).S('y', 1, 1, 2, 1, 3, 2, 2, 2, 2, 3).rows({ outline: false }),
  ],
};
