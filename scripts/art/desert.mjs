// The desert world: a dry island. Dunes for ground, red rock, an oasis where the water is.
// Sixteen pixels to a square. draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs desert
import { canvas, frames } from './draw.mjs';

/** The two ground colours of this world, for the preview sheet. */
export const GROUND = ['#f0cf82', '#d99a5c'];

/**
 * Every thing of this world: its plain name, the ground it likes ('.' shore, 'g' open ground,
 * 't' woods, 'r' rock), its shape if it stands on more than one square (rows from the north,
 * '#' a square it stands on), whether it moves (two frames), and what the drawing shows.
 */
export const DESERT_INFO = {
  cactus: { name: "Cactus", home: ['g', '.', 'r'], draw: "a tall saguaro cactus with two raised arms and a pink flower on top" },
  camel: { name: "Camel", home: ['g', '.'], draw: "a camel facing west with one tall hump, a red saddle blanket, long neck" },
  scorpion: { name: "Scorpion", home: ['.', 'r', 'g'], draw: "a scorpion seen from the side, facing west, claws out and the tail arched over with its sting" },
  vulture: { name: "Vulture", home: ['r', 'g'], draw: "a vulture hunched on a dead branch, bald pink head, dark feathers, white ruff" },
  genielamp: { name: "Magic lamp", home: ['g', '.'], moves: true, draw: "a golden oil lamp with a long spout and a curl of purple smoke rising from it" },
  carpet: { name: "Flying carpet", home: ['g', '.'], moves: true, draw: "a patterned red and gold carpet hovering a little off the ground, its tassels and edge rippling, a small shadow under it" },
  tumbleweed: { name: "Tumbleweed", home: ['g', '.'], draw: "a round ball of dry tangled twigs" },
  snakebasket: { name: "Snake basket", home: ['g', '.'], moves: true, draw: "a round woven basket with a hooded cobra rising out of it" },
  domedtower: { name: "Domed tower", home: ['g', 'r'], draw: "a slim sandstone tower with a balcony near the top and a small blue dome with a gold tip" },
  buggy: { name: "Dune buggy", home: ['g', '.'], draw: "an open dune buggy facing west: big tyres, a roll bar, bright paint" },
  sandworm: { name: "Sandworm", home: ['g', '.'], draw: "a great worm bursting up out of the sand, ringed body, round mouth of teeth open to the sky" },
  mummy: { name: "Mummy", home: ['r', 'g'], draw: "a mummy walking with arms out, wrapped in bandages with a trailing end, two eyes" },
  meerkat: { name: "Meerkat", home: ['g', '.'], draw: "a meerkat standing upright on watch, dark eye patches, paws held in front" },
  armadillo: { name: "Armadillo", home: ['g', 'r'], draw: "an armadillo facing west, banded shell, long snout and tail" },
  caravan: { name: "Caravan", home: ['g', '.'], shape: ['###'], draw: "three loaded camels walking west in a line, joined by a rope, the leader at the west end: three squares long" },
  oasis: { name: "Oasis", home: ['g', '.'], shape: ['##', '##'], draw: "a pool of bright turquoise water with palms and reeds around it: two squares by two, seen a little from above" },
};

/**
 * A drawing made by hand, as rows of letters, on a canvas with room for its outline. The rows
 * are the fills and the dark lines inside the thing: an 'o' is a line drawn within it. The
 * outline round it is still added by rows().
 */
const hand = (lines) => {
  for (const line of lines) if (line.length !== lines[0].length) throw new Error(`a row is ${line.length} wide, not ${lines[0].length}: ${line}`);
  return canvas(lines[0].length + 2, lines.length + 2).paste(lines, 1, 1);
};

/** One frond of a palm: a curve from the crown at (x, y), over (x + ax, y + ay), down to its tip at (x + bx, y + by). `top` is its lit upper edge, `low` the shade under it. */
const frond = (c, x, y, ax, ay, bx, by, top, low) => {
  for (let i = 0; i <= 30; i++) {
    const k = i / 30;
    const px = Math.round(x + 2 * (1 - k) * k * ax + k * k * bx);
    const py = Math.round(y + 2 * (1 - k) * k * ay + k * k * by);
    c.S(top, px, py);
    if (low && i > 6 && i < 27) c.S(low, px, py + 1);
  }
};

/** A date palm: a ringed trunk from its foot (fx, fy) up to the crown at (x, y), fronds arching `r` out from it, a bunch of dates under them. */
const palm = (c, fx, fy, x, y, r) => {
  // the trunk, two pixels thick, bending toward the crown and straight for its last few rows under it
  for (let py = fy; py > y; py--) {
    const px = Math.round(fx + (x - fx) * Math.min(1, (fy - py) / Math.max(1, fy - y - 4)) ** 1.6);
    const ring = (fy - py) % 3 === 2;
    c.S(ring ? '2' : '3', px, py).S(ring ? '1' : '2', px + 1, py);
  }
  const s = r / 7;
  // the fronds: the low pair first, then the ones that reach out, then the ones that stand up
  frond(c, x, y, -4 * s, 0, -5 * s, 5 * s, 'b', 'a');
  frond(c, x + 1, y, 4 * s, 0, 5 * s, 5 * s, 'b', 'a');
  frond(c, x, y, -5 * s, -4 * s, -8 * s, 2 * s, 'c', 'b');
  frond(c, x + 1, y, 5 * s, -4 * s, 8 * s, 2 * s, 'c', 'a');
  frond(c, x, y, -2 * s, -6 * s, -6 * s, -4 * s, 'd', 'c');
  frond(c, x + 1, y, 2 * s, -6 * s, 6 * s, -4 * s, 'c', 'b');
  frond(c, x, y, 0, -4 * s, 1 * s, -7 * s, 'd', null);
  // the heart of the crown, and the dates
  c.S('d', x, y - 1).S('c', x + 1, y - 1, x, y, x + 1, y).S('f', x - 1, y + 1, x + 2, y + 1).S('y', x - 1, y + 2, x + 2, y + 2);
};

/** A pack camel for the caravan, facing west, thirteen wide: `load` is three rows (4, 6 and 6 wide) for what it carries, `cloth` the six tones across its blanket. */
const packCamel = (load, cloth) => [
  '...3.........',
  `4433..${load[0]}...`,
  `43o3.${load[1]}..`,
  `3333.${load[2]}..`,
  `.223.${cloth}..`,
  `..43.${cloth}..`,
  `..43.${cloth}3.`,
  `..433${cloth}33`,
  `..433${cloth}32`,
  '...33YYYYYy32',
  '....322222222',
  '....n.32.n.32',
  '....n.32.n.32',
  '....n.32.n.32',
  '....n.32.n.32',
  '....n.32.n.32',
  '...nn.32.n.32',
  '.....332..332',
];

/** The drawings, by kind: () => rows. A thing that moves returns two frames of the same size: frames(c1, c2). */
export const DESERT = {
  // A saguaro: a ribbed trunk, an arm raised on either side, one pink flower on the crown.
  cactus: () => hand([
    '......GGG......',
    '.....GGYGg.....',
    '.....cdcba.....',
    '.....cdcba.....',
    '.....cecba..ddc',
    '.....cdcba..dcb',
    '.....cdcba..ecb',
    '.....cdcba..dcb',
    'ddc..cecba..dcb',
    'dcb..cdcbaddccb',
    'ecb..cdcbacccbb',
    'dcb..cdcbabbba.',
    'dcb..cecba.....',
    'dccddcdcba.....',
    'dcccccdcba.....',
    '.bbbbcdcba.....',
    '.....cecba.....',
    '.....cdcba.....',
    '.....cdcba.....',
    '.....cdcba.....',
    '.....cecba.....',
    '.....cdcba.....',
  ]).rows(),

  // Facing west: head high on a long neck, one tall hump over a red blanket with a gold fringe, the far legs in shade.
  camel: () => hand([
    '....3.............',
    '..4433............',
    '443o33.....44.....',
    '433332....4443....',
    '.22.43...444333...',
    '....43..4443333...',
    '....43.4sRRRRr33..',
    '....4334sRYYRr33..',
    '....4333sRYYRr3322',
    '.....333sRRRRr32.2',
    '......33YYYYYy32.2',
    '.......322222222.1',
    '.......n.32.n.32..',
    '.......n.32.n.32..',
    '.......n.32.n.32..',
    '.......n.32.n.32..',
    '.......n.32.n.32..',
    '.......n.32.n.32..',
    '.......n.32.n.32..',
    '......nn.32.n.32..',
    '........332..332..',
  ]).rows(),

  // Seen from the side, facing west: two claws out in front, the tail arched right over its back, a red sting.
  scorpion: () => hand([
    '...........JJJ...',
    '.........JJIIIJ..',
    '........JIi...IJ.',
    '........RRr...JI.',
    '.JJJ....sRr...II.',
    '...II...O.....JI.',
    '...Ii..O......II.',
    '.iii.i.......JIi.',
    '.....Ii.....JIi..',
    'JJJ.IJJJJJJJJIi..',
    '..IIIIIiIIiIIi...',
    '..IiIIIiIIiIIi...',
    'iii.iiiiiiiii....',
    '.....I.I.I.I.....',
    '....I.I.I.I......',
    '....i.i.i.i......',
  ]).rows(),

  // Hunched on the limb of a dead tree, facing west: high dark shoulders, a bald pink head held low, a white ruff, a hooked beak.
  vulture: () => hand([
    '.........III.....',
    '.......IIIiiii...',
    '......IIiiiiiii..',
    '..GGG.Iiiiiiiiii.',
    '.GGoGgwwiiIiiiiK.',
    'YYGGGgwWwiiIiiiK.',
    'yY..ggwWWxiiIiKK.',
    'y....xwWxiiiIiKK.',
    '......xxiiiiIiKK.',
    '......iiiiiIiiKK.',
    '......iiiiIiiKK..',
    '.....yYiiyYiKKK..',
    '.33333333333333K.',
    '..2222223222222KK',
    '.......32.....KK.',
    '.......32........',
    '.......32........',
    '.......32........',
    '......3322.......',
  ]).rows(),

  // A golden lamp, its long spout to the west and a handle behind; purple smoke curls up from the spout and sways.
  genielamp: () => {
    const lamp = [
      '..........Z......',
      '.........ZYy.....',
      'ZY......ZYYYy....',
      'yYZ...ZZZYYYYYyyy',
      '.yYZZZYYYYYYYYy.y',
      '..yYYYYYYYYYYyy.y',
      '...yyyYYYYYYyyyyy',
      '.....2yyyyyyy2...',
      '........y22......',
      '......ZYYyyy2....',
    ];
    const smoke = [
      '...LLLL...',
      '..LLPPPP..',
      '.LLPvvPPv.',
      '.LPPLvPPv.',
      '.LPPPvPvv.',
      '..PPPPvv..',
      '...LPvv...',
      '..LPPv....',
      '.LPPv.....',
      '.LPv......',
      '..LPv.....',
      '.LPv......',
      'LPv.......',
    ];
    const draw = (lean) => {
      const c = canvas(20, 24).paste(lamp, 1, 12);
      smoke.forEach((row, y) => c.paste([row], 1 + (y < 6 ? lean : y < 9 ? Math.sign(lean) : 0), 1 + y));
      return c;
    };
    return frames(draw(0), draw(2));
  },

  // Seen from a little above, hovering: a red rug in a gold border with a gold medallion, a ripple running along it, a fringe at either end, its shadow on the sand.
  carpet: () => {
    const draw = (phase) => {
      const c = canvas(20, 17);
      // seven rows from the far edge to the near one, each pushed a little less to the east than the last
      for (let v = 0; v < 7; v++) for (let u = -1; u <= 12; u++) {
        // one slow wave along its length: one end lifts as the other dips
        const turn = ((u + phase) / 12) * 2 * Math.PI;
        const x = 2 + u + Math.round((6 - v) * 0.67);
        const y = 3 + v - Math.round(Math.sin(turn));
        // the fringe: every other thread, and the other ones in the second frame
        if (u === -1 || u === 12) { if ((v + (phase ? 1 : 0)) % 2 === 0) c.S('Y', x, y); continue; }
        const border = v === 0 || v === 6 || u === 0 || u === 11;
        const motif = (v >= 2 && v <= 4 && (u === 5 || u === 6)) || (v === 3 && (u === 2 || u === 9));
        // the field is dark where the ripple falls away from the light
        c.S(border ? (v === 6 ? 'y' : 'Y') : motif ? 'Y' : Math.cos(turn) < -0.3 ? 'r' : 'R', x, y);
        // the thickness of the rug, which shows along its near edge
        c.S('r', x, y + 1);
      }
      // its shadow
      c.R(4, 15, 14, 15, 'o');
      return c;
    };
    return frames(draw(0), draw(6));
  },

  // A ball of dry twigs: hoops of twig laid across one another over a dark heart, a few loose ends sticking out.
  tumbleweed: () => {
    const c = canvas(20, 19);
    const all = 2 * Math.PI;
    // the dark heart of the tangle
    c.ball(9.5, 9.5, 7, 6.5, 'N1n');
    // twigs, each a hoop: one round the outside, the others laid across it
    c.arc(9.5, 9.5, 7, 6.5, 0, all, '3').arc(7.5, 8.5, 4.5, 4.5, 0, all, '3').arc(11.5, 10.5, 4.5, 4, 0, all, '3');
    c.arc(9.5, 9.5, 6.5, 2.5, 0, all, '3').arc(9.5, 9.5, 2.5, 6, 0, all, '3');
    // lit at the top left, in shade at the bottom right
    c.E(6, 6, 5, 4.5, '4', ['3']).E(13.5, 13, 5.5, 4.5, '2', ['3']);
    // loose ends, on the top and the sides
    c.S('4', 4, 4, 3, 3, 10, 2, 11, 1).S('3', 15, 4, 16, 3, 2, 10, 1, 9);
    return c.rows();
  },

  // A coiled basket with a cobra standing up out of it, hood spread, swaying from side to side.
  snakebasket: () => {
    const snake = [
      '......bccca......',
      '......cKcKb......',
      '......ccRcb......',
      '....bcdYZYcba....',
      '...bcdcZZZcbba...',
      '...bcdcYZYcbba...',
      '...bccdZZZcbaa...',
      '....bccYZYbba....',
      '.....bcZZZba.....',
      '......cYZYb......',
      '......cZZZb......',
      '.....NcYZYbNN....',
    ];
    const basket = [
      '...4443333322n...',
      '..211111111111N..',
      '.4443333333222nn.',
      '.4333333332222nn.',
      '.21111111111111N.',
      '.4443333333222nn.',
      '..33333333222nn..',
      '..1111111111111..',
      '...33333322222...',
    ];
    const draw = (lean) => {
      const c = canvas(20, 24);
      snake.forEach((row, y) => c.paste([row], 1 + (y < 8 ? lean : 0), 1 + y));
      return c.paste(basket, 1, 13);
    };
    return frames(draw(-1), draw(1));
  },

  // A slim minaret of sandstone: a door, a slit window, a band of blue tile, a balcony, and a blue dome with a gold tip.
  domedtower: () => hand([
    '....Z....',
    '....Y....',
    '...BBQ...',
    '..BBQQq..',
    '.BBQQQQq.',
    '.BQQQQqq.',
    '..QQQqq..',
    '..4N3N2..',
    '..4N3N2..',
    '44433332n',
    '3o3o3o3on',
    '.n22222n.',
    '..43332..',
    '..43N32..',
    '..43N32..',
    '..43332..',
    '..BQQQq..',
    '..43332..',
    '..43332..',
    '.443N332.',
    '.43NNN32.',
    '443NNN322',
  ]).rows(),

  // Facing west: a low blue tub between a small front tyre and a big back one, a red seat inside a roll cage, the engine and a pennant behind.
  buggy: () => {
    const c = canvas(20, 22);
    // the tub: a nose sloping down to the west, a lit top edge, shade along the sill
    c.P([[1, 14], [1, 12], [4, 10], [13, 10], [13, 14]], 'Q').R(4, 10, 12, 10, 'B').S('B', 3, 11, 2, 12).R(2, 14, 12, 14, 'q').S('Z', 1, 12).S('Y', 1, 13);
    // a red seat
    c.R(9, 7, 10, 9, 'R').R(9, 7, 9, 8, 's').S('r', 10, 9);
    // the engine behind
    c.R(13, 9, 16, 11, 'I').R(13, 9, 16, 9, 'J').S('i', 16, 11, 15, 11, 16, 10);
    // a pennant
    c.P([[16, 1], [18.5, 2.5], [16, 4]], 'R').S('s', 16, 1, 16, 2);
    // the tyres: the back one bigger, each with a pale hub
    c.E(13.5, 15.5, 4, 4, 'K').arc(13.5, 15.5, 4, 4, Math.PI, 1.5 * Math.PI, 'i').R(13, 15, 14, 16, 'J').S('I', 14, 16);
    c.E(4.5, 16.5, 3, 3, 'K').arc(4.5, 16.5, 3, 3, Math.PI, 1.5 * Math.PI, 'i').R(4, 16, 5, 17, 'J').S('I', 5, 17);
    // the roll cage, the steering wheel and the whip the pennant flies from, drawn over the outline so that they stay thin
    c.outline();
    c.L(4, 9, 6, 4, 'i').L(6, 4, 12, 4, 'i').L(12, 4, 13, 8, 'i').S('i', 6, 9, 7, 8).R(15, 2, 15, 8, 'i');
    return c.rows({ outline: false });
  },

  // Bursting up out of the sand and curving as it rises: a ringed body, and a round mouth open to the sky with teeth all round a red gullet.
  sandworm: () => {
    const c = canvas(20, 24);
    // the middle of the body at each row: it comes out of the sand to the east and straightens as it climbs
    const mid = (y) => 8.5 + 3 * ((y - 5) / 16) ** 1.6;
    for (let y = 6; y <= 21; y++) {
      const m = mid(y);
      for (let x = Math.round(m - 4.5); x <= Math.round(m + 4.5); x++) {
        const light = 1 - Math.abs((x - m + 4.5) / 9 - 0.3) * 1.45;
        // a ring every third row, bowed down in the middle
        const ring = (y + (Math.abs(x - m) > 2.6 ? 1 : 0)) % 3 === 0;
        c.S(ring ? (light > 0.34 ? 'n' : '1') : light > 0.9 ? '4' : light > 0.62 ? '3' : light > 0.34 ? 'm' : 'n', x, y);
      }
    }
    // the lip of the mouth, flared wider than the body
    c.ball(8.5, 4.5, 6.5, 3.8, 'nm34');
    // the gullet, and teeth all round it
    c.E(8.5, 4.5, 4.9, 2.5, 'r').E(8.5, 5, 3, 1.2, 'K');
    c.paste(['.wrwrrwrw.', 'wrrKKKKrrw', 'wrKwKKwKrw', '.wrwKKwrw.'], 4, 3);
    // the sand it has thrown up: a heap round it and a spout on either side
    c.E(10.5, 21, 7.5, 1.9, '4').E(8, 20.4, 4, 0.7, 'S', ['4']).R(11, 22, 17, 22, '3', ['4']).S('3', 17, 21, 16, 21);
    c.P([[1, 21], [3, 15], [5, 21]], '4').S('S', 3, 16, 3, 17, 2, 19).P([[15, 21], [17, 16], [18, 21]], '4').S('3', 17, 18, 17, 19, 18, 20);
    return c.rows();
  },

  // Walking west with both arms held out: wrapped head to foot, two eyes glowing in the gap, a loose end trailing behind.
  mummy: () => hand([
    '........wwwW......',
    '.......wwwwWx.....',
    '.......KFKKFK.....',
    '.......wwwwWx.....',
    '.......xxwwWx.....',
    '........xWWx......',
    '..wwwwwwwwwWWx....',
    '..WxWWxWwwwWWx....',
    '........xwwWWx....',
    '.wwwwwwwwwwWWxx...',
    '.WWxWWxWxwwWWxwx..',
    '.x......xwwWxx.Wx.',
    '........wwxWWx..W.',
    '........wxwWWx..wx',
    '.......wwwxWWx...x',
    '......wwW.xWWx....',
    '.....wwx...WWx....',
    '.....wWx...xWx....',
    '....wwW....WWx....',
    '...wwWx....WWxx...',
  ]).rows(),

  // Standing upright on watch, facing us: dark patches round the eyes, a pale belly, paws held in front, the tail out behind on the sand.
  meerkat: () => hand([
    '...33333.....',
    '..1333331....',
    '..3NN3NN2....',
    '..3NN4NN2....',
    '...34o42.....',
    '....444......',
    '....342......',
    '...23432.....',
    '...2S4S2.....',
    '...32S23.....',
    '...31412.....',
    '..3344432....',
    '..3344432....',
    '..3344432....',
    '..3344432....',
    '..3334332....',
    '..3333322....',
    '..33.3.2233..',
    '.333...22.331',
  ]).rows(),

  // Facing west: a grey shell in bands, a long snout low to the ground, upright ears, a ringed tail trailing behind.
  armadillo: () => hand([
    '......8877766.....',
    '.....885757566....',
    '..mG88757575665...',
    '..mG87757575665...',
    '..4387757565655...',
    '.4o3777575656553..',
    '433377656565555m3.',
    'm32.76656565555.m3',
    '.....665555555...m',
    '.....3m.....3m....',
    '....33m....33m....',
  ]).rows(),

  // Three squares long, walking west: three pack camels, the leader at the west end, each roped to the one in front.
  caravan: () => {
    const c = canvas(50, 22);
    // the leader carries sacks on a red cloth, the second a chest on a blue one, the last jars on a green one
    c.paste(packCamel(['WWWx', 'wWWWxx', 'WWxWxx'], 'sRRRRr'), 2, 2);
    c.paste(packCamel(['3332', '432432', '432432'], 'BQQQQq'), 18, 2);
    c.paste(packCamel(['f.fm', 'ffmffm', 'fmmfmm'], 'dccccb'), 34, 2);
    // the ropes, drawn over the outline so that they stay thin
    c.outline();
    for (const x of [0, 16]) c.S('1', x + 19, 7, x + 18, 8, x + 17, 9, x + 16, 10, x + 15, 10);
    return c.rows({ outline: false });
  },

  // Two squares by two, seen a little from above: a turquoise pool in a ring of grass, two date palms at the back, reeds at the near edge.
  oasis: () => {
    const c = canvas(34, 46);
    // the grass round the pool, lit along its far edge, with a few tufts
    c.E(16.5, 31, 15.5, 13, 'c').bevel('c', 'd', 'b');
    c.S('d', 4, 28, 5, 27, 12, 21, 13, 21, 28, 25, 29, 26, 20, 20).S('b', 3, 34, 4, 35, 29, 36, 28, 37, 13, 42, 14, 42, 21, 42);
    // the water: dark under the far bank, bright in the middle, streaks of light on it
    c.E(16.5, 32, 11.5, 8.5, 'u').E(16.5, 33, 11, 7.6, 'U', ['u']);
    c.E(13, 30.5, 5.5, 1.4, 'V', ['U']).E(21.5, 36.5, 3.5, 0.9, 'V', ['U']).S('w', 10, 30, 11, 30, 12, 30).S('V', 9, 35, 10, 35, 18, 39, 19, 39);
    // the palms at the back: a tall one to the west, a shorter one to the east
    palm(c, 7, 27, 9, 10, 7);
    palm(c, 27, 26, 24, 17, 6);
    // reeds at the near edge: a lit blade with a dark side, a brown head
    for (const [x, y] of [[5, 33], [7, 32], [9, 36], [23, 36], [25, 35], [27, 34]]) c.R(x, y, x, y + 6, 'd').R(x + 1, y + 1, x + 1, y + 6, 'a').S('n', x, y, x, y + 1).S('2', x, y - 1);
    return c.rows();
  },
};

/**
 * What the ground of this world is dressed with, each () => rows.
 * trees: three desert trees (a date palm, a tall cactus, a dry thorn tree). rocks: two red sandstone boulders. peaks: two flat topped mesas in red and orange bands. reeds: green oasis grass and a small palm shoot. bush: two dry shrubs (one flowering yellow). bits: four tiny things for sand (a ripple, a pebble, a small bone, a dry tuft).
 */
export const DESERT_DECOR = {
  trees: [
    // a date palm
    () => {
      const c = canvas(16, 19);
      palm(c, 7, 17, 7, 7, 5.25);
      return c.rows();
    },
    // a tall cactus: a clump of organ pipes, no arms and no flower, so that it is not taken for the saguaro
    () => hand([
      '....cdb.....',
      '....cdba....',
      '....cdba....',
      '....ceba....',
      '.cb.cdba....',
      'cba.cdba....',
      'cba.cdba....',
      'cea.ceba.cb.',
      'cba.cdba.cba',
      'cba.cdba.cba',
      'cba.cdba.cea',
      'cea.cdba.cba',
      'cba.ceba.cba',
      'cba.cdba.cba',
      'cba.cdba.cba',
      'cba.cdba.cea',
      'cba.cdba.cba',
    ]).rows(),
    // a dry thorn tree: a thin flat top on bare branches
    () => hand([
      '..cc..ccc..cc.',
      '.cdbccdbbccbbc',
      'cbbabbbabbbabb',
      '.ab2.ab2ba.2a.',
      '..2...2.2..2..',
      '..22..2.2.22..',
      '...22.222.2...',
      '....222222....',
      '......32......',
      '......32......',
      '......32......',
      '......32......',
      '......32......',
      '......32......',
      '.....3322.....',
    ]).rows(),
  ],
  rocks: [
    // a round boulder, a seam of orange running through it
    () => hand([
      '....ssssss....',
      '..sssssssRRr..',
      '.ssssssRRRRrr.',
      '.ffffffRRRRrrr',
      'sRRRRRRfffRrrr',
      'sRRRRRRRRRrrr1',
      'RRRRRRRrrrrr11',
      '.RRrrrrrrr111.',
    ]).rows(),
    // a tall one with a small one against it
    () => hand([
      '.....ss.......',
      '....ssRr......',
      '....sRRr......',
      '...ssRRr......',
      '...sfffr..ss..',
      '..ssRRRrr.sRr.',
      '..sRRRRrr.sfr.',
      '.ssRRRrrr1RRr.',
      '.sfffRrrr1Rrr1',
      '.RRRrrrr11rr11',
    ]).rows(),
  ],
  peaks: [
    // a broad mesa
    () => hand([
      '...sssssssss...',
      '...sRRRRRRRr...',
      '...sfffffffr...',
      '...sRRRRRRrr...',
      '..ssRRRRRRrrr..',
      '..sfffffffRRr..',
      '.ssRRRRRRRrrrr.',
      '.sRRRRRRRRRrrr.',
      'sfffffffffRRrrr',
      'sRRRRRRRRRRrrr1',
    ]).rows(),
    // a butte with a pinnacle beside it
    () => hand([
      '....ssssss.....',
      '....sRRRRr.....',
      '....sffffr..s..',
      '....sRRRrr..sr.',
      '....sRRRrr.sRr.',
      '...ssffffrrsfr.',
      '...sRRRRRrrRRr.',
      '..ssRRRRRrrrRrr',
      '.sfffffffRRrrrr',
      'ssRRRRRRRRrrrr1',
    ]).rows(),
  ],
  reeds: [
    // green oasis grass
    () => ['.d...d.', '.c.d.c.', 'dc.c.cd', '.b.c.b.', 'cb.b.bc', '.a.b.a.'],
    // a small palm shoot
    () => hand(['.d...c.', '..d.c..', 'd.dcc.b', '.ddcbb.', '...2...', '...2...']).rows(),
  ],
  bush: [
    // a dry shrub: a low heap of straw coloured twigs, a leaf or two left on them
    () => hand(['.y.3..y.', 'yy.3y.32', 'b3y33y22', '.yb3232.', '..3322..']).rows(),
    // one in yellow flower
    () => hand(['..Yc.Y..', '.cYbcYb.', 'cbbYbbZa', 'bYbbbYba', '.babbaa.', '..2.2...']).rows(),
  ],
  bits: [
    // a ripple in the sand
    () => ['.44..', '3..43'],
    // a pebble
    () => ['.33.', '3mmn', '.nn.'],
    // a small bone
    () => ['w...w', 'wWWWx', 'W...x'],
    // a dry tuft
    () => ['3.y.3', '.3y3.', '.232.'],
  ],
};
