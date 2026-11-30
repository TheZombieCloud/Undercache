// The haunted world: an island under a spell. Dark teal grass, grey sand, dead trees, black still water.
// Sixteen pixels to a square. draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs haunted
import { canvas, frames } from './draw.mjs';

/** The two ground colours of this world, for the preview sheet. */
export const GROUND = ['#5d7a72', '#b9b3a8'];

/**
 * Every thing of this world: its plain name, the ground it likes ('.' shore, 'g' open ground,
 * 't' woods, 'r' rock), its shape if it stands on more than one square (rows from the north,
 * '#' a square it stands on), whether it moves (two frames), and what the drawing shows.
 */
export const HAUNTED_INFO = {
  ghost: { name: "Ghost", home: ['g', 't'], moves: true, draw: "a classic white sheet ghost floating just off the ground, round eyes and mouth, a wavy hem" },
  gargoyle: { name: "Gargoyle", home: ['g', 'r'], draw: "a stone gargoyle crouched on a plinth, wings folded, horns, facing west" },
  bat: { name: "Bat", home: ['t', 'r'], moves: true, draw: "a bat hanging upside down from a bare branch on a post, wings wrapped, ears and eyes showing" },
  crypt: { name: "Crypt", home: ['g', 'r'], draw: "a small stone crypt with a peaked roof, an iron door ajar and a green glow inside" },
  witchhat: { name: "Witch’s hat", home: ['g'], draw: "a tall crooked black pointed hat with a purple band and a gold buckle, sitting on the ground" },
  broom: { name: "Broomstick", home: ['g'], draw: "a witch’s broom standing upright on its bristles, leaning a little" },
  spider: { name: "Giant spider", home: ['t', 'g'], draw: "a big black spider standing on eight bent legs, red mark on its back, many small eyes" },
  crow: { name: "Crow", home: ['g', 't'], draw: "a black crow perched on a crooked fence post" },
  candles: { name: "Candles", home: ['g', 'r'], moves: true, draw: "three melted candles of different heights on a stone, flames lit, wax running down" },
  potions: { name: "Potions", home: ['g'], draw: "a small wooden shelf or table of potion bottles: green, purple and red, one bubbling" },
  skeleton: { name: "Skeleton", home: ['g', 'r'], draw: "a skeleton sitting against a gravestone, one arm raised as if waving" },
  wolf: { name: "Wolf", home: ['r', 't'], draw: "a grey wolf sitting and howling with its head thrown back, facing west" },
  organ: { name: "Pipe organ", home: ['g'], draw: "a small pipe organ: a keyboard under a rank of tall metal pipes of stepped heights" },
  greenflame: { name: "Green flame", home: ['t', 'g'], moves: true, draw: "a cold green flame hovering over a small mound of earth, brighter in the middle" },
  zombiehand: { name: "Zombie hand", home: ['g'], draw: "a green hand and forearm reaching up out of a mound of earth, fingers spread" },
  hauntedhouse: { name: "Haunted house", home: ['g', 't'], shape: ['###', '###'], moves: true, draw: "a crooked old house three squares wide and two deep: steep roofs, a leaning tower, lit yellow windows, boarded door, a bare tree beside it" },
  web: { name: "Giant web", home: ['t', 'g'], shape: ['###'], draw: "a great spider web strung between two dead trees three squares apart, a spider sitting in its middle" },
};

/**
 * A canvas `w` by `h` with rows of letters placed by hand on it, their corner at x, y. The rows
 * are the fills and the dark lines inside a drawing: the outline round it is still added by rows().
 */
const art = (w, h, rows, x = 1, y = 1) => {
  for (const row of rows) if (row.length !== rows[0].length) throw new Error(`a row is ${row.length} wide, not ${rows[0].length}: ${row}`);
  return canvas(w, h).paste(rows, x, y);
};

/** The drawings, by kind: () => rows. A thing that moves returns two frames of the same size: frames(c1, c2). */
export const HAUNTED = {
  ghost: () => {
    // a sheet over a round head: two stubby arms held out, three points to its hem
    const sheet = [
      '......wwwww......',
      '....wwwwwwwwW....',
      '...wwwwwwwwwwW...',
      '..wwwKKwwwKKwWW..',
      '..wwwKKwwwKKwWx..',
      '..wwwKKwwwKKwWx..',
      'w.wwwwwwwwwwwWx.W',
      'wwwwwwwKKKwwwWxWx',
      '.wwwwwwKKKwwwWxx.',
      '..wwwwwwKwwwwWx..',
      '..wwwwwwwwwwWWx..',
      '..wwwwWwwwwWWxx..',
      '..www..www..Wxx..',
      '..wwW..wwW..Wxx..',
      '...W....W....x...',
    ];
    // it bobs: low over a wide shadow, then high over a narrow one
    const low = art(19, 22, sheet, 1, 2).R(6, 20, 12, 20, 'o');
    const high = art(19, 22, sheet, 1, 1).R(7, 20, 11, 20, 'o');
    return frames(low, high);
  },

  gargoyle: () => {
    const c = art(19, 22, [
      '....8..7.....8...',
      '...8..7.....876..',
      '..88877....8766..',
      '.8887776...87665.',
      '887F77766.876665.',
      '877777766.876655.',
      '.ooo77666o876655.',
      '.87767766o866555.',
      '....877666o65o55.',
      '....8776666ooooo.',
      '...887o67776665..',
      '...87o.87776655..',
      '...87o.87766655..',
      '...87o887766555..',
      '..8877o877665555.',
      '.888777777776665.',
      '..7777777766655..',
      '..7767777666555..',
      '..6666666655555..',
      '.c8777776666555 .'.replace(' ', '5'),
    ]);
    return c.rows();
  },

  bat: () => {
    const draw = (twitch) => {
      const c = art(19, 22, [
        '..2..........32..',
        '.32222222222232..',
        '..111111111113211',
        '.....K.K.....321.',
        '.....vvv.....321.',
        '....PvvvK....321.',
        '...PPvvvvK...321.',
        '..PPvvKvvvK..321.',
        '..PvvvKvvvK..321.',
        '..PvvvKvvvK..321.',
        '..PPvvKvvKK..321.',
        '...PvvKvvK...321.',
        '....LPPPv....321.',
        '....LYPYv....321.',
        '....PPPPv....321.',
        '....PP.vv....321.',
        '....P...v....321.',
        '.............321.',
        '.............321.',
        '............33211',
      ]);
      // one wing shifts in its sleep
      if (twitch) c.S('P', 2, 9, 2, 10).S('v', 2, 11);
      return c;
    };
    return frames(draw(false), draw(true));
  },

  crypt: () => {
    const c = art(18, 22, [
      '.......88.......',
      '......8877......',
      '.....887766.....',
      '....88oo7666....',
      '...887oo76666...',
      '..887777766666..',
      '.88777777666666.',
      '8888777777666665',
      '.55555555555555.',
      '.877oooooooo665.',
      '.877oJIibcbo665.',
      '.877oJIicdco665.',
      '.876oJiicdco665.',
      '.877oJIidedo655.',
      '.877oJIidedo665.',
      '.877oJiideeo665.',
      '.877oJIideeo665.',
      '.877oJIideeo655.',
      '887777Iiedc66655',
      'bc77777776666655',
    ]);
    return c.rows();
  },

  witchhat: () => {
    const c = art(19, 20, [
      '..........ii.....',
      '........IiiiiK...',
      '.......IiiiKKKKK.',
      '......IiiiK...KK.',
      '......IiiiK....K.',
      '.....IiiiiK......',
      '.....IiiiiKK.....',
      '....IiiiiiKK.....',
      '....IiiiKiKK.....',
      '...IiiiiiiKKK....',
      '...IiiiiiiiKK....',
      '...LPPPPPPPvv....',
      '...PPPZYYPPvv....',
      '...PPPYKyPvvv....',
      '.IiPPPYyyPvvvKK..',
      'IIiiiiiiiiiiiiKKK',
      'iiiiiiiiiiiiKKKKK',
      '..KKKKKKKKKKKKK..',
    ]);
    return c.rows();
  },

  broom: () => {
    const c = art(15, 22, [
      '........43...',
      '........32...',
      '.......43....',
      '.......32....',
      '.......32....',
      '......43.....',
      '......32.....',
      '......32.....',
      '.....43......',
      '.....32......',
      '....sRRr.....',
      '....RRrr.....',
      '...Z443322...',
      '..Z44343322..',
      '..Z44343322..',
      '.Z4434433222.',
      '.Z4434433222.',
      '.Z4434433222.',
      'Z443443432322',
      '44.34.43.32.2',
    ]);
    return c.rows();
  },

  spider: () => {
    const c = canvas(19, 18);
    // eight legs, each bent at a knee: hip, knee, foot
    const legs = [
      [[6, 7], [4, 2], [1, 4]],
      [[6, 9], [2, 7], [1, 10]],
      [[6, 11], [3, 12], [1, 15]],
      [[7, 13], [5, 15], [4, 16]],
    ];
    for (const [[ax, ay], [bx, by], [cx, cy]] of legs) {
      c.L(ax, ay, bx, by, 'K').L(bx, by, cx, cy, 'K').S('I', bx, by);
      c.L(18 - ax, ay, 18 - bx, by, 'K').L(18 - bx, by, 18 - cx, cy, 'K').S('i', 18 - bx, by);
    }
    // the round back, with its red mark
    c.ball(9, 6, 4.2, 4.2, 'KKiI');
    c.S('R', 8, 4, 9, 4, 10, 4, 9, 5, 8, 6, 9, 6, 10, 6).S('s', 8, 4);
    // the head, and a row of eyes
    c.E(9, 12, 3, 2.6, 'K').S('i', 7, 10, 8, 10, 6, 11);
    c.S('w', 7, 12, 9, 12, 11, 12, 8, 13, 10, 13);
    return c.rows();
  },

  crow: () => {
    const c = art(17, 22, [
      '....iIi........',
      '...iwIii.......',
      'FFFiIIiii......',
      '.ffKiIIiii.....',
      '...KiIIIiiiK...',
      '...KiiIIIiiK...',
      '....KiiiIIiKK..',
      '....KKiiiiiKKK.',
      '.....KKKiiKKKKK',
      '......KKK..KKKK',
      '.......y.y...KK',
      '......4444.....',
      '......3221.....',
      '......3221.....',
      '.....3221322...',
      '.....3221.11...',
      '.....32N1......',
      '.....3221......',
      '....3221.......',
      '....32211......',
    ]);
    return c.rows();
  },

  candles: () => {
    const draw = (flick) => {
      const c = art(17, 21, [
        '...............',
        '...............',
        '...............',
        '...............',
        '......wWx......',
        '......wWx......',
        '.....wwWx......',
        '.....wwWx......',
        '..wWx.wWx......',
        '..wWx.wWx......',
        '..wWxwwWx......',
        '.wwWx.wWx.wWx..',
        '.wwWx.wWxwwWx..',
        '..wWx.wWx.wWx..',
        '.wwWxwwWxwwWxx.',
        '..887wW777x66..',
        '.8777777766665.',
        '877677777666555',
        '.6666666555555.',
      ]);
      // three flames, each leaning its own way, and the other way on the next beat
      const flame = (x, y, lean) => (lean ? c.S('F', x + 1, y, x + 1, y + 1, x - 1, y + 2).S('Z', x, y + 1, x, y + 2).S('f', x + 1, y + 2) : c.S('F', x, y, x - 1, y + 1, x + 1, y + 1, x + 1, y + 2).S('Z', x, y + 1, x, y + 2).S('f', x - 1, y + 2));
      flame(4, 5, flick);
      flame(8, 1, !flick);
      flame(12, 8, flick);
      c.S('o', 4, 8, 8, 4, 12, 11);
      return c;
    };
    return frames(draw(false), draw(true));
  },

  potions: () => {
    const c = art(19, 22, [
      '....e............',
      '.................',
      '..e.....3........',
      '...e....P....3...',
      '..VVV..LPv...R...',
      '..VeV..wPv...R...',
      '..dcc..LPv..sRr..',
      '.edccb.LPv..sRr..',
      '.dwccb.LPv.sRRRr.',
      '.dcccb.LPv.sRRrr.',
      '.cccbb.PPv.RRrrr.',
      '44444444443333332',
      '32222222222221111',
      '.32...........21.',
      '.32...........21.',
      '.32...........21.',
      '.32222222222221..'.replace('1..', '21.'),
      '.32...........21.',
      '.32...........21.',
      '.32...........21.',
    ]);
    return c.rows();
  },

  skeleton: () => {
    const c = art(19, 22, [
      '...8777766.......',
      '.87777766665...ww',
      '87777wwwww665.www',
      '8777wwwwwwW65..w.',
      '8777wKKwKKW65..w.',
      '8777wKKwKKx65..w.',
      '87777wwKwW665..w.',
      '87777wowox665.w..',
      '877666oWo6665.w..',
      '876wwwwWwwwxww...',
      '87w6oooWooo65....',
      '87w6wwwWwwx65....',
      '87w6oooWooo65....',
      '87w66wwWwx665....',
      '8ww666oWo6665....',
      '87666wwWwx665....',
      '8766w66666x65....',
      '766w6666666x5....',
      '..w.........x....',
      '.ww.........xx...',
    ]);
    return c.rows();
  },

  wolf: () => {
    const c = art(17, 22, [
      '..K7...........',
      '..877..........',
      '8..776.........',
      '887.7o66.......',
      '.8877666.5.....',
      '..887766655....',
      '..88776665.....',
      '...8877666.....',
      '...88776665....',
      '..8887766655...',
      '..88877666555..',
      '..88777666555..',
      '..887776666555.',
      '..876o77666655.',
      '..876o77766655.',
      '..876o776665555',
      '..876o766665556',
      '..876.666655565',
      '.8876.877655565',
      '.8876.876655.55',
    ]);
    return c.rows();
  },

  organ: () => {
    const c = canvas(19, 22);
    // five pipes, the tallest in the middle, each a shaded tube with a dark mouth
    [7, 4, 1, 4, 7].forEach((top, k) => {
      const x = 2 + k * 3;
      c.R(x, top, x, 11, 'Z').R(x + 1, top, x + 1, 11, 'Y').R(x + 2, top, x + 2, 11, 'y').S('w', x, top).S('o', x, 9, x + 1, 9);
    });
    // the case: a rail, the keys, panels below
    c.paste([
      '43333333333333322',
      '32wKwKwwKwKwKww21',
      '32wwwwwwwwwwWWx21',
      '32222222222222211',
      '3211111221111121.'.replace('.', '1'),
      '32111112211111211',
      '32111112211111211',
      '32222222222222211',
      '22222222211111111',
    ], 1, 12);
    return c.rows();
  },

  greenflame: () => {
    const mound = ['...mdmnn...', '..mmnnnnN..', '.mmnnnnnNN.', 'mnnnnnnNNNN'];
    const one = art(13, 22, [
      '.....T.....',
      '....TT.....',
      '....TdT....',
      '...TddT....',
      '...TdedT...',
      '..TdeedT...',
      '..TdeeedT..',
      '.TddewedT..',
      '.TdeewwedT.',
      '.TdeewwedT.',
      '.TddewwedT.',
      '..TddeedT..',
      '...TTTTT...',
    ]).paste(mound, 1, 17);
    const two = art(13, 22, [
      '......T....',
      '.....TT....',
      '....TdT....',
      '....TddT...',
      '...TdedT...',
      '...TdeedT..',
      '..TdeeedT..',
      '..TdewedT..',
      '.TdewweedT.',
      '.TdewweedT.',
      '.TdewweddT.',
      '..TdeeddT..',
      '...TTTTT...',
    ]).paste(mound, 1, 17);
    return frames(one, two);
  },

  zombiehand: () => {
    const c = art(15, 22, [
      '....d...d....',
      '....dc.dc....',
      'd...dc.dc...c',
      'dc..dc.dc..cb',
      '.dc.dc.dc.cb.',
      '..d.dc.dc.b..',
      '..ddcccccbb..',
      '...dccaccb...',
      '.d.dcccccb...',
      '.dcdccccbb...',
      '..ddccccbb...',
      '....dcccb....',
      '....dcccb....',
      '....dccbb....',
      '....dcccb....',
      '...mdccbbn...',
      '..mmmnnnnnN..',
      '.mmnnnnnnnNN.',
      'mmnnnnnnnnnNN',
      'mnnnnnnnnNNNN',
    ]);
    return c.rows();
  },

  hauntedhouse: () => {
    const draw = (dim) => {
      const c = canvas(48, 46);
      // the bare tree beside it
      c.L(42, 44, 42, 24, '1', 3).L(41, 44, 41, 26, '2').L(42, 26, 38, 15, '1', 2).L(43, 25, 46, 13, '1', 2).L(39, 19, 36, 16, '1').L(45, 17, 47, 15, '1').L(40, 21, 43, 17, '1').R(40, 43, 45, 44, '1');
      // the main house: boarded walls under a steep roof
      c.R(13, 28, 34, 44, 'P').R(13, 28, 34, 29, 'v').R(30, 28, 34, 44, 'v').R(13, 30, 13, 44, 'L');
      for (let y = 32; y <= 44; y += 3) c.R(14, y, 34, y, 'v', ['P']);
      c.P([[10, 28], [15, 13], [33, 13], [38, 28]], 'i').R(15, 13, 32, 13, 'I').L(10, 27, 15, 13, 'I');
      for (let y = 16; y <= 26; y += 3) for (let x = 12 + (y % 2) * 2; x <= 36; x += 4) c.R(x, y, x + 1, y, 'K', ['i']);
      c.R(9, 27, 38, 27, 'K');
      // a crooked chimney
      c.P([[30, 13], [31, 6], [35, 6], [34, 13]], '5').R(30, 5, 36, 6, '6').R(34, 7, 35, 12, 'i', ['5']);
      // the front gable over the door, with a round window
      c.P([[17, 28], [24, 8], [31, 28]], 'P').L(16, 28, 23, 7, 'i', 2).L(24, 7, 31, 28, 'K', 2).L(15, 28, 22, 8, 'I');
      c.E(23.5, 19, 2.5, 2.5, 'o').E(23.5, 19, 1.5, 1.5, dim ? 'y' : 'Y');
      // the door, boarded up, on its step
      c.R(20, 33, 27, 44, 'o').R(21, 34, 26, 44, '1').R(21, 34, 22, 44, '2').L(19, 38, 28, 36, 'x', 2).L(19, 41, 28, 42, 'W', 2).R(19, 44, 28, 44, '6');
      // windows either side
      const pane = (x, y, w, h, lit) => c.R(x - 1, y - 1, x + w, y + h, 'o').R(x, y, x + w - 1, y + h - 1, lit ? 'Y' : 'y').R(x, y, x + w - 1, y + 1, lit ? 'Z' : 'Y').R(x, y + Math.floor(h / 2), x + w - 1, y + Math.floor(h / 2), 'o');
      pane(15, 33, 3, 6, true);
      pane(30, 33, 3, 6, !dim);
      // the tower, leaning away from the house
      const t = canvas(16, 46);
      t.R(4, 16, 11, 44, 'P').R(4, 16, 5, 44, 'L').R(9, 16, 11, 44, 'v').R(4, 16, 11, 17, 'v');
      for (let y = 21; y <= 44; y += 3) t.R(6, y, 8, y, 'v');
      t.P([[1, 17], [7.5, 1], [14, 17]], 'i').L(2, 16, 7, 2, 'I').P([[8, 3], [14, 17], [10, 17]], 'K', ['i']).R(1, 16, 14, 16, 'K');
      t.R(5, 20, 9, 26, 'o').R(6, 21, 8, 26, dim ? 'y' : 'Y').R(6, 21, 8, 22, dim ? 'Y' : 'Z').R(5, 33, 9, 39, 'o').R(6, 34, 8, 38, 'Y').R(6, 34, 8, 35, 'Z');
      const tower = t.grid();
      tower.forEach((row, y) => c.paste([row], 1 - Math.round(((44 - y) / 44) * 3) + 2, y));
      return c;
    };
    return frames(draw(false), draw(true));
  },

  web: () => {
    const c = canvas(48, 32);
    // a dead tree at each end
    c.L(4, 30, 5, 8, '1', 3).L(3, 30, 4, 10, '2').L(5, 9, 10, 3, '1', 2).L(4, 12, 1, 7, '1').L(5, 8, 4, 2, '1').R(2, 29, 8, 30, '1');
    c.L(43, 30, 42, 8, '1', 3).L(42, 30, 41, 10, '2').L(42, 9, 37, 3, '1', 2).L(43, 13, 46, 8, '1').L(42, 8, 44, 2, '1').R(39, 29, 45, 30, '1');
    // the web: eight threads from the middle, a ring, and a frame from tree to tree
    const mid = [24, 15];
    const ends = [[24, 3], [37, 4], [40, 15], [40, 25], [24, 27], [7, 25], [7, 15], [10, 4]];
    for (const [x, y] of ends) c.L(mid[0], mid[1], x, y, 'w');
    ends.forEach(([x, y], k) => {
      const [nx, ny] = ends[(k + 1) % ends.length];
      c.L(x, y, nx, ny, 'w');
      c.L(mid[0] + (x - mid[0]) * 0.5, mid[1] + (y - mid[1]) * 0.5, mid[0] + (nx - mid[0]) * 0.5, mid[1] + (ny - mid[1]) * 0.5, 'w');
    });
    // the spider in the middle
    c.E(24, 15, 2.5, 2.5, 'K').S('R', 24, 14).S('w', 23, 17, 25, 17);
    return c.rows();
  },
};

/**
 * What the ground of this world is dressed with, each () => rows.
 * trees: three dead trees (gnarled and leafless, one with a crow nest, one with a few purple leaves). rocks: two grey tomb like stones with moss. peaks: two jagged dark crags. reeds: black bulrushes. bush: two thorn bushes (one with purple berries). bits: four tiny things for the ground (a bone, a toadstool, a tuft of dark grass, a small skull).
 */
export const HAUNTED_DECOR = {
  trees: [
    () => art(16, 18, [
      '..2......1....',
      '..2..2...1..1.',
      '...2.2..1..1..',
      '2..21..21.1...',
      '.2.21..211....',
      '..221..21.....',
      '...221.21..1..',
      '....22121.1...',
      '.....2211.....',
      '.....2211.....',
      '.....2211.....',
      '.....2211.....',
      '.....2N11.....',
      '.....2211.....',
      '....222111....',
      '...22211111...',
    ]).rows(),
    () => art(16, 18, [
      '.2..........1.',
      '.2...yy3y...1.',
      '..2.y3y32y.1..',
      '..2..3232..1..',
      '...2..21..1...',
      '...22.21.11...',
      '....2221111...',
      '.....22111....',
      '.....2211.....',
      '.....2211.....',
      '.....2211.....',
      '.....221N.....',
      '.....2211.....',
      '.....2211.....',
      '....222111....',
      '...22211111...',
    ]).rows(),
    () => art(16, 18, [
      '.....PL.......',
      '....vP2..PL...',
      '......2.vP1...',
      '.PL...21..1...',
      'vP2...21.1....',
      '...2..2111..PL',
      '....2.211..vP.',
      '....2221..1...',
      '.....221.1....',
      '.....22111....',
      '.....2211.....',
      '.....2211.....',
      '.....2N11.....',
      '.....2211.....',
      '....222111....',
      '...22211111...',
    ]).rows(),
  ],
  rocks: [
    () => art(16, 12, [
      '....88777.....',
      '...8877776....',
      '..887777766...',
      '..887767766...',
      '..877767665...',
      '..8777o7665...',
      '.88777o76655..',
      '.87777766655..',
      'cb777776665556',
      'bcb77666655555',
    ]).rows(),
    () => art(16, 12, [
      '..............',
      '..............',
      '..............',
      '.cbc8877777...',
      '8bc88777776665',
      '88777777766655',
      '.877776766655.',
      '.87777o766655.',
      '.87677o666555.',
      'c877776666555b',
    ]).rows(),
  ],
  peaks: [
    () => art(15, 12, [
      '......6......',
      '.....665.....',
      '.....665i....',
      '....6665i....',
      '.6..66o5ii...',
      '.65.6655ii.5.',
      '6655665iii.5i',
      '665i6655iii5i',
      '6655i655iiiii',
      '6665566555iii',
    ]).rows(),
    () => art(15, 12, [
      '.............',
      '...6.........',
      '...65....6...',
      '..665...665..',
      '..665i..65i..',
      '.6665i.665i..',
      '.66o5ii665ii.',
      '6665iii65iii.',
      '6655iii655iii',
      '66555ii6555ii',
    ]).rows(),
  ],
  reeds: [
    () => art(9, 8, ['.K...K..', '.K.K.K..', '.K.K.K.K', '.3.K.3.K', '.3.3.3.3', 'a3.3.3a3', '.3.3.3.3'], 0, 0).rows({ outline: false }),
  ],
  bush: [
    () => art(10, 8, ['.a...a..', '.ab.ba.a', 'aabbbaab', 'abbcbbba', 'aabbbbaa', '.aaaaaa.']).rows(),
    () => art(10, 8, ['.a...a..', '.ab.Pa.a', 'aPbbbaab', 'abbcbLba', 'aabPbbaa', '.aaaaaa.']).rows(),
  ],
  bits: [
    () => art(5, 4, ['w...w', 'wWWWw', 'w...w'], 0, 0).rows({ outline: false }),
    () => art(5, 4, ['.PPP.', 'PLPvv', '..W..', '..x..'], 0, 0).rows({ outline: false }),
    () => art(5, 4, ['..a..', 'a.a.a', '.aba.'], 0, 0).rows({ outline: false }),
    () => art(5, 4, ['.wwW.', 'wKwKW', 'wwwWx', '.w.W.'], 0, 0).rows({ outline: false }),
  ],
};
