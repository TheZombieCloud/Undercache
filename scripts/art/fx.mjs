// Creatures, weather and the treasure chest: small drawings that move, used by the game to bring
// the map to life and for the moment a cache is found.
// draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs fx
import { canvas, frames, still } from './draw.mjs';

/** Open sea and shallow water: what most of these are seen against. */
export const GROUND = ['#62c2d0', '#9be0d2'];

/**
 * Each drawing: how many frames (or variants) it has, the largest it may be (wide, tall), and
 * what it shows. Every frame of one drawing is the same size.
 */
export const FX_INFO = {
  gull: { frames: 2, size: [11, 6], draw: "a white gull in flight seen from the side, grey wing tips: frame 1 wings up in a V, frame 2 wings down. Facing east." },
  parrotfly: { frames: 2, size: [11, 7], draw: "a red parrot in flight with blue wing tips and a yellow tail streak: wings up, wings down. Facing east." },
  bat: { frames: 2, size: [11, 6], draw: "a bat in flight in night black with purple wing membranes: wings up, wings down." },
  butterfly: { frames: 2, size: [7, 6], draw: "a butterfly seen from above: wings open, wings half closed. Draw the wings in the reds (R with s highlights, r edge) so the game can repaint them." },
  fish: { frames: 3, size: [9, 9], draw: "a silver blue fish leaping: rising nose up, level at the top of its leap, diving nose down. No water in the drawing." },
  splash: { frames: 2, size: [11, 5], draw: "white water thrown up where something hit the surface: small and tight, then wide and low. No outline." },
  duck: { frames: 2, size: [10, 8], draw: "a duck swimming, seen from the side, facing east, green head, a short V of wake behind it: frame 2 bobs one pixel and the wake changes." },
  crab: { frames: 2, size: [9, 6], draw: "a small red crab seen from the front, claws up: frame 2 has the legs on the other step." },
  spout: { frames: 3, size: [14, 12], draw: "the dark back of a whale just breaking the surface with a spout of water above it: spout rising, spout full and split in two, spout falling as drops." },
  dolphin: { frames: 3, size: [13, 9], draw: "a dolphin leaping in an arc: coming up, at the top of the arc, going in. Grey blue with a pale belly." },
  floe: { frames: 2, size: [12, 6], draw: "two different slabs of floating ice seen from above: white tops, a pale blue edge on the south side. Two variants, not an animation. No outline." },
  lily: { frames: 2, size: [6, 4], draw: "a lily pad seen from above: plain green with a notch, and one with a pink flower. Two variants. No outline: give it a dark green rim yourself." },
  smoke: { frames: 3, size: [7, 7], draw: "a puff of pale grey smoke: small and dense, bigger and softer, large and thin with gaps. No outline." },
  tumble: { frames: 2, size: [8, 8], draw: "a tumbleweed rolling: the same ball of twigs turned a quarter turn." },
  wisp: { frames: 2, size: [7, 10], draw: "a pale ghostly wisp, a tapering flame of ice white and glacier blue with two dark eyes: leaning left, leaning right. No outline." },
  lavabubble: { frames: 3, size: [7, 5], draw: "a bubble on lava: a low swell, a round bright bubble, a burst with flying drops. Lava red, flame orange and yellow. No outline." },
  coin: { frames: 4, size: [7, 7], draw: "a gold coin spinning: face on, three quarters, edge on, three quarters the other way." },
  sparkle: { frames: 3, size: [7, 7], draw: "a four pointed star of light: a dot, a small cross, a full star with a white middle and yellow points. No outline." },
  chestsmall: { frames: 3, size: [16, 14], draw: "the treasure chest as it stands on the map: only its lid showing above a mound of earth, the whole chest closed, the chest open with gold showing. Wood with iron bands and a gold lock." },
  chest: { frames: 3, size: [34, 30], draw: "the treasure chest drawn large for the moment a cache is found, seen from the front and a little above: closed, lid lifted a hand with gold light spilling out of the gap, and wide open with the lid thrown back and heaped coins, a few gems and a string of pearls inside. Rich wood with a grain, iron bands with rivets, a gold lock plate. This is the reward: make it the best drawing in the game." },
};

/** Rows of letters on a canvas, with a pixel of room all round for the outline. */
const art = (...rows) => canvas(rows[0].length + 2, rows.length + 2).paste(rows, 1, 1);

/** Rows of letters turned a quarter turn clockwise. */
const turn = (rows) => [...rows[0]].map((_, x) => rows.map((row) => row[x]).reverse().join(''));

/**
 * The drawings, by name: () => [rows, rows, ...], one for each frame.
 * frames(c1, c2, ...) outlines the canvases and trims them together, so they come out the same size.
 * still(c1, c2, ...) does the same without an outline, for water, smoke and light.
 */
export const FX = {
  gull: () => frames(
    art(
      '.II...II.',
      '..ww.ww..',
      'xWwwwwwwY',
      '.........',
    ),
    art(
      '.........',
      'xWwwwwwwY',
      '..ww.ww..',
      '.II...II.',
    ),
  ),

  parrotfly: () => frames(
    art(
      '.QQ...QQ.',
      '..RR.RR..',
      'rrRRRRsoW',
      'YYrrRRR..',
      '.........',
    ),
    art(
      '.........',
      'rrRRRRsoW',
      'YYrrRRR..',
      '..RR.RR..',
      '.QQ...QQ.',
    ),
  ),

  bat: () => frames(
    art(
      'P.......P',
      'vP.K.K.Pv',
      '.vPKKKPv.',
      '...vKv...',
    ),
    art(
      '...K.K...',
      '.vPKKKPv.',
      'vPvvKvvPv',
      'P.......P',
    ),
  ),

  butterfly: () => frames(
    art(
      'sR.sR',
      'RRKRR',
      'rRKRr',
      '.r.r.',
    ),
    art(
      '.s.s.',
      '.RKR.',
      '.RKR.',
      '.r.r.',
    ),
  ),

  fish: () => {
    const up = ['...QB', '..QoJ', 'QQBJ.', '.QB..', '.QQ..'];
    const level = ['Q..QQQ.', 'QQBBBoB', 'Q..JJJ.'];
    return frames(canvas(9, 9).paste(up, 1, 3), canvas(9, 9).paste(level, 1, 1), canvas(9, 9).paste(turn(up), 3, 3));
  },

  splash: () => still(
    art(
      '...........',
      '.....w.....',
      '...w.w.w...',
      '....wCw....',
      '...AwwwA...',
    ),
    art(
      '...........',
      '...........',
      'w..w...w..w',
      '.wCw.A.wCw.',
      'AAVwAAAwVAA',
    ),
  ),

  duck: () => {
    const draw = (dy, wake) => {
      const c = canvas(10, 8);
      c.paste(['...cb.', '...bKY', 'w..ww.', '577822', '.67721'], 3, 1 + dy);
      c.outline();
      c.S('w', ...wake);
      return c;
    };
    return still(draw(0, [1, 6, 0, 5, 1, 7, 2, 7]), draw(1, [0, 4, 1, 5, 0, 7, 1, 7]));
  },

  crab: () => frames(
    art(
      'sR...sR',
      'R.w.w.R',
      'RsRRRRr',
      'r.r.r.r',
    ),
    art(
      'sR...sR',
      'R.w.w.R',
      'RsRRRRr',
      '.r.r.r.',
    ),
  ),

  spout: () => {
    const whale = (water) => {
      const c = canvas(14, 12);
      c.paste(['...iIIIIi...', '.iIIIIiiiii.', 'iiiiiiKKKKKK'], 1, 8);
      c.outline();
      c.paste(water, 0, 0);
      c.paste(['w............w', '.wwVwwVwwVwwV.'], 0, 10);
      return c;
    };
    return still(
      whale([
        '..............',
        '..............',
        '..............',
        '..............',
        '.....ww.......',
        '.....wV.......',
        '.....wV.......',
        '.....wV.......',
      ]),
      whale([
        '..............',
        '..ww....ww....',
        '.w.ww..ww.w...',
        '.w...ww...w...',
        '.....wV.......',
        '.....wV.......',
        '.....wV.......',
        '.....wV.......',
      ]),
      whale([
        '..............',
        '..V......V....',
        '..w..V...w....',
        'V....w.....V..',
        'w..V....V..w..',
        '...w....w.....',
        '..............',
        '.....wV.......',
      ]),
    );
  },

  dolphin: () => frames(
    art(
      '...........',
      '.....Ii....',
      '...IIoI....',
      '.IIJIIw....',
      'IIJIIww....',
      '.IIIww.....',
      '.IIww......',
    ),
    art(
      '....II.....',
      '..JJJIII...',
      '.IJIIIIIoI.',
      'II.wwwwwwIi',
      'I..........',
      'iI.........',
      '...........',
    ),
    art(
      '...........',
      '...i.i.....',
      '....I......',
      '....IIIi...',
      '.....IJII..',
      '......wIII.',
      '.......wwI.',
    ),
  ),

  floe: () => still(
    art(
      '..wwwwwww...',
      '.wwwwwwwwww.',
      'wwwwCwwwwwww',
      'wwwwwwwCCwwA',
      'AwwwwwwwwwAA',
      '.AAAAAAAAA..',
    ),
    art(
      '....wwwww...',
      '..wwwwwwww..',
      '.wwwCCwwwwww',
      'wwwwwwwwwwwA',
      '.AAwwwwwwAA.',
      '...AAAAAA...',
    ),
  ),

  lily: () => still(
    art(
      '.bccb.',
      'bdec..',
      'bcdcca',
      '.abba.',
    ),
    art(
      '.bGGb.',
      'bGZGcb',
      'bcGcca',
      '.abba.',
    ),
  ),

  smoke: () => still(
    art(
      '.......',
      '.......',
      '.......',
      '..88...',
      '.8887..',
      '.8877..',
      '..76...',
    ),
    art(
      '.......',
      '..888..',
      '.88888.',
      '.888877',
      '.88877.',
      '..777..',
      '.......',
    ),
    art(
      '..88.8.',
      '.8..888',
      '88.8..8',
      '8....87',
      '.88.87.',
      '..8.7..',
      '.......',
    ),
  ),

  tumble: () => {
    // The twigs ('#') and the gaps between them: the second frame is the same ball a quarter turn on.
    const twigs = ['.####.', '##..##', '#.##.#', '#.#..#', '##.#.#', '.####.'];
    const ball = (mask) => {
      const c = canvas(8, 8);
      mask.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '#') c.S(x + y < 4 ? '4' : x + y < 8 ? '3' : '2', x + 1, y + 1);
        else if (x > 0 && x < 5 && y > 0 && y < 5) c.S('1', x + 1, y + 1);
      }));
      return c;
    };
    return frames(ball(twigs), ball(turn(twigs)));
  },

  wisp: () => {
    const left = ['.A.....', '.AC....', '..CA...', '..CCA..', '.ACwCA.', 'ACwwwCA', 'AwKwKwA', 'ACwwwCA', '.ACCCA.', '..AAA..'];
    return still(art(...left), art(...left).flip());
  },

  lavabubble: () => still(
    art(
      '.......',
      '.......',
      '.......',
      '..fFf..',
      '.OfffO.',
    ),
    art(
      '.......',
      '..fFf..',
      '.fFZFf.',
      '.fFFff.',
      '.OfffO.',
    ),
    art(
      'F.....f',
      '..F.f..',
      'f.....F',
      '.f...f.',
      '.Of.fO.',
    ),
  ),

  coin: () => frames(
    art(
      '.ZZY.',
      'ZZYYY',
      'ZYyYy',
      'YYYYy',
      '.Yyy.',
    ),
    art(
      '..Z..',
      '.ZYy.',
      '.ZYy.',
      '.YYy.',
      '..y..',
    ),
    art(
      '..Z..',
      '..Y..',
      '..Y..',
      '..Y..',
      '..y..',
    ),
    art(
      '..Z..',
      '.yYZ.',
      '.yYZ.',
      '.yYY.',
      '..y..',
    ),
  ),

  sparkle: () => still(
    art(
      '.......',
      '.......',
      '.......',
      '...w...',
      '.......',
      '.......',
      '.......',
    ),
    art(
      '.......',
      '.......',
      '...Z...',
      '..ZwZ..',
      '...Z...',
      '.......',
      '.......',
    ),
    art(
      '...Y...',
      '...Z...',
      '..ZwZ..',
      'YZwwwZY',
      '..ZwZ..',
      '...Z...',
      '...Y...',
    ),
  ),

  chestsmall: () => frames(
    art(
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '.4JI444433JI3.',
      '44JI444333JI32',
      'm3Ji333333Ji2n',
      'mmmi33ZY33nmnn',
      'mnmmmmmmnmnnnn',
      'nmnnmnnnnnnnNn',
      'nnnNnnnNnnnNNn',
    ),
    art(
      '..............',
      '..............',
      '.4JI444433JI3.',
      '44JI444333JI32',
      '33Ji333333Ji22',
      '32Ji332233Ji21',
      'ooooooZYoooooo',
      '33JI33Yy33JI22',
      '33Ji33oy33Ji22',
      '22Ji222222Ji21',
      '22Ji222222Ji11',
      '11ii111111ii11',
    ),
    art(
      '.3JI333333JI2.',
      '31NNNNNNNNNN12',
      '31NN1111NNNN12',
      '31N11ZY1Z11N12',
      '3ZYZYYZYYZYYZ2',
      'YZYYZYyYZYYyYZ',
      'ooooooZYoooooo',
      '33JI33Yy33JI22',
      '33Ji33oy33Ji22',
      '22Ji222222Ji21',
      '22Ji222222Ji11',
      '11ii111111ii11',
    ),
  ),

  chest: () => {
    // The box: two boards, an iron rim and base, two straps with rivets, the gold lock plate.
    const box = (c, lit) => {
      c.R(3, 17, 30, 28, '2');
      c.R(3, 19, 30, 21, '3').R(3, 23, 30, 23, '3').R(3, 22, 30, 22, '1');
      // grain
      c.R(4, 20, 5, 20, '2').R(11, 20, 13, 20, '2').R(21, 20, 22, 20, '2').R(28, 20, 29, 20, '2');
      c.R(3, 19, 4, 19, '4').R(10, 19, 11, 19, '4').R(20, 19, 21, 19, '4').R(27, 19, 28, 19, '4');
      c.R(4, 25, 5, 25, '1').R(11, 25, 14, 25, '1').R(19, 25, 21, 25, '1').R(28, 25, 30, 25, '1');
      c.R(10, 24, 12, 24, '3').R(22, 24, 23, 24, '3').R(16, 26, 18, 26, '1').R(27, 26, 28, 26, '1');
      // iron rim and base
      c.R(3, 17, 30, 17, lit ? 'J' : 'I').R(3, 27, 30, 27, 'I').R(3, 28, 30, 28, 'i');
      // straps and rivets
      for (const x of [7, 24]) {
        c.R(x, 17, x, 28, 'J').R(x + 1, 17, x + 1, 28, 'I').R(x + 2, 17, x + 2, 28, 'i');
        c.S('8', x + 1, 20, x + 1, 25).S('i', x + 1, 21, x + 1, 26);
      }
      // lock plate and keyhole
      c.R(14, 17, 19, 22, 'Y').R(15, 23, 18, 23, 'y').R(14, 17, 18, 17, 'Z').R(14, 17, 14, 20, 'Z').R(19, 18, 19, 22, 'y').R(15, 22, 18, 22, 'y');
      c.R(16, 19, 17, 21, 'o');
      return c;
    };
    // The lid from the front, its top `y` rows down the canvas.
    const lid = (c, y) => {
      c.R(5, y, 28, y, '4').R(4, y + 1, 29, y + 1, '4').R(3, y + 2, 30, y + 7, '3');
      c.R(3, y + 3, 30, y + 3, '2').R(3, y + 7, 30, y + 7, '2');
      c.R(3, y + 2, 3, y + 6, '4').R(30, y + 2, 30, y + 7, '2');
      c.R(11, y + 1, 14, y + 1, '3').R(19, y + 5, 22, y + 5, '2').R(11, y + 5, 12, y + 5, '4').R(27, y + 5, 28, y + 5, '2').R(4, y + 5, 5, y + 5, '2');
      c.R(3, y + 8, 30, y + 8, 'J');
      for (const x of [7, 24]) {
        c.R(x, y, x, y + 8, 'J').R(x + 1, y, x + 1, y + 8, 'I').R(x + 2, y, x + 2, y + 8, 'i');
        c.S('8', x + 1, y + 1, x + 1, y + 5).S('i', x + 1, y + 2, x + 1, y + 6);
      }
      // the hasp
      c.R(15, y + 5, 18, y + 10, 'Y').R(15, y + 5, 15, y + 9, 'Z').R(18, y + 6, 18, y + 10, 'y');
      return c;
    };
    const closed = lid(box(canvas(34, 30), false), 7);
    closed.R(3, 16, 14, 16, 'o').R(19, 16, 30, 16, 'o');

    const ajar = box(canvas(34, 30), true);
    ajar.R(3, 13, 30, 16, 'Y').R(6, 14, 27, 16, 'Z').R(10, 14, 23, 15, 'w').R(3, 13, 30, 13, 'y');
    lid(ajar, 4);
    ajar.R(3, 17, 30, 17, 'Z', ['J']);
    ajar.outline();
    ajar.S('Z', 2, 14, 2, 15, 31, 14, 31, 15).S('Y', 1, 14, 32, 15, 1, 12, 32, 12, 1, 17, 32, 17).S('y', 0, 14, 33, 15, 0, 11, 33, 11);

    const open = canvas(34, 30);
    // the inside of the lid
    open.R(5, 1, 28, 1, 'J').R(4, 2, 29, 2, 'N').R(3, 3, 30, 16, 'N');
    open.R(4, 6, 29, 16, '1').R(4, 9, 29, 9, 'N').R(4, 5, 29, 5, 'o');
    open.R(3, 3, 3, 16, '3').R(30, 3, 30, 16, '2').S('3', 4, 2).S('2', 29, 2);
    open.R(15, 2, 18, 4, 'Y').R(15, 2, 15, 4, 'Z').R(18, 3, 18, 4, 'y');
    // the glow and the heap
    open.P([[4, 17], [4, 12], [7, 10], [10, 8], [13, 7], [21, 7], [24, 8], [27, 10], [30, 12], [30, 17]], '2', ['1', 'N']);
    open.P([[4, 17], [4, 14], [7, 12], [10, 10], [13, 9], [21, 9], [24, 10], [27, 12], [30, 14], [30, 17]], 'y');
    const coin = (x, y) => open.S('Z', x, y, x + 1, y).S('Y', x + 2, y, x, y + 1, x + 1, y + 1).S('y', x + 2, y + 1);
    [[13, 9], [17, 9], [10, 10], [14, 10], [18, 10], [21, 10], [8, 11], [12, 11], [16, 11], [20, 11], [23, 11], [6, 12], [10, 12], [14, 12], [18, 12], [22, 12], [25, 12],
      [5, 13], [9, 13], [13, 13], [17, 13], [21, 13], [25, 13], [4, 14], [7, 14], [11, 14], [15, 14], [19, 14], [23, 14], [27, 14], [5, 15], [9, 15], [13, 15], [17, 15], [21, 15], [25, 15]].forEach(([x, y]) => coin(x, y));
    box(open, true);
    [[4, 16], [8, 16], [12, 16], [20, 16], [24, 16], [27, 16]].forEach(([x, y]) => coin(x, y));
    // gems
    open.S('s', 9, 12).S('R', 8, 13, 9, 13, 10, 13).S('r', 9, 14);
    open.S('e', 20, 10).S('c', 21, 10, 20, 11).S('b', 21, 11);
    open.S('B', 15, 12).S('Q', 16, 12, 15, 13).S('q', 16, 13);
    // pearls
    open.S('w', 19, 15, 21, 17, 22, 19, 23, 21, 25, 20, 26, 18, 27, 16).S('x', 20, 16, 21, 18, 22, 20, 24, 21, 26, 19, 27, 17);
    // glints
    open.S('w', 24, 6, 24, 7, 24, 8, 23, 7, 25, 7, 16, 8, 7, 11);
    return frames(closed, still(ajar)[0] ? ajar : ajar, open);
  },
};
