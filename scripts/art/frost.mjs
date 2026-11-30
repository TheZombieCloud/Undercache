// The frost world: a frozen island. Snow on the ground, ice on the water, firs under snow.
// Sixteen pixels to a square. draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs frost
import { canvas, frames } from './draw.mjs';

/** The two ground colours of this world, for the preview sheet. */
export const GROUND = ['#e9f1f5', '#cfe0ea'];

/**
 * Every thing of this world: its plain name, the ground it likes ('.' shore, 'g' open ground,
 * 't' woods, 'r' rock), its shape if it stands on more than one square (rows from the north,
 * '#' a square it stands on), whether it moves (two frames), and what the drawing shows.
 */
export const FROST_INFO = {
  polarbear: { name: "Polar bear", home: ['g', '.'], draw: "a polar bear on all fours, facing west, heavy and white with a dark nose" },
  walrus: { name: "Walrus", home: ['.'], draw: "a walrus hauled out, brown and bulky, two long white tusks" },
  sled: { name: "Sled", home: ['g'], draw: "a wooden sled with curled runners and a red blanket or parcel on it" },
  icehole: { name: "Fishing hole", home: ['g', '.'], draw: "a round hole cut in the ice showing dark water, a short rod propped over it, a fish lying beside it" },
  snowfort: { name: "Snow fort", home: ['g'], draw: "a low round wall of snow blocks with a little flag and a pile of snowballs" },
  reindeer: { name: "Reindeer", home: ['g', 't'], draw: "a reindeer, facing west, big antlers, a red nose" },
  skates: { name: "Ice skates", home: ['g', '.'], draw: "a pair of ice skates hung by their laces, white boots and bright blades, big enough to read" },
  iceswan: { name: "Ice sculpture", home: ['g', 'r'], draw: "a swan carved from clear blue ice on a block of ice" },
  cocoa: { name: "Mug of cocoa", home: ['g'], moves: true, draw: "a giant red mug of cocoa with marshmallows and a curl of steam" },
  skis: { name: "Skis", home: ['g'], draw: "a pair of skis and two poles stuck upright in a mound of snow" },
  hotspring: { name: "Hot spring", home: ['r', 'g'], moves: true, draw: "a small pool of warm turquoise water ringed with dark stones, steam rising" },
  yeti: { name: "Yeti", home: ['r', 'g'], draw: "a shaggy white yeti standing with arms out, blue face, friendly not frightening" },
  cabin: { name: "Log cabin", home: ['g', 't'], moves: true, draw: "a log cabin with a thick cap of snow on the roof, a lit window, smoke from the chimney" },
  mammoth: { name: "Woolly mammoth", home: ['g'], shape: ['##', '##'], draw: "a woolly mammoth facing west: shaggy brown, a domed head, long curved tusks and the trunk at the west end" },
  icepalace: { name: "Ice palace", home: ['r', 'g'], shape: ['.#.', '###'], draw: "a palace of pale blue ice: a wide low wall with two small towers, and one tall spire over the middle" },
};

/** A canvas for a thing on one square (19 x 22 at most). Fills keep one pixel in from every edge: the outline goes there. */
const one = () => canvas(19, 22);

/** A drawing made by hand, as rows of letters, on a canvas with room for its outline. An 'o' inside it is a line drawn within the thing. */
const hand = (lines) => canvas(Math.max(...lines.map((l) => l.length)) + 2, lines.length + 2).paste(lines, 1, 1);

/** Rows of letters turned left to right. */
const turned = (lines) => lines.map((l) => [...l].reverse().join(''));

/** The drawings, by kind: () => rows. A thing that moves returns two frames of the same size: frames(c1, c2). */
export const FROST = {
  // Facing west. White on snow: the blue shade under the belly and down the rump, and the outline, carry it.
  polarbear: () => hand([
    '..........wwwww..',
    '.......wwwwwwwww.',
    '.....w.wwwwwwwwwC',
    '...wwwwwwwwwwwwCC',
    '.wwwowwwwwwwwwCCV',
    'KwwwwwwwwwwwwCCVV',
    'wwwwwwwwwCCCCCVVV',
    '.wwCCCCCCCCCVVVVJ',
    '....CCCCCCVVVVVJJ',
    '.....CCCVVVVVVJJJ',
    '.....wCVJ....CVVJ',
    '.....wCVJ....CVVJ',
    '.....wCVJ....CVJJ',
    '....wwCVJ...CCVVJ',
  ]).rows(),

  // Head on at the west end, the body trailing off to the east.
  walrus: () => hand([
    '..333333.........',
    '.43333332..33....',
    '4433333332.43333.',
    '44o3333o322433333',
    '43SSooSSS22333333',
    '.SS3SS3SS22233333',
    '.4SSSSSS422223333',
    '.ww1221ww12222223',
    '.ww1111ww11222222',
    '.ww1111ww11122222',
    '.wW1111wW11112222',
    '.wW1111wW11111222',
    '.2W2222W221111122',
    '3222.2223.1111211',
  ]).rows(),

  sled: () => {
    const c = one();
    // the runner along the ground, bent up and round at the west end into the top rail
    c.R(4, 15, 17, 15, '2').R(4, 10, 17, 10, '3').arc(4, 12.5, 3, 2.5, Math.PI / 2, (3 * Math.PI) / 2, '3');
    // struts
    c.R(8, 11, 8, 14, '2').R(13, 11, 13, 14, '2').R(17, 11, 17, 14, '2');
    // the slatted deck
    c.R(4, 8, 17, 9, '3').R(4, 8, 17, 8, '4').S('2', 7, 9, 11, 9, 15, 9);
    // a red parcel tied with gold, and its bow
    c.R(7, 3, 15, 7, 'R').R(7, 3, 15, 3, 's').R(7, 7, 15, 7, 'r').R(15, 4, 15, 7, 'r').S('s', 7, 4, 7, 5);
    c.R(10, 3, 11, 7, 'Y').S('Z', 10, 3, 10, 4).S('y', 11, 7).S('Y', 9, 2, 12, 2, 8, 1, 9, 1, 12, 1, 13, 1).S('Z', 8, 1, 12, 1);
    return c.rows();
  },

  icehole: () => {
    const c = hand([
      '........4........',
      '.........4.......',
      '..........3......',
      '...........3.....',
      '............3....',
      '.............2...',
      '..............2..',
      '.......CCCCC.ww2.',
      '....CCCCCCCCVwwwC',
      '...CCCAAAAAAAVwCV',
      '...CCAuqqqqquAVVV',
      '...CVuuuuuuuuuVVA',
      '...VVVuUUuuuuVVVA',
      '....VVwwwwwwwVVA.',
      '.RRR..VVVVVVAA...',
      'RosssRR..........',
      '.sws..R..........',
    ]);
    // the line and its float, drawn over the outline so that they stay thin
    c.outline().R(9, 2, 9, 10, 'o').S('R', 9, 11).S('w', 9, 12);
    return c.rows({ outline: false });
  },

  snowfort: () => {
    const c = hand([
      '.......2Rs.......',
      '.......2RRRs.....',
      '.......2RRr......',
      '.......2.........',
      'www...www...CCV..',
      'wwC...wwC...CVV..',
      'wwwwwwwwwCCCCCV..',
      'wwwwJwwwwCJCCVV..',
      'wwwCJwwwCCJCCVV..',
      'VVVVVVVVVJJJJJJ..',
      'wwJwwwwwJCCCCJV..',
      'wwJwwwCCJCCCVJV..',
      'CCJCCCCCJVVVVJJ..',
      '.................',
      '.................',
    ]);
    // snowballs piled against the wall: each has a dark ring where it lies on the wall or on another
    const ball = (x, y) => {
      c.R(x, y - 1, x + 2, y + 3, 'o', 'wCVJo').R(x - 1, y, x + 3, y + 2, 'o', 'wCVJo');
      c.R(x, y, x + 2, y + 2, 'w').S('C', x + 2, y, x, y + 2).S('V', x + 2, y + 1, x + 1, y + 2).S('J', x + 2, y + 2);
    };
    ball(11, 13);
    ball(15, 13);
    ball(13, 9);
    return c.rows();
  },

  // Facing west.
  reindeer: () => hand([
    '.4..4....4..4....',
    '.4..4....4..4....',
    '.44.4....4.43....',
    '..444....433.....',
    '...4......3......',
    '...43....33......',
    '....3...3.2......',
    '....4433332......',
    '..4433o3332......',
    'sR33333W32.......',
    'RR333.WWW34444433',
    '......WWW3333333w',
    '......WWx3333333w',
    '.......x33333332w',
    '.......2222222222',
    '.......3o2....3o2',
    '.......3o2....3o2',
    '.......3o2....3o2',
    '.......3o2....3o2',
    '.......1o1....1o1',
  ]).rows(),

  skates: () => {
    const c = one();
    // the post they hang from, standing in a little drift
    c.R(9, 1, 9, 20, '2').R(8, 2, 10, 2, '3').S('3', 9, 1).E(9, 20, 4, 1.2, 'w').S('V', 11, 20, 12, 20);
    // one skate, toe to the west: a white laced boot, a brown sole and heel, the blade under it
    const skate = [
      '....wwwC..',
      '....wowC..',
      '....wwCC..',
      '...wowCV..',
      '..wwwwCV..',
      '.wwowCCV..',
      'wwwwwCCVV.',
      'wwwwCCVVJ.',
      '3222222211',
      'J.II..II..',
      'JwwJJJJJJJ',
    ];
    c.paste(turned(skate), 8, 6).paste(skate, 1, 8);
    // the laces they hang by, drawn over the outline so that they stay thin
    c.outline().L(9, 3, 7, 6, 'o').L(10, 3, 11, 4, 'o');
    return c.rows({ outline: false });
  },

  iceswan: () => hand([
    '...CC............',
    '..CCVV...........',
    '.AAVoV...........',
    '....CV...........',
    '....CV........V..',
    '...wCV.......CV..',
    '...CV.......CVVA.',
    '...CV......CCVAA.',
    '...CCV....CCVVAA.',
    '....CVV.CCCVVAAA.',
    '....wCCCCVVVVAAU.',
    '....CCVVVVVVAAAU.',
    '.....VVVVVAAAAU..',
    '......VAAAAAUU...',
    '..CCCCCCCCCCCCC..',
    '..wVVVwVVVVVVAA..',
    '..wVVwVVVVVVAAA..',
    '..VVwVVVVVVAAAU..',
    '..VAAAAAAAAAAUU..',
  ]).rows(),

  cocoa: () => {
    const draw = (lean) => {
      const c = one();
      // the mug and its handle
      c.cyl(2, 10, 13, 20, 'red').R(2, 20, 13, 20, 'r').R(14, 12, 16, 17, 'R').R(14, 13, 15, 16, '.').S('s', 14, 12, 15, 12).S('r', 16, 15, 16, 16, 16, 17, 15, 17);
      c.R(2, 14, 13, 14, 'w').S('W', 12, 14, 13, 14);
      // the cocoa, and marshmallows heaped in it
      c.R(2, 9, 13, 9, 's').R(3, 9, 12, 9, '2').S('1', 10, 9, 11, 9, 12, 9);
      c.R(4, 7, 6, 9, 'w').R(7, 6, 9, 8, 'w').R(10, 7, 11, 9, 'w').S('W', 6, 9, 9, 8, 11, 9, 6, 8).S('x', 9, 7);
      // a curl of steam
      const x = 8 + lean;
      c.S('w', x, 4, x + 1, 4, x + 1, 3, x + 2, 3, x + 2, 2, x + 1, 1, x, 1).S('V', x + 1, 2);
      return c;
    };
    return frames(draw(0), draw(-2));
  },

  skis: () => {
    const c = hand([
      '...vP......LP....',
      '....vP.....LP....',
      '.i..vP....LP...i.',
      '.i...vP...LP...i.',
      '.J...vP...LP...J.',
      '.J....vP.LP....J.',
      '.J....vP.LP....J.',
      '.J.....vLP.....J.',
      '.J.....LPP.....J.',
      '.J.....LPvP....J.',
      '.J....LP.vP....J.',
      '.J....LP.vP....J.',
      '.J...LP...vP...J.',
      'YYY..LP...vP..YYY',
      '.J...LP...vP...J.',
      '.J..LPwwww.vP..J.',
      '.JwwLPwwwwCCvPCJ.',
      '.wwwwwwwCCCCCVVV.',
      'wwwwCCCCCCVVVVVJJ',
    ]);
    return c.rows();
  },

  hotspring: () => {
    const draw = (phase) => {
      const c = one();
      const stone = (x, y, rx, ry) => c.ball(x, y, rx, ry, 'iIJ');
      // the stones at the back
      stone(4.5, 12.5, 2.2, 1.8);
      stone(8, 11.5, 2.2, 1.9);
      stone(11.5, 11.5, 2.2, 1.9);
      stone(14.5, 12.5, 2.2, 1.8);
      // the warm water
      c.E(9.5, 15.5, 6.5, 3, 'U').E(8, 14.6, 3.5, 1, 'V', ['U']).S('T', 13, 16, 14, 16, 12, 17, 13, 17).S('w', 6, 15);
      // the stones at the sides and the front
      stone(2.5, 15, 2, 2);
      stone(16.5, 15, 2, 2);
      stone(5, 18, 2.4, 2);
      stone(9.5, 19, 2.6, 1.8);
      stone(14, 18, 2.4, 2);
      // three wisps of steam, wavering
      const wisp = (x, y0, y1, k) => { for (let y = y0; y <= y1; y++) c.S(y < y0 + 2 ? 'C' : 'w', x + [0, 0, 1, 1, 0, 0, -1, -1][(y + k + phase * 4) % 8], y); };
      wisp(6, 5, 10, 0);
      wisp(9, 1, 9, 3);
      wisp(13, 4, 10, 6);
      return c;
    };
    return frames(draw(0), draw(1));
  },

  yeti: () => {
    const c = one();
    // legs and big blue feet
    c.R(5, 16, 8, 19, 'C').R(10, 16, 13, 19, 'V').R(4, 20, 8, 20, 'A').R(10, 20, 14, 20, 'A').S('Q', 8, 20, 14, 20);
    // arms out and up, a blue hand on each
    c.L(5, 10, 2, 6, 'w', 3).L(13, 10, 16, 6, 'V', 3).R(1, 3, 3, 4, 'A').R(15, 3, 17, 4, 'A').S('Q', 17, 4, 3, 4);
    // body and head, one shaggy pear
    c.ball(9, 12.5, 5.5, 6, 'snow').ball(9, 6, 4.5, 4.5, 'snow');
    // tufts: on the crown, under the arms, round the hem
    c.S('w', 7, 1, 10, 1).S('J', 4, 17, 6, 18, 9, 18, 12, 18, 14, 17);
    // the face: blue, two eyes and a smile
    c.E(9, 6.5, 3, 2.4, 'A').S('o', 8, 6, 10, 6).S('q', 8, 8, 9, 8, 10, 8).S('V', 7, 5);
    return c.rows();
  },

  cabin: () => {
    const draw = (drift) => {
      const c = one();
      // log walls, and the ends of the logs at the corners
      c.R(2, 14, 16, 20, '3');
      for (let y = 15; y <= 20; y += 2) c.R(2, y, 16, y, '2');
      c.R(2, 14, 2, 20, '2').R(16, 14, 16, 20, '1').S('4', 2, 14, 2, 16, 2, 18).S('2', 16, 14, 16, 16, 16, 18);
      // the door, and a window with the lamp lit
      c.R(4, 15, 7, 20, '1').R(5, 16, 6, 20, 'N').S('Y', 6, 18);
      c.R(9, 15, 14, 19, '1').R(10, 16, 13, 18, 'F').S('Z', 10, 16, 11, 16, 10, 17).R(12, 16, 12, 18, '1').R(10, 17, 13, 17, '1');
      // the roof under a thick cap of snow, hanging over the eaves
      c.P([[1, 14], [4, 8], [14, 8], [17, 14]], 'w').R(5, 7, 13, 7, 'w');
      c.R(11, 9, 17, 13, 'C', ['w']).R(14, 11, 17, 13, 'V', ['C']).R(1, 14, 17, 14, 'V').S('J', 3, 14, 7, 14, 8, 14, 12, 14, 16, 14).S('w', 1, 14, 5, 14, 10, 14);
      // the chimney, and its smoke
      c.R(12, 5, 14, 9, '6').R(12, 5, 12, 9, '7').S('5', 14, 7, 14, 8).R(12, 4, 14, 4, 'w');
      c.E(12 - drift, 2, 1.6, 1.3, '8').S('7', 13 - drift, 3);
      return c;
    };
    return frames(draw(0), draw(2));
  },

  // Two squares by two, facing west.
  mammoth: () => {
    const c = canvas(34, 34);
    // far legs, deep in shade
    c.R(19, 21, 21, 30, 'N').R(23, 21, 25, 30, 'N');
    // the body: highest at the shoulders, sloping down to the rump
    c.ball(21, 15, 11, 9, 'N123').ball(18, 10, 7, 6.5, 'N123', { only: '.' });
    // a ragged hem of long hair under the belly
    for (let x = 12; x <= 30; x++) c.R(x, 22, x, 23 + ((x * 7) % 3), x > 24 ? 'N' : '1', '.');
    // near legs, shaggy to the knee
    c.cyl(13, 19, 17, 30, 'N123').cyl(26, 19, 30, 30, 'N123');
    // the domed head
    c.ball(11, 9.5, 6.5, 7, '1234').ball(11, 3.5, 3, 2.5, '234', { only: '.' });
    // the trunk, hanging at the west end, curled at the tip
    c.L(5, 12, 4, 25, '2', 3).R(3, 12, 3, 25, '3', '2').S('2', 3, 27, 2, 27, 2, 26).S('1', 5, 26, 4, 27);
    // the long tusk, sweeping down, forward and up
    c.arc(6, 17, 5, 7, -0.2, Math.PI * 1.1, 'w', 2).arc(6, 17, 5, 7, 0.2, Math.PI * 0.6, 'W', 1);
    // eye and ear
    c.S('o', 8, 10).S('w', 8, 9).E(15, 10, 2, 3, '1').S('N', 16, 11, 16, 12);
    // toes
    c.S('W', 13, 30, 15, 30, 17, 30, 26, 30, 28, 30, 30, 30);
    return c.rows();
  },

  // Three squares wide. The wall and its two towers keep to the bottom sixteen rows; the spire stands over the middle square.
  icepalace: () => {
    const c = canvas(48, 50);
    // the wall, with battlements
    c.R(2, 42, 45, 48, 'V').R(2, 42, 45, 42, 'C').R(2, 47, 45, 48, 'A');
    for (let x = 3; x <= 44; x += 4) c.R(x, 40, x + 1, 41, 'C');
    // the two end towers, each under a pointed cap
    for (const x of [1, 38]) {
      c.R(x + 1, 40, x + 7, 48, 'V').R(x + 1, 40, x + 2, 48, 'C').R(x + 6, 40, x + 7, 48, 'A');
      c.P([[x, 40], [x + 4.5, 34.5], [x + 9, 40]], 'A').P([[x, 40], [x + 4.5, 34.5], [x + 4, 40]], 'V').S('u', x + 4, 43, x + 4, 44, x + 4, 45);
    }
    // the keep and its spire
    c.R(17, 30, 30, 48, 'V').R(17, 30, 19, 48, 'C').R(28, 30, 30, 48, 'A');
    c.R(20, 14, 27, 30, 'V').R(20, 14, 21, 30, 'C').R(26, 14, 27, 30, 'A');
    c.P([[19, 15], [23.5, 1.5], [28.5, 15]], 'A').P([[19, 15], [23.5, 1.5], [23, 15]], 'V');
    // windows and the gate
    c.R(23, 19, 24, 22, 'u').R(22, 33, 25, 36, 'u').E(23.5, 44, 3, 4, 'u').R(21, 45, 26, 48, 'u').R(21, 48, 26, 48, 'U');
    return c.rows();
  },
};

/**
 * What the ground of this world is dressed with, each () => rows.
 * trees: three firs under snow (tall and narrow, a broad one, a small bare birch). rocks: two grey boulders capped with snow. peaks: two icy mountains, blue shadows and white tops. reeds: frozen reeds, pale and stiff. bush: two snowy shrubs with red berries. bits: four tiny things for snowy ground (a tuft poking through, animal tracks, an ice crystal, a pebble).
 */
export const FROST_DECOR = {
  trees: [
    // a tall narrow fir
    () => hand([
      '.....ww.....',
      '....wwC.....',
      '....wwCV....',
      '....cbba....',
      '...wwwCV....',
      '..wwwwCCV...',
      '..bcbbbaa...',
      '..wwwwCCVV..',
      '.wwwwwCCCVV.',
      '.cbcbbbabaa.',
      '.wwwwwwCCVV.',
      'wwwwwwCCCCVV',
      'cbcbbcbbabaa',
      '....a21a....',
      '.....21.....',
      '.....21.....',
    ]).rows(),
    // a broad fir
    () => hand([
      '......ww......',
      '.....wwCV.....',
      '....wwwCCV....',
      '...wwwwCCVV...',
      '...cbcbbbaa...',
      '..wwwwwCCCVV..',
      '.wwwwwwCCCCVV.',
      '.cbcbbcbbabaa.',
      '.wwwwwwwCCCVV.',
      'wwwwwwwCCCCCVV',
      'cbcbcbbcbbabaa',
      '....ba21aa....',
      '......21......',
      '......21......',
    ]).rows(),
    // a small bare birch
    () => hand([
      '.w.....w..',
      '.w..w..w..',
      '..w.w.w..w',
      '..w.wCw.w.',
      'w..wwC.w..',
      '.w..wCw...',
      '..wwwV....',
      '....iV....',
      '....wV....',
      '....wi....',
      '....wV....',
      '....wV....',
    ]).rows(),
  ],
  rocks: [
    () => {
      const c = canvas(16, 12);
      c.ball(7.5, 6.5, 6.5, 4.5, 'stone').R(1, 10, 14, 11, '.');
      c.E(6.5, 3.5, 5, 2, 'w').S('C', 9, 4, 10, 4, 11, 4).S('V', 11, 5, 12, 5).S('w', 3, 5, 2, 5);
      return c.rows();
    },
    () => {
      const c = canvas(16, 12);
      c.P([[2, 10], [5, 2], [8, 1], [11, 10]], '7').P([[8, 1], [11, 10], [7, 10]], '6').R(11, 7, 13, 10, '6').S('5', 13, 9, 13, 10, 10, 10, 9, 10);
      c.S('w', 5, 2, 6, 2, 7, 1, 6, 1, 5, 3, 6, 3, 4, 4, 11, 6, 12, 6).S('C', 7, 2, 8, 2, 7, 3).S('8', 3, 7, 4, 6, 3, 8);
      return c.rows();
    },
  ],
  peaks: [
    () => hand([
      '......ww.....',
      '.....wwwC....',
      '....wwwCCA...',
      '....wCwCAA...',
      '...CCCVCAAA..',
      '..CCCVVVAAAU.',
      '..CCVVVVAAAUU',
      '.CCVVVVVVAAUU',
      'CCVVVVVVVAAAUU',
      'CVVVVVVVVVAAUUU',
    ]).rows(),
    () => hand([
      '.........ww...',
      '...ww...wwCA..',
      '..wwCA.wwCCAA.',
      '.wwCCAACCVAAA.',
      '.CCVVAAACVVAAU',
      'CCVVVAAUVVVAUU',
      'CVVVVAAUUVVAUU',
    ]).rows(),
  ],
  reeds: [
    () => ['.J...J.', '.4.J.4.', '.4.4.4.', '.x.4.x.', '.x.x.x.', '3x.x.x3', '.3.3.3.'],
    () => ['J...J...J', '4.J.4...4', '4.4.x.J.4', 'x.4.x.4.x', 'x.x.x.4.x', '3.x.3.x.3', '3.3.3.3.3'],
  ],
  bush: [
    () => hand(['..wwwC..', '.wwwCCV.', 'wwdRcCVV', 'dcccbRba', 'cRcbbbaa', '.bbbaaa.']).rows(),
    () => hand(['...ww...', '.wwwwCV.', 'wwcwCRVV', 'dRccbbba', '.cbbRaa.']).rows(),
  ],
  bits: [
    () => ['.3.4.', '4.3.4', '.343.'],
    () => ['J..J.', '.....', '.J..J'],
    () => ['.A.', 'AVA', '.A.'],
    () => ['.76.', '7665', '.JJ.'],
  ],
};
