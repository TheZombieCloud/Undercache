import type { KeepsakeId } from '../shared/keepsakes';
import type { Tint } from '../shared/site';

/*
 * Every sprite is drawn by hand as rows of palette letters, one letter per art pixel.
 * '.' is see-through. Light comes from the top-left: each material has a ramp from
 * its lit side to its shaded side, and everything has the same dark plum outline.
 *
 *   o outline
 *   1 2 3 4   wood, dark to light (4 is also straw)
 *   5 6 7 8   stone, dark to light
 *   a b c d e leaves, dark to light
 *   r R s     red, dark to light
 *   w W x     white, cream, cream in shade
 *   y Y Z     gold, dark to light
 *   u U V     water and glass, dark to light
 *   f F       flame
 *   i I J     iron, dark to light
 *   n m       dug earth, dark and light (also rust)
 *   q Q B     blue paint, dark to light
 *   v P L     purple, dark to light
 *   g G       pink, dark and light
 *   K N       night (near black) and dark umber
 *   S         pale sand and skin
 *   O         lava red
 *   A C       glacier blue and ice white
 *   T M       teal and magenta
 */

export const PAL: Record<string, string> = {
  o: '#3a2832',
  '1': '#5b3a29',
  '2': '#8b5a35',
  '3': '#b9844c',
  '4': '#dcae70',
  '5': '#62606b',
  '6': '#908e98',
  '7': '#bdbbbd',
  '8': '#e4e2da',
  a: '#244e3a',
  b: '#36763f',
  c: '#55a046',
  d: '#86c955',
  e: '#bfe777',
  r: '#8c2a2c',
  R: '#cc4336',
  s: '#ee7a5b',
  w: '#fff9ec',
  W: '#ece2c9',
  x: '#c7b795',
  y: '#c2862a',
  Y: '#f2bd48',
  Z: '#ffe9a3',
  u: '#2f6c96',
  U: '#55b5c8',
  V: '#b9ecec',
  f: '#e8702a',
  F: '#ffbd3d',
  i: '#3d4450',
  I: '#66707d',
  J: '#9aa5b1',
  n: '#7d5236',
  m: '#a9744a',
  q: '#2a3f86',
  Q: '#4472d3',
  B: '#8ab4f4',
  v: '#4d3884',
  P: '#7c5cc4',
  L: '#b9a0f0',
  g: '#b5487a',
  G: '#f094b8',
  K: '#241c2c',
  N: '#3d2a1e',
  S: '#f4d3a6',
  O: '#ff5d2c',
  C: '#e4f6fb',
  T: '#2f9485',
  M: '#d84a94',
  A: '#74b9e0',
};

/**
 * Paint. A thing that comes in several colours is drawn once in red (r, R, s), and
 * the other colours are made by swapping those three letters.
 */
export const TINTS: Record<Tint, Record<string, string> | undefined> = {
  red: undefined,
  blue: { r: '#2a3f86', R: '#4472d3', s: '#8ab4f4' },
  yellow: { r: '#c2862a', R: '#f2bd48', s: '#ffe9a3' },
  green: { r: '#36763f', R: '#55a046', s: '#bfe777' },
  purple: { r: '#4d3884', R: '#7c5cc4', s: '#b9a0f0' },
};

export type Sprite = readonly string[];

/** Places small sprites on one sheet, later ones in front. */
const compose = (w: number, h: number, parts: readonly (readonly [Sprite, number, number])[]): Sprite => {
  const grid = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  for (const [sprite, x, y] of parts) {
    sprite.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const ch = row[c]!;
        if (ch !== '.' && grid[y + r]?.[x + c] !== undefined) grid[y + r]![x + c] = ch;
      }
    });
  }
  return grid.map((row) => row.join(''));
};

// ---- landmarks ----

const LIGHTHOUSE: Sprite = [
  '.......oo.......',
  '......oRRo......',
  '.....osRRro.....',
  '....oooooooo....',
  '....oZFFFYyo....',
  '....oZFwFYyo....',
  '....oZFFFYyo....',
  '...oooooooooo...',
  '...o87777766o...',
  '....oooooooo....',
  '....owwwwWxo....',
  '....osRRRRro....',
  '....osRRRRro....',
  '....owwwwWxo....',
  '...owwwuwWWxo...',
  '...owwwuwWWxo...',
  '...osRRRRRRro...',
  '...osRRRRRRro...',
  '..owwwwwwwWWxo..',
  '..owwww11wWWxo..',
  '..owwww11wWWxo..',
  '..oooooooooooo..',
];

const TOWER: Sprite = [
  '.........ooo....',
  '........o877o...',
  '....oo..o876o...',
  '...o87ooo776o...',
  '...o877788776o..',
  '...o877777766o..',
  '...o877677766o..',
  '...o87o777665o..',
  '...o87o777665o..',
  '...o877777665o..',
  '...o877767665o..',
  '...o876777665o..',
  '...o877777665o..',
  '...ocb7oooo65o..',
  '...obco1221o5o..',
  '...o87o1211o5o..',
  '..o67oo1211oo5o.',
  '..ooooooooooooo.',
];

const MILL_BODY: Sprite = [
  '....oooo....',
  '..oosRRRoo..',
  '.osRRRRRRro.',
  '.oRRRRRRrro.',
  '.oooooooooo.',
  '..owwwwWxo..',
  '..owwwwWxo..',
  '..owuuwWxo..',
  '..owuuwWxo..',
  '.owwwwwWWxo.',
  '.owwwwwWWxo.',
  '.owwwwwWWxo.',
  '.oww11wWWxo.',
  'owww11wWWWxo',
  'owww11wWWWxo',
  'oooooooooooo',
];

/** The sails turn: two hand-drawn positions, a plus and a cross. */
const MILL_SAILS_PLUS: Sprite = [
  '.......ooooo.......',
  '.......o444o.......',
  '.......o434o.......',
  '.......o444o.......',
  '.......o434o.......',
  '.......o444o.......',
  '.......o434o.......',
  'oooooooo333oooooooo',
  'o44344343Y34344344o',
  'o4434434YyY4344344o',
  'o44344343Y34344344o',
  'oooooooo333oooooooo',
  '.......o434o.......',
  '.......o444o.......',
  '.......o434o.......',
  '.......o444o.......',
  '.......o434o.......',
  '.......o444o.......',
  '.......ooooo.......',
];

const MILL_SAILS_CROSS: Sprite = [
  '.oo.........oo...',
  'o44o.......o44o..',
  'o444o.....o444o..',
  '.o444o...o444o...',
  '..o444o.o444o....',
  '...o443o344o.....',
  '....o43Y34o......',
  '.....oYyYo.......',
  '....o43Y34o......',
  '...o443o344o.....',
  '..o444o.o444o....',
  '.o444o...o444o...',
  'o444o.....o444o..',
  'o44o.......o44o..',
  '.oo.........oo...',
];

const WELL: Sprite = [
  '.....oooooo.....',
  '....osRRRRro....',
  '...osRRRRRRro...',
  '..osRRRRRRRRro..',
  '..oooooooooooo..',
  '...o3......3o...',
  '...o3..oo..3o...',
  '...o3.o32o.3o...',
  '...oooooooooo...',
  '..o87uuUuuu76o..',
  '..o8877777766o..',
  '..o7767767765o..',
  '..o6776776755o..',
  '...oooooooooo...',
];

/** The fire's stones and logs; the flame is drawn on top and flickers. */
const CAMP_BASE: Sprite = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....o2oo2o.....',
  '..oo.o3223o.oo..',
  '.o76oo2112oo67o.',
  '.o655o1111o556o.',
  '..oooooooooooo..',
];

export const FLAMES: readonly Sprite[] = [
  ['...o....', '..oFo...', '..oFFo..', '.oFZFo..', '.ofZZFo.', 'ofFZwFfo', 'offFZFfo', '.offFfo.'],
  ['....o...', '...oFo..', '..oFFo..', '..oFZFo.', '.oFZZfo.', 'ofFwZFfo', 'ofFZFffo', '.offFfo.'],
  ['...o....', '...oFo..', '..oFFFo.', '.oFZZFo.', '.ofZwFo.', 'ofFZZFfo', 'offFZffo', '.offFfo.'],
];

const STONES: Sprite = [
  '......oo........',
  '.....o87o.......',
  '.....o876o...oo.',
  '.oo..o876o..o87o',
  'o87o.o876o..o86o',
  'o876oo876o..o86o',
  'o876oo776o.o876o',
  'o876oo766o.o876o',
  'ob76oo766o.o866o',
  'obb6oc665o.ob65o',
  'oooooooooo.ooooo',
];

const WRECK: Sprite = [
  '...........o......',
  '..........o2o.....',
  '.........o2Wo.....',
  '........o2WWo.....',
  '.......o2oxo......',
  '......o2o.o.......',
  '..o..o2o...o..o...',
  '.o2oo2oo2oo2oo2o..',
  'o23333333333332o..',
  'o2211221122112231o',
  '.o22222222222221o.',
  '..oo1111111111oo..',
  '....oooooooooo....',
];

const SIGN: Sprite = [
  '......oo......',
  '..ooooooooo...',
  '.o433333332o..',
  'o4333333332o..',
  '.o222222222o..',
  '..oooo32ooo...',
  '.....o32o.....',
  '...ooooooooo..',
  '..o433333332o.',
  '..o4333333332o',
  '..o222222222o.',
  '...ooo32oooo..',
  '.....o32o.....',
  '.....o32o.....',
  '.....o32o.....',
  '.....oooo.....',
];

const HUT: Sprite = [
  '.......oo.......',
  '......o44o......',
  '.....o4443o.....',
  '....o444433o....',
  '...o444ZF333o...',
  '..o4444ZF3332o..',
  '.o444433333322o.',
  '.oooooooooooooo.',
  '..o3333333332o..',
  '..o333oooo332o..',
  '..o333o21o332o..',
  '..o223o2yo222o..',
  '..o222o11o222o..',
  '..oooooooooooo..',
];

const STATUE: Sprite = [
  '.....oooo.....',
  '....o8877o....',
  '...o887776o...',
  '...o87oo76o...',
  '...o87oo76o...',
  '...o877766o...',
  '..o88777666o..',
  '.o8877776665o.',
  '.o8777o76665o.',
  '.o877o7o6665o.',
  '..o87777665o..',
  '..o87777665o..',
  '..o87677665o..',
  '..o87777665o..',
  '.oooooooooooo.',
  '.o8877777665o.',
  '.o8777777665o.',
  '.ocb77777655o.',
  '.oooooooooooo.',
];

const MUSHROOM: Sprite = ['.ooo.', 'oswRo', 'oRRRo', 'ooWoo', '.oWo.', '.ooo.'];
const MUSHROOM_SMALL: Sprite = ['.oo.', 'osRo', 'ooWo', '.oo.'];

const RING: Sprite = compose(16, 13, [
  [MUSHROOM_SMALL, 3, 0],
  [MUSHROOM_SMALL, 9, 0],
  [MUSHROOM, 0, 3],
  [MUSHROOM, 11, 3],
  [MUSHROOM, 3, 7],
  [MUSHROOM, 8, 7],
]);

const ANCHOR: Sprite = [
  '.....oooo.....',
  '....oJooIo....',
  '....oJooIo....',
  '.....oJIo.....',
  '..ooooJIoooo..',
  '..oJJJJJIIIio.',
  '..ooooJIoooo..',
  '.....oJIo.....',
  '.....oJIo.....',
  'oo...oJIo...oo',
  'oJo..oJIo..oio',
  'oJIo.oJIo.oIio',
  '.oJIooJIooIio.',
  '..oJIIJIIIIo..',
  '...oooooooo...',
];

/** The first twelve things that stood on islands. The other sixty are in ./curios. */
export const LANDMARKS = {
  lighthouse: LIGHTHOUSE,
  tower: TOWER,
  windmill: MILL_BODY,
  well: WELL,
  camp: CAMP_BASE,
  stones: STONES,
  wreck: WRECK,
  sign: SIGN,
  hut: HUT,
  statue: STATUE,
  ring: RING,
  anchor: ANCHOR,
} satisfies Record<string, Sprite>;

export const MILL_SAILS: readonly Sprite[] = [MILL_SAILS_PLUS, MILL_SAILS_CROSS];

// ---- what grows and lies on the ground ----

export const TREES: readonly Sprite[] = [
  [
    '.....oooooo.....',
    '...oodddddcoo...',
    '..oddeedddccco..',
    '.oddeeeddddccbo.',
    '.odeeedddcccbbo.',
    'oddeedddccccbbbo',
    'oddddddccccbbbbo',
    'odddcdccccbcbbao',
    'occdccccbccbbbao',
    'occccbcccbbbbaao',
    '.occbccbbbbbaao.',
    '..obbbbbbbaaao..',
    '...ooobaaaooo...',
    '......o21o......',
    '......o21o......',
    '.....oo21oo.....',
    '.....oooooo.....',
  ],
  [
    '......oo......',
    '.....odco.....',
    '.....odco.....',
    '....oddcbo....',
    '...oddccbbo...',
    '..ooddccbboo..',
    '....odccbo....',
    '...oddccbbo...',
    '..oddcccbbbo..',
    '.ooddcccbbboo.',
    '...oddccbbo...',
    '..oddcccbbbo..',
    '.oddccccbbbao.',
    'oodddcccbbbaoo',
    '.ooooo21ooooo.',
    '.....o21o.....',
    '.....o21o.....',
    '.....oooo.....',
  ],
];

export const ROCKS: readonly Sprite[] = [
  [
    '......ooooo.....',
    '....oo88877oo...',
    '...o88877776oo..',
    '..o8887777766o..',
    '.o88777677666o..',
    '.o877776766665o.',
    '.o777767666655o.',
    '.o6c7666666555o.',
    '..obc66665555o..',
    '...oooooooooo...',
  ],
  [
    '......oo......',
    '.....o87o.....',
    '.....o876o....',
    '....o8876o....',
    '...o88776o.o..',
    '...o887766o7o.',
    '..o8877666o76o',
    '..o8777665o76o',
    '.o88776665o65o',
    '.o87766655o55o',
    '.ocb6665555o5o',
    '.oooooooooooo.',
  ],
];

/** What stands on high ground: a peak with snow on it. */
export const PEAKS: readonly Sprite[] = [
  [
    '......oo.......',
    '.....owwo......',
    '....owwwWo.....',
    '....o7wwW6o....',
    '...o777wW66o...',
    '..o77776666o...',
    '..o777766666o..',
    '.o7777666665o..',
    '.o77776666655o.',
    'o777766666555o.',
    'o7777666665555o',
    'ooooooooooooooo',
  ],
  [
    '.........oo...',
    '........owWo..',
    '...oo..owwW6o.',
    '..owWo.o7wW6o.',
    '.owwW6o7776665',
    '.o7wW66o776665',
    'o777666o766655',
    'o7776665o66555',
    'oooooooooooooo',
  ],
];

/** What grows in a marsh: reeds, with their brown heads. */
export const REEDS: Sprite = ['.n...n.', '.n.n.n.', '.b.n.b.', '.b.b.b.', 'cb.b.bc', '.b.b.b.'];

export const BUSH: Sprite = ['..oooooo..', '.oddedRco.', 'oddedccbbo', 'odRdccbRbo', 'occccbbbao', '.obbbbaao.', '..oooooo..'];

/** Small things scattered on grass. h and l are set to tones of the ground they sit on. */
export const GRASS_BITS: readonly Sprite[] = [
  ['..h..', 'h.h.h', '.hlh.', '.lll.'],
  ['h.h', '.h.', 'lll'],
  ['.h..h', 'h.hh.', '.ll..'],
  ['.w.', 'wYw', '.w.', '.l.'],
  ['Y.Y', '.Y.', '.l.'],
  ['.R.', 'RoR', '.R.', '.l.'],
  ['.l.', 'lll', '.l.'],
  ['.77.', '7666', '.55.'],
];

/** Small things scattered on sand. l is the sand's shade; p is shell pink. */
export const SAND_BITS: readonly Sprite[] = [
  ['l...', '.ll.', '...l'],
  ['..ll', 'll..'],
  ['.p.', 'pwp', 'ppp'],
  ['..f..', 'ffFff', '.fFf.', 'f...f'],
  ['.77.', '7666', '.55.'],
  ['2....', '.32..', '..332'],
];

// ---- what the player leaves behind ----

/** The earth thrown up by a dig. The numbered marker stands in it. */
export const MOUND: Sprite = ['...ooooo...', '.oommmmmoo.', 'ommnmmmnmmo', '.ooooooooo.'];

/** A cache you have found: the chest, opened. */
export const CHEST_OPEN: Sprite = [
  '..oooooooooo..',
  '.o3333333332o.',
  '.o3222222221o.',
  '.oy22222222yo.',
  '.ooZYZYYZYZoo.',
  'ooYZYYZYZYYZoo',
  'o3oooooooooo2o',
  'o3y333oYo33y2o',
  'o3y333oyo22y2o',
  'o2y22222222y1o',
  'oooooooooooooo',
];

/** A cache you hid: shut, with your pennant flying over it. */
export const CHEST_MINE: Sprite = [
  '.....oo.......',
  '.....o1ooo....',
  '.....o1RRsoo..',
  '.....o1RRRRso.',
  '.....o1RRroo..',
  '.....o1ooo....',
  '.....o1o......',
  '.oooooooooooo.',
  'o433y3333y332o',
  'o333y3333y322o',
  'ooooooYYoooooo',
  'o333yoYyoy322o',
  'o222y2222y211o',
  'oooooooooooooo',
];

/** A glint, for the open chest. */
export const SPARKLE: Sprite = ['..w..', '..w..', 'wwZww', '..w..', '..w..'];

/** The shovel, for the digs-left row. */
export const SHOVEL: Sprite = [
  '.........oo.',
  '........o43o',
  '.......o43o.',
  '......o32o..',
  '.....o32o...',
  '....o32o....',
  '..ooo2o.....',
  '.o87oo......',
  'o8776o......',
  'o7766o......',
  '.o66o.......',
  '..oo........',
];

// ---- titles: one small thing for each ladder, and one for feats ----

/** First to find: the pennant planted by whoever got there first. */
export const FLAG: Sprite = [
  '.oo.........',
  '.o4oooo.....',
  '.o4ZZYYooo..',
  '.o4ZYYYYYYoo',
  '.o4YYYYyyoo.',
  '.o4Yyyooo...',
  '.o4ooo......',
  '.o3o........',
  '.o3o........',
  '.o2o........',
  'oo2oo.......',
  'ommmmo......',
  '.oooo.......',
];

/** Hiding: a riddle, written out and rolled at both ends. */
export const SCROLL: Sprite = [
  '.ooooooooooo.',
  'oWWwwwwwwwWxo',
  'oxxxxxxxxxxxo',
  '.oWwwwwwwwxo.',
  '.oW2222wwwxo.',
  '.oWwwwwwwwxo.',
  '.oW22222wwxo.',
  '.oWwwwwwwwxo.',
  '.oW222wwwwxo.',
  'oWWwwwwwwwWxo',
  'oxxxxxxxxxxxo',
  '.ooooooooooo.',
];

/** An island cleared: a wax seal, pressed with the X that marks the spot. Also stamped on the world map. */
export const SEAL: Sprite = [
  '...ooooo...',
  '..osssRRo..',
  '.osRRRRRRo.',
  'osRrRRRrRRo',
  'oRRRrRrRRRo',
  'oRRRRrRRRro',
  'oRRRrRrRRro',
  'oRRrRRRrRro',
  '.oRRRRRRro.',
  '..oRRrrro..',
  '...ooooo...',
];

/** A feat. */
export const STAR: Sprite = [
  '.....o.....',
  '....oZo....',
  '....oZo....',
  'oooooYooooo',
  'oZZYYYYYYyo',
  '.oYYYYYYyo.',
  '..oYYYYyo..',
  '..oYYyYYo..',
  '.oYYoooYyo.',
  '.oYoo.ooyo.',
  '.ooo...ooo.',
];

/**
 * The same seven, tiny, for the tag a title is worn as: one for each kind of title. The
 * crown is added to a title of the top tier.
 */
export const EMBLEMS = {
  firsts: ['.oo.....', '.o4ooo..', '.o4ZZYoo', '.o4ZYYYo', '.o4YYooo', '.o4oo...', '.o4o....', '.ooo....'],
  hides: ['.oooooo.', 'oWwwwwxo', '.owwwwo.', '.ow22wo.', '.owwwwo.', 'oWwwwwxo', '.oooooo.'],
  finds: ['.oooooo.', 'o433332o', 'o322221o', 'oyYYYYyo', 'o32oo21o', 'o322221o', 'oooooooo'],
  sweeps: ['..ooo..', '.osRRo.', 'osrRrRo', 'oRRrRRo', 'oRrRrRo', '.oRRro.', '..ooo..'],
  keeps: ['..ooo..', '.oWwWo.', 'oWwWwxo', 'oWwWwxo', '.owWxo.', '..oso..', '..ooo..'],
  streak: ['...o...', '..oFo..', '..oFFo.', '.oFZFo.', 'oFZwFfo', 'ofFZFfo', '.offfo.', '..ooo..'],
  guide: ['ooo.ooo', 'owwowwo', 'oxwowxo', 'owwowwo', 'oxwowxo', 'ooooooo'],
  charts: ['..ooo..', '.osRRo.', 'osRwRRo', 'oRRRRro', '.oRRro.', '..oro..', '...o...'],
  feat: ['...o...', '..oZo..', 'oooZooo', 'oZYYYYo', '.oYYYo.', '.oYoYo.', '.oo.oo.'],
  crown: ['o..o..o', 'oZoZoZo', 'oZYZYYo', 'oYYYYyo', 'oyRyUyo', 'ooooooo'],
} satisfies Record<string, Sprite>;

/** An open book, for the field guide, and a map pin, for squares charted first: the drawings beside those two ladders. */
export const BOOK: Sprite = [
  '.oooooo.oooooo.',
  'owwwwwwowwwwwwo',
  'owxxxxwowxxxxwo',
  'owwwwwwowwwwwwo',
  'owxxxwwowxxxwwo',
  'owwwwwwowwwwwwo',
  'owxxxxwowxxxxwo',
  'owwwwwwowwwwwwo',
  'o222222o222222o',
  '.oooooo.oooooo.',
];
export const PIN: Sprite = [
  '..ooooo..',
  '.osRRRRo.',
  'osRRRRRRo',
  'oRRwwwRRo',
  'oRRwwwRro',
  'oRRwwwrro',
  'oRRRRRrro',
  '.oRRRrro.',
  '..oRrro..',
  '...oro...',
  '...oro...',
  '....o....',
];

// ---- keepsakes: what the Keeper's caches hold (src/shared/keepsakes.ts), common first ----

export const KEEPSAKE_SPRITES: Record<KeepsakeId, Sprite> = {
  shell: [
    '...oooooo...',
    '..oWwWwWwo..',
    '.owWwWwWwxo.',
    'oWwWwWwWwxxo',
    'oWwWwWwWwxxo',
    'oWwWwWwWxxxo',
    '.owWwWwWxxo.',
    '..oWwWwxxo..',
    '...owWxxo...',
    '...osssso...',
    '....oooo....',
  ],
  feather: [
    '........ooo.',
    '.......oWwwo',
    '......oWwwxo',
    '.....oWwwxo.',
    '....oWwwxo..',
    '...oWwwxo...',
    '..oWwxxo....',
    '..owxxo.....',
    '.oxoo.......',
    '.o4o........',
    'o4o.........',
    'oo..........',
  ],
  coin: ['...oooo...', '..oZZYYo..', '.oZYYYYYo.', 'oZYYyyYYyo', 'oYYyYYyYyo', 'oYYyYYyYyo', 'oYYYyyYYyo', '.oYYYYYyo.', '..oYyyyo..', '...oooo...'],
  hook: [
    '.....ooo..',
    '.....oJo..',
    '.....oIo..',
    '.....oIo..',
    '.....oIo..',
    '.oo..oIo..',
    'oJoo.oIo..',
    'oIo..oIo..',
    'oIIooIIo..',
    '.oIIIIo...',
    '..oooo....',
  ],
  candle: [
    '...oo...',
    '..oFFo..',
    '..oZFo..',
    '..oFfo..',
    '...oo...',
    '.oooooo.',
    '.oWwwxo.',
    '.oWwwxo.',
    '.oWWwxo.',
    '.oWwwxo.',
    'oooooooo',
    'oYYYYyyo',
    '.oooooo.',
  ],
  key: [
    '..oooo..',
    '.oJJI2o.',
    'oJIooIIo',
    'oJo..o2o',
    'oIIooIio',
    '.o2IIio.',
    '..oIio..',
    '..o2io..',
    '..oIiooo',
    '..oIi2Io',
    '..oIiooo',
    '..o2iIo.',
    '..ooooo.',
  ],
  acorn: ['....oo...', '...o1o...', '..ooooo..', '.o21212o.', 'o2121212o', 'ooooooooo', 'o4433332o', 'o4333322o', '.o33322o.', '..o322o..', '...ooo...'],
  tooth: ['.ooooooo.', 'o5665665o', 'o6566556o', '.owwwwxo.', '.owwwwxo.', '..owwxo..', '..owwxo..', '...owo...', '....o....'],
  starfish: [
    '....ooo....',
    '....oso....',
    '...osRso...',
    '.ooosRsooo.',
    'osssRsRssso',
    '.oRsRRRsRo.',
    '..oRRsRRo..',
    '..osRRRso..',
    '.osRoooRso.',
    '.oRo...oRo.',
    '.oo.....oo.',
  ],
  horseshoe: ['oooo..oooo', 'oJIo..oIio', 'oJoo..ooio', 'oJo....oio', 'oIo....oio', 'oIo....oio', 'oIo....oio', 'oIIooooIio', '.oIIIIiio.', '..oooooo..'],
  pipe: ['o11o........', 'oWwxo.......', 'oWwxo.......', 'oWwxo.......', 'oWwwxooooooo', '.oWwwwwwwwxo', '..oooooooooo'],
  bell: ['...oo...', '..oYYo..', '.oZYYYo.', '.oZYYyo.', 'oZYYYYyo', 'oYYYYYyo', 'oooooooo', '...oyo..', '...ooo..'],
  bottle: [
    '...oo...',
    '..o22o..',
    '..oooo..',
    '..oVUo..',
    '..oVUo..',
    '.oVUUUo.',
    'oVUWWUuo',
    'oVUWwUuo',
    'oVUWWUuo',
    'oVUUUUuo',
    'oUUUUuuo',
    '.oooooo.',
  ],
  compass: [
    '....oo....',
    '...oYYo...',
    '..oooooo..',
    '.oZYYYYyo.',
    'oZYwwwwYyo',
    'oYwwRwwwyo',
    'oYwwRIwwyo',
    'oYwwwIwwyo',
    'oYYwwwwyyo',
    '.oYYyyyyo.',
    '..oooooo..',
  ],
  spyglass: ['oooo........', 'o433oooo....', 'o433oZYyoooo', 'o332oYYyoZyo', 'o332oYYyoYyo', 'o332oYyyoyyo', 'o322oyyyoooo', 'o221oooo....', 'oooo........'],
  lantern: [
    '...oooo...',
    '..oI..Io..',
    '..oooooo..',
    '.oIIIIIio.',
    '.oooooooo.',
    '.oVFFFUio.',
    '.oVFZFUio.',
    '.oVfFfUio.',
    '.oooooooo.',
    '.oIIIIiio.',
    '..oooooo..',
  ],
  hourglass: ['oooooooo', 'o433332o', 'oooooooo', '.oV44Uo.', '..o4Uo..', '...oo...', '..oVUo..', '.oV44Uo.', 'oooooooo', 'o433332o', 'oooooooo'],
  die: ['..ooooooo', '.oWWoWWoo', 'oooooooxo', 'owwwwwoxo', 'owowowoxo', 'owwwwwoxo', 'owowowoxo', 'owwwwwoo.', 'ooooooo..'],
  ring: ['...oooo...', '..oRssRo..', '..orRRro..', '.oooooooo.', 'oZYooooYyo', 'oYo....oyo', 'oYo....oyo', 'oYYooooyyo', '.oYYYyyyo.', '..oooooo..'],
  map: ['.ooooooooo.', 'oWWWWWWWWxo', 'oWWWWWRWRxo', 'oW2WWWWRWxo', 'oWW2WWRWRxo', 'oWWW2WWWWxo', 'oWWWW22WWxo', 'oxWWWWWWxxo', '.oxoxxoxxo.', '..o.oo.oo..'],
  pearl: ['...oooo...', '..oIVJio..', '..oiIiio..', 'oo.oiio.oo', 'oWoooooowo', 'oWwwwwwwxo', '.oWwwwwxo.', '..oxxxxo..', '...oooo...'],
  crown: ['.....o.....', '.o..oZo..o.', 'oZo.oYo.oYo', 'oZYoZYYoYyo', 'oZYYYYYYYyo', 'oYRYYUYYRyo', 'oYYYYYYYYyo', 'oyyyyyyyyyo', 'ooooooooooo'],
  ruby: ['..oooooo..', '.oswsRRRo.', 'osssRRRRro', 'osRRRRRrro', '.oRRRRrro.', '..oRRrro..', '...oRro...', '....oo....'],
  shipbottle: [
    '..oooooooo....',
    '.oVVUUUUUUo...',
    'oVUUUwUUUUUooo',
    'oVUUwwRUUUUo2o',
    'oVU3333UUUUo2o',
    'oUUU33UUUUuooo',
    '.oUUUUUUuuo...',
    '..oooooooo....',
  ],
};

// ---- drawn on the chart in ink ----

/** The compass rose in the corner of the sheet. k is ink. */
export const ROSE: Sprite = [
  '.......k.......',
  '.......k.......',
  '.....kkkkk.....',
  '...kk..k..kk...',
  '..k.k..k..k.k..',
  '..k..k.k.k..k..',
  '.k....kkk....k.',
  'kkkkkkkkkkkkkkk',
  '.k....kkk....k.',
  '..k..k.k.k..k..',
  '..k.k..k..k.k..',
  '...kk..k..kk...',
  '.....kkkkk.....',
  '.......k.......',
  '.......k.......',
];

/** A ship out at sea. */
export const SHIP: Sprite = [
  '.......o........',
  '.......oRRo.....',
  '.......ooo......',
  '...ooooooooo....',
  '...owwwwwWxo....',
  '...owwwwwWxo....',
  '...owwwwWWxo....',
  '...ooooooooo....',
  '.......o........',
  '.ooooooooooooo..',
  '.o33333333332o..',
  '..o222222221o...',
  '...ooooooooo....',
];

/** Something the old charts warned about. */
export const SERPENT: Sprite = [
  '.................oooo.',
  '................occdco',
  '................occcoo',
  '................occo..',
  '....ooo...ooo...occo..',
  '.o.occco.occco..occo..',
  'ocooc.ccooc.cco.occo..',
];

/**
 * What the old chart draws on land nobody has charted: hills, tufts and a line of
 * stones, in two soft inks (k and j, given where they are drawn).
 */
export const FOG_BITS: Sprite[] = [
  ['...kk....', '..k..k...', '.k....kk.', 'k.......k'],
  ['..kk.....kk..', '.k..k...k..k.', 'k....kkk....k'],
  ['.k...k.', '..k.k..', 'j.kkk.j'],
  ['k.k', '.k.', '...', 'j.j'],
  ['.kk..', 'k..k.', '.....', '..jj.', '.j..j'],
  ['k..k..k', '.......', '.j..j..'],
];

// ---- letters and digits ----

/** 3 x 5 digits, for the numbers on markers and the grid. */
export const DIGITS: Record<string, readonly string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '-': ['...', '...', '###', '...', '...'],
};

/** 5 x 7 digits, for the single number on a marker: big enough to read at a glance. */
export const BIG_DIGITS: Record<string, readonly string[]> = {
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
};

/** Letters five pixels tall, for the grid's columns and for north. Most are 3 wide; M, N and W need more. */
export const LETTERS: Record<string, readonly string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '.##', '..#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
};

// ---- drawing ----

type Ctx = CanvasRenderingContext2D;

export const drawSprite = (ctx: Ctx, sprite: Sprite, x: number, y: number, swap?: Record<string, string>): void => {
  for (let r = 0; r < sprite.length; r++) {
    const row = sprite[r]!;
    let c = 0;
    while (c < row.length) {
      const ch = row[c]!;
      let end = c + 1;
      while (end < row.length && row[end] === ch) end++;
      const colour = ch === '.' ? undefined : (swap?.[ch] ?? PAL[ch]);
      if (colour) {
        ctx.fillStyle = colour;
        ctx.fillRect(x + c, y + r, end - c, 1);
      }
      c = end;
    }
  }
};

export const widthOf = (sprite: Sprite): number => Math.max(...sprite.map((r) => r.length));

/** A sprite at half size: every other pixel of every other row, counted from its base. */
export const halved = (sprite: Sprite): Sprite => sprite.filter((_, y) => (sprite.length - 1 - y) % 2 === 0).map((row) => [...row].filter((_, x) => x % 2 === 0).join(''));

/** The same sprite facing the other way. Things that point are drawn pointing east. */
export const flipped = (sprite: Sprite): Sprite => {
  const w = widthOf(sprite);
  return sprite.map((row) => [...row.padEnd(w, '.')].reverse().join(''));
};

/** Four inks, darkest first, and the paper left bare for highlights. */
const INKS = ['#4a3323', '#7a5a3c', '#a88a5a', '#cdb480'] as const;

const brightness = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255;
};

/**
 * The same sprite as a pen drawing: every colour is replaced by one of four inks,
 * chosen by how bright it was. Used for things seen through the fog and for the
 * doodles on the chart.
 */
export const INKED: Record<string, string> = Object.fromEntries(
  Object.entries(PAL).map(([key, colour]) => {
    const b = brightness(colour);
    return [key, key === 'o' ? INKS[0] : b < 0.38 ? INKS[1] : b < 0.62 ? INKS[2] : b < 0.86 ? INKS[3] : '#f6e9c4'];
  })
);
INKED.k = INKS[0];

const channels = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** A colour part of the way from one to another. */
const mix = (from: string, to: string, part: number): string =>
  `#${channels(from)
    .map((c, i) => Math.round(c + (channels(to)[i]! - c) * part))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`;

/** How much of a thing's own colour is left on the chart, and how far the wash has faded into the paper. */
const WASH = 0.5;
const FADE = 0.16;
const CHART_PAPER = '#ecd9aa';

/**
 * A sprite as the old chart draws it: an ink outline filled with a wash of faded colour,
 * the way charts were tinted by hand. Used for whatever stands under the fog. (The pen
 * drawings out at sea, the rose and the ships, stay in plain ink.)
 */
export const CHARTED: Record<string, string> = Object.fromEntries(
  Object.entries(PAL).map(([key, colour]) => [key, key === 'o' ? INKS[0] : mix(mix(INKED[key] ?? colour, colour, WASH), CHART_PAPER, FADE)])
);

/**
 * The same with the paint left in ink. A thing that comes in several colours is drawn
 * this way under the fog, so the chart never says which colour it is.
 */
export const CHARTED_UNPAINTED: Record<string, string> = { ...CHARTED, r: INKED.r ?? INKS[1], R: INKED.R ?? INKS[2], s: INKED.s ?? INKS[3] };

/** A sprite as a data URL, for use in the HTML UI (scaled up with crisp pixels). */
export const spriteUrl = (sprite: Sprite, swap?: Record<string, string>): string => {
  const canvas = document.createElement('canvas');
  canvas.width = widthOf(sprite);
  canvas.height = sprite.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawSprite(ctx, sprite, 0, 0, swap);
  return canvas.toDataURL();
};

/** Every sprite by name, for the sprite sheet and the tests. */
export const ALL_SPRITES: Record<string, Sprite> = {
  ...LANDMARKS,
  sailsPlus: MILL_SAILS_PLUS,
  sailsCross: MILL_SAILS_CROSS,
  flame1: FLAMES[0]!,
  flame2: FLAMES[1]!,
  flame3: FLAMES[2]!,
  tree: TREES[0]!,
  pine: TREES[1]!,
  boulder: ROCKS[0]!,
  crag: ROCKS[1]!,
  bush: BUSH,
  mound: MOUND,
  chestOpen: CHEST_OPEN,
  chestMine: CHEST_MINE,
  sparkle: SPARKLE,
  shovel: SHOVEL,
  flag: FLAG,
  scroll: SCROLL,
  seal: SEAL,
  star: STAR,
  ...Object.fromEntries(Object.entries(EMBLEMS).map(([kind, sprite]) => [`emblem-${kind}`, sprite])),
  ...KEEPSAKE_SPRITES,
  rose: ROSE,
  ship: SHIP,
  serpent: SERPENT,
};
