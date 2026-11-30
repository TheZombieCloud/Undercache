// The jungle world: a hot green island. Deep green ground, broad trees, muddy green water.
// Sixteen pixels to a square. draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs jungle
import { canvas, frames } from './draw.mjs';

/** The two ground colours of this world, for the preview sheet. */
export const GROUND = ['#4fae5a', '#f0d890'];

/**
 * Every thing of this world: its plain name, the ground it likes ('.' shore, 'g' open ground,
 * 't' woods, 'r' rock), its shape if it stands on more than one square (rows from the north,
 * '#' a square it stands on), whether it moves (two frames), and what the drawing shows.
 */
export const JUNGLE_INFO = {
  toucan: { name: "Toucan", home: ['t', 'g'], draw: "a toucan on a branch stub: black body, white bib, a huge orange and yellow beak" },
  monkey: { name: "Monkey", home: ['t', 'g'], draw: "a brown monkey sitting, long curled tail, holding a banana" },
  tiger: { name: "Tiger", home: ['g', 't'], draw: "a tiger facing west, orange with black stripes, white muzzle" },
  banana: { name: "Banana tree", home: ['g', 't'], draw: "a banana tree: broad drooping leaves and a hanging bunch of yellow bananas" },
  bamboo: { name: "Bamboo", home: ['g', 't'], draw: "a clump of tall bamboo canes with rings and a few leaves" },
  mask: { name: "Wooden mask", home: ['g', 't'], draw: "a tall carved wooden mask on a post, painted in red and white, big eyes and teeth" },
  canoe: { name: "Canoe", home: ['.'], draw: "a dugout canoe pulled up on land with a paddle laid across it" },
  rafflesia: { name: "Giant flower", home: ['t', 'g'], draw: "one enormous red flower lying open on the ground, five spotted petals round a dark middle" },
  frog: { name: "Frog", home: ['g', '.'], moves: true, draw: "a bright green tree frog with red eyes and orange toes, sitting" },
  butterfly: { name: "Giant butterfly", home: ['g'], moves: true, draw: "a butterfly as big as a square, blue wings edged in black, resting with wings open" },
  chameleon: { name: "Chameleon", home: ['t', 'g'], draw: "a chameleon on a twig, facing west, curled tail, green shading to yellow, a turret eye" },
  pineapple: { name: "Pineapple", home: ['g', '.'], draw: "a giant pineapple standing upright, criss cross gold skin and a spiky green crown" },
  sloth: { name: "Sloth", home: ['t', 'g'], draw: "a sloth hanging under a branch held up by two short posts, long arms, a smiling pale face" },
  treehouse: { name: "Tree house", home: ['t', 'g'], shape: ['#', '#'], draw: "a little hut high in a tree with a rope ladder down to the ground: one square wide, two tall" },
  waterfall: { name: "Waterfall", home: ['r', 'g'], shape: ['##', '##', '##'], moves: true, draw: "a rock cliff two squares wide and three tall, water falling down its middle into a pool of foam at the bottom, ferns on the rock" },
};

/*
 * The ground here is a deep green, close to leaf 'c'. So nothing green is drawn in 'c' alone:
 * plants and green animals are built from the light leaves (d, e) against the dark ones (a, b),
 * and each has one bright thing on it that is not green at all.
 */

/**
 * A drawing made by hand, as rows of letters, on a canvas with room for its outline. The rows
 * are the fills, and an 'o' in them is a dark line drawn inside the thing: rows() still adds
 * the outline round it.
 */
const hand = (lines) => {
  for (const l of lines) if (l.length !== lines[0].length) throw new Error(`a row is ${l.length} wide, not ${lines[0].length}: ${l}`);
  return canvas(lines[0].length + 2, lines.length + 2).paste(lines, 1, 1);
};

/** The left half of a thing that is the same on both sides: each row is given up to its middle, and is finished in a mirror. */
const both = (lines) => lines.map((l) => l + [...l].reverse().join(''));

/** The frog. Its throat is the part that moves: `full` is the pouch blown out. */
const frog = (full) => hand([
  // the two red eyes stand up above the head
  '..sRR......sRR..',
  '.sRKRdeeeedsRKR.',
  '.RRKRddddddRRKr.',
  'edRRrddddddRRrdb',
  // the broad head, and the line of the mouth from corner to corner
  'eddddddddddddddb',
  'ddoddddddddddodb',
  'dddooooooooooddb',
  // the pale throat between the arms, the thighs folded at either side
  ...(full
    ? ['.dWWWWWWWWWWWWb.', 'ed.WwwWWWWWWx.db', 'edb.WwWWWWWx.ddb', 'ddb.dWWWWWxd.dbb']
    : ['.ddWWWWWWWWWWdb.', 'edd.dWWWWWWd.ddb', 'edb.ddWWWWdb.ddb', 'ddb.dd.xx.db.dbb']),
  // orange toes
  'fff.fff..fff.fff',
]);

/** The butterfly, from above. `open` is the wings laid flat; shut, they are half lifted and look narrower. */
const butterfly = (open) => hand(both(open
  ? [
    // feelers
    '.....K...',
    '......K..',
    // the fore wings: black round the edge, the blue paler toward the body
    '.KKKK..K.',
    '.KBBBKK.N',
    '.KBBBBQKN',
    '.KwBBBQQN',
    '.KQBBBQQN',
    '..KQBBQQN',
    // the hind wings
    '..KKKQQQN',
    '.KQQBBQQN',
    '.KwBBQQQN',
    '.KQQBQQKN',
    '..KQQQQK.',
    '...KKKK..',
  ]
  : [
    '.....K...',
    '......K..',
    '...KK..K.',
    '...KBKK.N',
    '...KBBQKN',
    '...KwBQQN',
    '...KQBQQN',
    '....KBQQN',
    '....KKQQN',
    '...KQBQQN',
    '...KwBQQN',
    '...KQQQKN',
    '....KQQK.',
    '.....KK..',
  ]));

/** The waterfall. `t` (0 or 1) moves the streaks down the fall and shifts the foam. */
const waterfall = (t) => {
  const c = canvas(32, 56);
  // the cliff: two shoulders of rock with a notch between them where the river comes over
  c.P([[2, 55], [1, 43], [2, 30], [3, 19], [5, 11], [8, 7], [12, 6], [13, 9], [19, 9], [20, 5], [23, 3], [27, 5], [29, 13], [30, 27], [31, 40], [31, 55]], '7');
  // ledges and joints cut it into blocks, so each block takes its own light
  c.R(4, 16, 11, 16, '5').R(2, 28, 11, 28, '5').R(1, 40, 11, 40, '5').R(2, 34, 6, 34, '5');
  c.R(8, 8, 8, 15, '5').R(6, 17, 6, 27, '5').R(9, 29, 9, 39, '5').R(5, 41, 5, 47, '5').L(3, 21, 5, 24, '5');
  c.R(21, 12, 28, 12, '5').R(20, 22, 29, 22, '5').R(20, 33, 30, 33, '5').R(25, 27, 30, 27, '5');
  c.R(24, 4, 24, 11, '5').R(26, 13, 26, 21, '5').R(23, 23, 23, 32, '5').R(27, 34, 27, 46, '5').L(22, 15, 23, 19, '5');
  c.bevel('7', '8', '6');
  // the west face catches the light, the east side turns away from it
  c.swap('7', '8', 0, 0, 3, 55).swap('7', '6', 26, 0, 31, 55).swap('8', '7', 26, 0, 31, 55);
  // the falling water: streaks of white that slide down
  const lanes = [0, 4, 7, 2, 6, 1, 5, 3];
  for (let y = 7; y <= 46; y++) for (let x = 12; x <= 19; x++) {
    const k = (((y - t * 3 + lanes[x - 12]) % 9) + 9) % 9;
    c.S(k < 3 ? 'w' : k < 5 ? 'V' : 'U', x, y);
  }
  c.R(12, 7, 19, 7, 'V').R(19, 9, 19, 46, 'u').R(11, 9, 11, 46, '5').R(20, 9, 20, 46, '5');
  // the pool, and the foam where the water lands
  c.E(15.5, 49, 14.4, 5.5, 'u').E(15.5, 48.3, 13, 4.3, 'U');
  c.E(15.5, 46.3, 8 + t, 2.8, 'V').E(15.5, 45.5, 6 - t, 2.2, 'w');
  c.S('V', 5 + t, 49, 6 + t, 49, 24 - t, 50, 25 - t, 50, 10, 52 - t, 11, 52 - t, 19 + t, 52, 20 + t, 52);
  // boulders at the pool's edge
  c.ball(4, 51, 3.4, 3.4, 'stone').ball(27.5, 51.5, 3.4, 3, 'stone');
  // moss along the top, dripping a little way down the face
  for (let x = 1; x <= 30; x++) {
    if (x >= 12 && x <= 19) continue;
    let y = 0;
    while (y < 20 && c.get(x, y) === '.') y++;
    c.S(x % 3 === 0 ? 'e' : 'd', x, y).S('d', x, y + 1);
    if (x % 2) c.S('b', x, y + 2);
    if (x % 5 === 1) c.S('b', x, y + 3);
  }
  // ferns on the ledges: a frond up, and one arching to each side
  const fern = (x, y) => {
    c.S('d', x, y - 1, x, y - 2, x, y - 3).S('e', x, y - 4);
    c.S('d', x - 1, y - 2, x - 2, y - 3, x - 3, y - 3, x - 4, y - 2, x - 5, y - 1).S('e', x - 2, y - 4, x - 3, y - 4);
    c.S('b', x + 1, y - 2, x + 2, y - 3, x + 3, y - 3, x + 4, y - 2, x + 5, y - 1).S('d', x + 2, y - 4, x + 3, y - 4);
  };
  fern(7, 17); fern(25, 23); fern(6, 41);
  return c;
};

/** The drawings, by kind: () => rows. A thing that moves returns two frames of the same size: frames(c1, c2). */
export const JUNGLE = {
  // Facing west. Everything about it is the beak: as long as the bird is tall.
  toucan: () => hand([
    // the black cap, a glint on it
    '.........KKKK....',
    '........KiiKKK...',
    // the beak, yellow along the top and orange under, black at the tip; the white face and the eye in its blue ring
    '...FFFFFwBwKKKK..',
    '.FFFFFFFwKBKKKK..',
    'FFFFFFfffwwwKKKK.',
    'KFFffffffwwwKKKK.',
    'KKfffffff.wwWKKKK',
    '.KKffff...wWWKKKK',
    // the white bib, the wing folded on the back
    '..........WWxKiKK',
    '..........WxKKiiK',
    '..........KKKKKiK',
    '..........KKKKKKK',
    '...........KKKKKK',
    // red under the tail, grey feet, the tail hanging behind the perch
    '...........KRRKKK',
    '..........JJ.RKKK',
    // the stub of a branch it sits on
    '.......4333332.KK',
    '.......3222221.KK',
    '........32221...K',
    '........32221....',
    '.......1322211...',
  ]).rows(),

  // Sitting, face on: a banana held out on the west side, the tail curled up into a ring on the east.
  monkey: () => hand([
    // the head: brown fur round a pale face, an ear at each side
    '.....33322.......',
    '....3333222......',
    '...333332221.....',
    '.3333SS3SS2221...',
    '.3S3SoSSSoS2S1...',
    '..33SSSSSSS21....',
    '....3SSNSS22.....',
    '....3SoooS21.....',
    // the banana, the arm that holds it, the pale belly, and the tail curling into a ring
    '..2..3SSS2...222.',
    '.ZY..33222..2...2',
    'ZYYS3334422.2.2.2',
    'ZYyS22.4422..22.2',
    'ZYy..3344422....2',
    '.Yy.33344442....2',
    '...3333444422...2',
    // knees and feet
    '...333.44.222..2.',
    '..S333....22S22..',
  ]).rows(),

  // Facing west: the body side on, the big head turned to look out.
  tiger: () => hand([
    // two round ears, and the tip of the tail curled over the back
    '.ff...ff.......KK.',
    'fSf...fSf........f',
    'FFFFFffff........K',
    // the face: stripes on the brow, white over the eyes, the white muzzle and its pink nose; the back, striped
    'FFwKFKwffFKFFKFFKf',
    'FfKfffKfffKffKffKf',
    'KfwwGwwfKfKffKffK.',
    'fKwwowwKfffffffff.',
    '.wwWwwWwfffKffKff.',
    // the white chest and belly
    '......wwfwwKwwKff.',
    // four legs, the far pair in shade, white paws
    '......ff.mm.mm.ff.',
    '......fK.mK.mK.Kf.',
    '......ff.mm.mm.ff.',
    '.....www.xx.xx.www',
  ]).rows(),

  banana: () => hand([
    // two broad leaves standing up, each with its pale rib
    '.....e............',
    '....ded.....d.....',
    '...ddedb...ded....',
    '...ddedb..ddedb...',
    '....ddedb.ddedb...',
    '....ddedbddedb....',
    '.....dedbdedb.....',
    // two more arch right over and hang, the west one lowest
    '.dddd.debdeb.dddb.',
    'ddeeeeddebddeeeddb',
    'deddddb432bbddddeb',
    'dedbbb.432b.bbbdeb',
    // the trunk, ringed, and the bunch of bananas hanging on its stalk
    'dedb...432..b...eb',
    'dedb...322..ZYY...',
    '.eb....432.ZYYYy..',
    '.b.....432.ZYYYy..',
    '.......322.YYyYy..',
    '.......432.Y.Y.y..',
    // the purple bud at the end of the stalk
    '.......432...b....',
    '.......322..Mg....',
    '.......432...g....',
    '....ed.432........',
    '...edd43322db.....',
  ]).rows(),

  bamboo: () => {
    const c = canvas(20, 24);
    // five canes of different heights: pale on the lit side, a dark ring at every joint
    const cane = (x, w, top, first) => {
      c.R(x, top, x, 22, 'e').R(x + 1, top, x + 1, 22, 'd');
      if (w === 3) c.R(x + 2, top, x + 2, 22, 'b');
      for (let y = top + first; y < 22; y += 5) c.R(x, y, x + w - 1, y, 'a');
    };
    cane(2, 2, 11, 4); cane(5, 3, 3, 3); cane(9, 3, 6, 5); cane(13, 2, 4, 2); cane(16, 2, 12, 4);
    // long leaves: two arching out from the tall canes over the short ones, one standing up
    c.S('e', 4, 2, 3, 2, 2, 3, 1, 4).S('d', 4, 3, 3, 3, 2, 4, 1, 5).S('b', 1, 6);
    c.S('e', 15, 3, 16, 3, 17, 4).S('d', 15, 4, 16, 4, 17, 5, 18, 5, 18, 6).S('b', 18, 7);
    c.S('e', 8, 2, 9, 1).S('d', 8, 3, 9, 2, 10, 1).S('d', 12, 8, 12, 7).S('b', 18, 14, 18, 15, 1, 16, 1, 15);
    return c.rows();
  },

  mask: () => hand([
    // the painted crown: red and white stripes
    '...4443332...',
    '..RRwwRwwRR..',
    '.sRRwwRwwRRr.',
    // the brow, heavy over the eyes
    '4333333333322',
    '4111134311112',
    // two great white eyes, and the ridge of the nose between them
    '4wwww343wwww2',
    '4wKKw343wKKw2',
    '4wKKw343wKKw2',
    '4wwww343wwww2',
    // red paint on the cheeks, the nostrils
    '4RRR34443RRR2',
    '43RR3o4o3RR32',
    // the mouth, full of teeth
    '43wwowwwoww32',
    '43ooooooooo32',
    '43wwowwwoww22',
    '.43333333322.',
    '..333333222..',
    // the post it stands on
    '.....432.....',
    '.....432.....',
    '.....432.....',
    '....43322....',
  ]).rows(),

  canoe: () => hand([
    // the blade of the paddle, painted red
    '.............WW...',
    '............WRRx..',
    '............WRRx..',
    '............WWx...',
    // the two ends of the hull turn up; the paddle's shaft comes down across it
    '43..........W...32',
    '3433.......W..3322',
    // the hollow inside
    '.343NNNNNNWNNN322.',
    '.3333NNNNWNNN3221.',
    // the near side, lit along its top edge, a band of red paint at each end
    '.4333333W33333221.',
    '..2RR22W2222RR21..',
    '..2222W222222211..',
    '...22222222221....',
    '.....11111111.....',
  ]).rows(),

  rafflesia: () => {
    const c = canvas(21, 18);
    const [mx, my] = [10, 9];
    // five fat petals round the middle, the far ones first
    const petals = [0, 1, 4, 2, 3].map((k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; return [mx + Math.cos(a) * 5, my + Math.sin(a) * 3.9]; });
    for (const [x, y] of petals) c.ball(x, y, 3.9, 3.2, 'rRRs');
    // pale warts on every petal
    petals.forEach(([x, y], n) => { for (const [dx, dy] of n % 2 ? [[-2, 0], [1, -1], [0, 1], [2, 1]] : [[-1, -1], [2, -1], [-2, 1], [1, 1]]) c.R(Math.round(x + dx), Math.round(y + dy), Math.round(x + dx), Math.round(y + dy), 'S', ['R', 's', 'r']); });
    // the dark middle: a raised rim round a hole
    c.E(mx, my, 3.3, 2.6, 'r').E(mx, my + 0.2, 2.2, 1.6, 'N').S('f', mx - 1, my, mx + 1, my + 1);
    return c.rows();
  },

  frog: () => frames(frog(false), frog(true)),

  butterfly: () => frames(butterfly(true), butterfly(false)),

  // Facing west.
  chameleon: () => hand([
    // the helmet of the head, and the hump of the back
    '.....ZZ...........',
    '....ZZZe..ddd.....',
    '...ZZZeeeddddd....',
    // the turret eye, orange round its black pupil; yellow at the head, green along the body with darker bars
    '..ZfffZeeddbdd....',
    '.ZZfKfYeeddbddb...',
    'ZZZfffYeeddbddddd.',
    // the mouth; the tail rolled up like a watch spring behind
    'ZoooZYYeeddbdddodd',
    '.ZZZZYYYeedddoddob',
    '..ZZYYYYYeeddodbob',
    '....YYYYYed.ddoobb',
    // two legs, gripping
    '.....Ye..db..bbbb.',
    'ed..eYe.ddb.......',
    // the twig, a leaf at its end
    '433333333333333332',
    '.22222222222222211',
  ]).rows(),

  pineapple: () => {
    const c = canvas(17, 24);
    // the fruit: a fat egg, lit from the top left
    c.ball(8, 16, 5.6, 6.6, 'yYYZ');
    // criss cross: every fourth diagonal, both ways, a tone darker than the skin it crosses
    const darker = { Z: 'Y', Y: 'y', y: '2' };
    for (let y = 9; y <= 22; y++) for (let x = 2; x <= 14; x++) if (darker[c.get(x, y)] && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)) c.S(darker[c.get(x, y)], x, y);
    // the crown: stiff leaves fanning up and out, pale on the lit side
    c.paste([
      '......e......',
      '..e...ed..d..',
      '..ed..ed.db..',
      'e..ed.eddb..b',
      'ed.eddedbd.db',
      '.edeedddbddb.',
      '..eeddddbbb..',
      '...edddbbb...',
      '....eddbb....',
    ], 2, 1);
    return c.rows();
  },

  // Slung under the branch by an arm and a leg, back to the ground, its head hanging at the west end and looking out.
  sloth: () => hand([
    // claws hooked over the branch
    '.....WW.....WW....',
    // the branch, and the two posts that hold it up
    '433333333333333332',
    '322222222222222221',
    // a long arm and a long leg
    '3....Wx.....xm...2',
    '3....Wx.....xm...2',
    '3....Wx.....xm...2',
    '3....Wx.....xm...2',
    // shoulder and hip, the body sagging between them: pale along the belly, darker under
    '3...WWxx...xxxm..2',
    '3..xxxxxx..Wxxxm.2',
    // the face: white, dark stripes down through the eyes, a wide smile
    '3..wwwwwWWWWxxxm.2',
    '3.w2owo2wxxxxxxm.2',
    '3.2wwNww2xxxxxmm.2',
    '3.wowwwowmmmmm...2',
    '3..wooow.........2',
    '3...www..........2',
    '3................2',
    '32..............21',
  ]).rows(),

  treehouse: () => {
    const c = canvas(18, 48);
    // the trunk, lit down its left, roots spreading at the ground
    c.cyl(8, 14, 11, 46, 'wood').S('2', 7, 45).S('3', 7, 46).S('1', 12, 45, 12, 46, 13, 46).S('1', 9, 33, 10, 39);
    // the crown of the tree in clumps: dark at the back, lit to the front and left
    c.ball(8.5, 7.5, 7.6, 6.6, 'abc').ball(5, 6.5, 4.2, 4.2, 'bcde').ball(9.5, 4, 4.5, 3, 'bcde').ball(12.8, 7.5, 3.6, 4, 'abcd');
    // the hut: plank walls, in shadow under the eaves
    c.R(4, 16, 13, 24, '3').R(4, 16, 4, 24, '4').R(13, 16, 13, 24, '2').R(8, 17, 8, 24, '2').R(4, 16, 13, 16, '1');
    // a door, and a lamp lit in the window
    c.R(5, 19, 7, 24, 'N').R(10, 18, 12, 20, 'Y').S('Z', 10, 18, 11, 18, 10, 19).R(9, 21, 13, 21, '2');
    // its thatched roof: gold on the lit slope
    for (let y = 9; y <= 15; y++) c.R(8 - (y - 9), y, 8, y, 'Y').R(9, y, 9 + (y - 9), y, 'y').S('Z', 8 - (y - 9), y);
    c.S('y', 6, 13, 5, 15, 7, 15, 7, 11).S('2', 11, 13, 12, 15, 10, 15);
    // the floor it stands on, a strut under it
    c.R(1, 25, 16, 25, '4').R(1, 26, 16, 26, '2').L(12, 30, 15, 27, '2');
    // leaves hanging over the eaves
    c.ball(2.5, 13, 2, 2.4, 'bcd').ball(15, 12.5, 2, 2.6, 'abc');
    // the rope ladder
    c.R(1, 27, 1, 46, '4').R(4, 27, 4, 46, '4');
    for (let y = 28; y <= 46; y += 3) c.R(2, y, 3, y, '3');
    return c.rows();
  },

  waterfall: () => frames(waterfall(0), waterfall(1)),
};

/**
 * What the ground of this world is dressed with, each () => rows.
 * trees: three jungle trees (a broad leafed giant, a palm, a tree hung with vines). rocks: two mossy boulders. peaks: two steep green hills with mist or bare rock at the top. reeds: broad leafed water plants. bush: two ferns or flowering shrubs (orchid pink). bits: four tiny things for the jungle floor (a fern tip, a fallen fruit, a mushroom, a bright flower).
 */
export const JUNGLE_DECOR = {
  trees: [
    // a broad leafed giant on a buttressed trunk
    () => hand([
      '.....dddd.....',
      '...ddeeddcc...',
      '..deeeddccccb.',
      '.ddeedddccccbb',
      'ddedddddcccbbb',
      'dddddcdccbcbba',
      'cddcccbcccbbba',
      'ccdcbbcbbcbbaa',
      'cbbcbbbbbbbaaa',
      '.bbbabbbaabaa.',
      '..ba..21..aa..',
      '......21......',
      '......21......',
      '......21......',
      '.....3221.....',
      '....332211....',
      '...33.21.11...',
    ]).rows(),
    // a palm
    () => hand([
      '..eed....ddc..',
      '.eeddd..ddccc.',
      'edd.ddeddc.ccb',
      'ed.edd22dcc.cb',
      'd.ed.2322.cc.b',
      '.edd..32..dcb.',
      '.ed...32...cb.',
      '.d....31....b.',
      '......32......',
      '......31......',
      '......32......',
      '......31......',
      '......32......',
      '......32......',
      '.....3321.....',
    ]).rows(),
    // a dark tree hung with vines, a flower or two on them
    () => hand([
      '....cccc......',
      '..ccddccbbb...',
      '.cddddccbbbbb.',
      'cddedccbbbbbba',
      'cdddccbbcbbbaa',
      'cccccbbbbbbaaa',
      'bcbbbbbbabaaaa',
      '.d.bbbbaaaa.b.',
      '.d..d.21.b..b.',
      '.c..d.21.b..c.',
      '.G..c.21.c..b.',
      '....c.21.M....',
      '....G.21......',
      '.....3221.....',
      '....332211....',
    ]).rows(),
  ],
  rocks: [
    // a round boulder under a cap of moss
    () => hand([
      '.....dddcc....',
      '...ddeddccb7..',
      '..dedddcb7776.',
      '.dddcbb8777766',
      'dcb88877776665',
      'cb887777766655',
      'b8877776666555',
      '.877766665555.',
      '..7666655555..',
    ]).rows(),
    // a tall stone and a small one, moss on both
    () => hand([
      '.....dd......',
      '....dedc.....',
      '...ddcb7.....',
      '...cb8776....',
      '..88877665...',
      '..8877766.dd.',
      '.88777665dedc',
      '.87776665cb76',
      '8877666558776',
      '8776665555665',
    ]).rows(),
  ],
  peaks: [
    // a steep hill, bare rock at the top
    () => hand([
      '......88.......',
      '.....8776......',
      '.....87766.....',
      '....d87766b....',
      '....dd766bb....',
      '...ddedcbbba...',
      '...dddccbbbaa..',
      '..ddedccbbbbaa.',
      '.dddddccbbbbaaa',
      'ddeddcccbbbbbaa',
    ]).rows(),
    // two humps, mist drifting across them
    () => hand([
      '.........dd....',
      '...dd...dedb...',
      '..dedc..ddcbb..',
      '.wwwwwc.dccbba.',
      '.CCdccbdwwwwww.',
      '.ddcccbbdCCCbaa',
      'dddccccbbccbbaa',
      'ddcccccbbbbbbaa',
      'dddccccbbbbbaaa',
      'ddcccccbbbbbaaa',
    ]).rows(),
  ],
  reeds: [
    // a fan of broad pointed leaves
    () => hand([
      '...e...',
      'e..ed.d',
      'ed.eddb',
      '.edddb.',
      '..ddb..',
      '...b...',
    ]).rows(),
    // a pink water flower over its leaves
    () => hand([
      '..GwG..',
      '..MGM..',
      '...b...',
      'ed.b.dd',
      'eeddddb',
      '.ddbbb.',
    ]).rows(),
  ],
  bush: [
    // a fern: a rosette of pointed fronds
    () => hand([
      '..e..d..',
      'e.eedd.b',
      'ed.ed.db',
      '.eeddbb.',
      '..eddb..',
      '...db...',
    ]).rows(),
    // a shrub in orchid flower
    () => hand([
      '..dddd..',
      '.dGddMb.',
      'dGwGdbMb',
      'ddGdbbbb',
      '.dbMbbb.',
      '..bbba..',
    ]).rows(),
  ],
  bits: [
    // a fern tip, still curled
    () => hand(['.ee.', 'e.be', '..b.', '..b.']).rows({ outline: false }),
    // a fallen fruit
    () => hand(['..b.', '.FF.', 'fFff', '.rf.']).rows({ outline: false }),
    // a mushroom
    () => hand(['.sR.', 'RwRr', '.W..']).rows({ outline: false }),
    // a bright flower
    () => hand(['.M.', 'MYM', '.M.', '.b.']).rows({ outline: false }),
  ],
};
