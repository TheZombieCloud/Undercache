// More things for a farm and a village, and the animals that live there: drawn here, written
// to src/client/curios/farm2.ts by all.mjs. draw.mjs says how the game's art looks.
// Look at them with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs farm2
//
// Every animal is seen from the side with its head to the east (the owl looks out of the
// picture), lit from the top left, and stands on its last row.
import { canvas } from './draw.mjs';

/**
 * A drawing placed by hand: rows of palette letters, fills only (rows() adds the outline; an
 * 'o' inside a row is a line drawn on purpose). It lands on a canvas with room round it, so
 * the shading helpers can still be used on top.
 */
const art = (...rows) => canvas(25, 26).paste(rows, 3, 2);

/** One cabbage, outlined, to be set down among others: later ones in front. */
const cabbage = () =>
  canvas(13, 12)
    .paste(
      [
        '...eee...', // the pale heart
        '.cdeeecb.', // the tips of the two outer leaves that wrap it
        'cdbeeeabb',
        'cdbedeabb', // a dark crease either side of the heart
        'ccbeeeabb',
        'ccdbebaab',
        '.ccdbbab.', // the outer leaves meet underneath, in shade
        '..cbbba..',
      ],
      2,
      2,
    )
    .rows();

export const FARM2 = {
  /** A black and white dairy cow: boxy, patched, a pink muzzle and udder. */
  cow: () =>
    art(
      '.............4...', // one short horn
      '...........Kw4w..', // a black ear, the poll
      '..KKKwwwwKKKwwww.', // the back, with its black patches; the brow
      'W.KKKKwwwwKKwKwww', // the tail hangs behind; the eye
      'W.KKKwwwwwKKwwwGG', // the pink muzzle
      'W.wKwwwKKwwKwwGGg',
      'W.wwwwKKKKwwwwwGG',
      'W.wwwwwKKKwwWWx..', // chest
      'K.WWwwwwwwwWWxx..', // the tuft of the tail; the belly in shade
      'K.xWWwwwwwWWxxx..',
      '..wW.xGGG.wW.x...', // legs, and the udder between them
      '..wW.x.G..wW.x...',
      '..wW.x....wW.x...',
      '..KK.K....KK.K...', // hooves
    ).rows(),

  /** A woolly sheep: a cloud of fleece on thin dark legs, with a black face. */
  sheep: () =>
    art(
      '...ww...ww...ww...', // the fleece, in bumps
      '..wwwwwwwwwwwwww..',
      '.wwwwwwwwwwwwwwww.', // a topknot over the brow
      'wwwwwwWWwwwwwIiii.', // the black face
      'wwwwwWwwwwwiiIiwiK', // an ear held out; the eye
      'wwwwwwwwwWWwwiiiiK',
      'WwwwWWwwWwwwWiiiKK',
      'WWwWwwwwwwwwWxiiKK', // the muzzle
      'xWWwwwwwwwwWWx.KK.',
      '.xWWWWwwWWWWxx....',
      '..xxWxxxxWxxx.....', // the underside, in shade
      '..Ii.i....Ii.i....', // legs
      '..Ii.i....Ii.i....',
      '..Ii.i....Ii.i....',
      '..KK.K....KK.K....', // hooves
    ).rows(),

  /** A pink pig: a barrel on short legs, a flat snout, a curl of tail. */
  pig: () =>
    art(
      '...........gG....', // the ear, flopped forward
      '....SSGGGG.gGG...',
      '..SSGGGGGGGGGGG..', // the back, lit
      '.SGGGGGGGGGGGGGG.',
      'g.GGGGGGGGGGKGGss', // the curly tail; the eye; the snout
      '.gGGGGGGGGGGGGGsg',
      'g.GGGGGGGGGGGGGss',
      '..GGGGGGGGGGGGGg.',
      '..gGGGGGGGGGGGg..', // jowl and belly in shade
      '...ggGGGGGGggg...',
      '...GGg....GGg....', // short legs
      '...GGg....GGg....',
      '...NN1....NN1....', // trotters
    ).rows(),

  /** A white hen: plump, tail up, a red comb and wattle. */
  hen: () =>
    art(
      '.........RR...', // the comb
      '........RRRR..',
      'w.......wwww..', // tail feathers; the head
      'ww......wwKwF.', // eye and beak
      'www.....wwwwFF',
      'wwww....wwwR..', // the wattle
      'Wwwww..wwwwR..',
      '.Wwwwwwwwwww..', // the back
      '.WwwwWWWwwwww.', // the folded wing
      '..WwWWWWWwwww.',
      '..xWWxxxWwwW..',
      '...xWWWWWWx...', // the belly in shade
      '....xxxxxx....',
      '.....F..F.....', // legs
      '.....F..F.....',
      '.....FF.FF....', // feet
    ).rows(),

  /** A mallard drake: a green head, a yellow bill, a white collar. */
  duck: () =>
    art(
      '...........ccc...', // the green head
      '..........cdccb..',
      '..........dcKcbYY', // eye and bill
      '..........cccbbYy',
      '...........www...', // the white collar
      '7.........2222...', // the tail turned up; the brown breast
      '87.8888882222....',
      '.888777788222....',
      '.8877QQ77722.....', // the folded wing and its blue patch
      '..7777777772.....',
      '...66666666......', // the belly in shade
      '......f..f.......', // legs
      '.....ff.ff.......', // webbed feet
    ).rows(),

  /** A goat: horns swept back, a beard, a short tail held up. */
  goat: () =>
    art(
      '...........2.....', // the horns, swept back
      '..........23..2..',
      '..........233.23.',
      '...........3wwWW.', // the head
      '.........xxwwKWWW', // an ear held back; the eye
      '...........wwWWWW',
      '...........wWWWGx', // the nose
      '..........wwWWxx.',
      'w.........wWWx.x.', // the tail; the neck; the beard
      'ww.......wwWWx.x.',
      '.wwwwwwwwwwWWx...', // the back, lit
      '.wwWWWWWWWWWWx...',
      '.wWWWWWWWWWWxx...',
      '.xWWWWWWWxxxx....', // the belly in shade
      '.Wx.x....Wx.x....', // legs
      '.Wx.x....Wx.x....',
      '.Wx.x....Wx.x....',
      '.11.1....11.1....', // hooves
    ).rows(),

  /** A bay horse: an arched neck, a dark mane and tail, a white blaze and socks. */
  horse: () =>
    art(
      '............2.2...', // ears
      '...........1232...', // the forelock; the brow
      '..........123332..',
      '.........1123K3w..', // the mane down the neck; the eye; the blaze
      '........11222233w.',
      '.......1122222223N', // the long face, to the nostril
      '......1122222..322', // the neck; the muzzle
      '..33311222222.....', // the back, lit
      '.1333333222222....', // the tail falls behind
      '11233333222221....',
      '11222222222211....',
      '1122222222221.....', // the belly
      '1132.1....1.32....', // long legs
      '1132.1....1.32....',
      '1.32.1....1.32....',
      '1.32.1....1.32....',
      '..32.1....1.32....',
      '..WW.1....1.WW....', // white socks
      '..WW.1....1.WW....',
      '..NN.N....N.NN....', // hooves
    ).rows(),

  /** A ginger cat, sitting up, with a white bib and its striped tail held up behind. */
  cat: () =>
    art(
      '........f..f...', // ears
      '........ff.ff..',
      '.......FFfffff.', // the head
      '.......FfffKff.', // the eye
      '.......FfffffwG', // white muzzle, pink nose
      '........fffwww.',
      '.......Ffffww..', // the neck
      '......FFfffwww.', // the white bib
      '.....FFffffwww.',
      'f...FnnfffwwwW.', // the tip of the tail; stripes on the back
      'F..FFffffffwwW.',
      'n..FnnffffyFfy.', // the fore legs
      'F.FFffffffyFfy.',
      'f.FfnnffffyFfy.', // the haunch
      'nFFffffffyyFfy.',
      '.ffffffwwy.wwW.', // white paws
    ).rows(),

  /** A brown dog, standing: a floppy ear, a white muzzle, tail up, a red collar. */
  dog: () =>
    art(
      '...........33.....', // the head
      '.4........4433....', // the tail, curled up
      '44.......143K344..', // a floppy ear; the eye
      '4........11333wwwK', // the white muzzle; the nose
      '43.......1133www..',
      '.3.......1RR3.G...', // the collar; the tongue
      '.3444444RR333.....', // the back, lit
      '..33333333333.....',
      '..33333333333.....',
      '..2333333333w.....',
      '..22233333322.....', // the belly in shade
      '..321....321......', // legs
      '..321....321......',
      '..321....321......',
      '..wwx....wwx......', // white paws
    ).rows(),

  /** A brown rabbit sitting up: long ears, a round back, a white scut. */
  rabbit: () =>
    art(
      '........4..4..', // the ears, pink inside
      '........4G.3G.',
      '........4G.3G.',
      '........4G33G.',
      '........43333.',
      '........433K33', // the eye
      '.......433333G', // the nose
      '......4333333.',
      '....44333333..', // the back, lit
      '...443333333..',
      '..4433333333S.', // the pale chest
      'w.4333333333S.', // the scut
      'ww.333333333S.',
      'w.3333333332S.',
      '..33333323322.', // the haunch
      '...2222222332.', // feet
    ).rows(),

  /** A red fox: a bushy tail with a white tip, black ears and legs, a pointed white muzzle. */
  fox: () =>
    art(
      '...........K..K...', // black ear tips
      '...........fK.fK..',
      '...........fFfff..', // the head
      '..........fFfKffff', // the eye; the long snout
      '..........wwfffwwK', // white cheek and jaw; the nose
      '....fFFFFfwwwww...', // the back, lit; the white throat
      '..fFFFffffffwww...',
      '.fFFfffffffffww...', // the brush
      'fFFfffffffffff....',
      'wfFffffwwwwwwf....', // the white belly
      'wwfffNNK....NNK...', // the white tip of the brush; black legs
      '.wwf.NNK....NNK...',
      '..w..NNK....NNK...',
      '.....NNK....NNK...',
      '.....KKK....KKK...',
    ).rows(),

  /** A tawny owl on a stump: round, a pale face, wide yellow eyes, ear tufts. */
  owl: () =>
    art(
      '.2.........1.', // ear tufts
      '.23.......21.',
      '.23333333321.', // the head
      '.3SSSS3SSSS2.', // the pale face
      '.3SYYY3YYYS2.', // wide yellow eyes
      '.3SYKY3YKYS2.',
      '.3SYYYfYYYS2.', // the beak
      '.33SSSfSSS32.',
      '.23344444332.',
      '.22344444321.', // the wings, folded at its sides
      '.22434343421.', // the barred breast
      '.22344444321.',
      '.22434343421.',
      '.12344444311.',
      '..123444321..',
      '...FyF.FyF...', // talons
      '..444444433..', // the stump
      '..332322321..',
      '..332322321..',
      '..332322321..',
      '.33323223211.',
    ).rows(),

  /** A wheelbarrow. (Not in the game: left as it was.) */
  barrow: () => {
    const c = canvas(18, 22);
    // the tray and its load
    c.P([[3, 10], [14, 10], [12, 16], [5, 16]], 'I').R(3, 10, 14, 11, 'J').E(8, 8, 4, 2, '2').E(7, 7, 2, 1, '3');
    // the wheel, the handle and the leg
    c.E(8, 18, 3, 3, 'i').E(8, 18, 1.2, 1.2, 'J').L(12, 15, 17, 12, '2').L(13, 17, 15, 21, '2');
    return c.rows();
  },

  /** A milk churn: a tall steel can with sloped shoulders, a wide lid and two handles. */
  churn: () =>
    art(
      '....J8JJII....', // the lid
      '...J8JJJIIi...',
      '...IJJIIIIi...',
      '....J8JJIi....', // the neck
      '....J8JJIi....',
      '...JJ8JJIIi...', // the shoulders
      '..IJ8JJJJIIi..',
      '.IJ88JJJJJIIi.',
      'JIJ8JJJJJJIIiI', // a handle at either side
      'JIJ8JJJJJJIIiI',
      '.IJ8JJJJJJIIi.',
      '.iIJIIIIIIIii.', // a hoop
      '.IJ8JJJJJJIIi.',
      '.IJ8JJJJJJIIi.',
      '.IJ8JJJJJJIIi.',
      '.IJ8JJJJJJIIi.',
      '.IJ8JJJJJJIIi.',
      '.iIJIIIIIIIii.', // a hoop
      '.IJ8JJJJJJIIi.',
      '.iiIIIIIIIiii.', // the foot, in shade
    ).rows(),

  /** A watering can: a blue can with a loop handle and a long spout ending in a brass rose. */
  wateringcan: () =>
    art(
      '...............ZY.', // the brass rose at the end of the spout
      '................Yy',
      '....uuuuuuuu...VUy', // the open top of the can
      '.UUUVUUUUUUu..VUu.', // the handle; the spout
      'U...VVUUUUUu.VUu..',
      'U...VVUUUUUuVUu...',
      'U...VVUUUUUVUu....', // the spout leaves the can half way down
      'U...VVUUUUUUu.....',
      'U...VVUUUUUu......',
      '.U..VVUUUUUu......',
      '..UUVVUUUUUu......',
      '....VVUUUUUu......',
      '....VUUUUUuu......',
      '....uuuuuuuu......', // the foot, in shade
    ).rows(),

  /** A park bench: two slats for a back, a slatted seat, iron ends with arms. */
  bench: () =>
    art(
      '.J..............I.', // the iron ends
      '.J44444444444443I.', // the top slat of the back
      '.I33333333333332i.',
      '.I..............i.',
      '.I44444444444443i.', // the lower slat
      '.I33333333333332i.',
      '.I..............i.',
      'JJI............IIi', // the arms
      '.Ii............Ii.',
      '444444444444444443', // the seat, lit from above
      '333333333333333332',
      '222222222222222221', // its front edge
      '.Ii............Ii.', // legs
      '.Ii............Ii.',
      'JIi...........JIi.', // feet
    ).rows(),

  /** A bicycle. (Not in the game: left as it was.) */
  bicycle: () => {
    const c = canvas(18, 22);
    // two wheels
    c.E(4, 17, 3.6, 3.6, 'i').E(4, 17, 2.2, 2.2, '.').E(13, 17, 3.6, 3.6, 'i').E(13, 17, 2.2, 2.2, '.').S('J', 4, 17, 13, 17);
    // the red frame
    c.L(4, 17, 7, 11, 'R').L(7, 11, 12, 11, 'R').L(12, 11, 13, 17, 'R').L(7, 11, 9, 17, 'R').L(9, 17, 4, 17, 'R');
    // handlebars and saddle
    c.L(12, 11, 12, 8, 'i').R(11, 7, 14, 7, 'i').R(5, 9, 8, 10, '1');
    return c.rows();
  },

  /** A birdhouse on a pole: a blue box with a round door and a perch under a red roof. */
  birdhouse: () =>
    art(
      '......sr......', // the roof: the left slope lit, the right in shade
      '.....ssrr.....',
      '....ssBqrr....',
      '...ssBBQqrr...',
      '..ssBBQQQqrr..',
      '.ssBBQQQQQqrr.',
      'ssBBQQQQQQQqrr', // the eaves
      '..BBQQKKQQqq..', // the round door
      '..BBQKKKKQqq..',
      '..BBQKKKKQqq..',
      '..BBQQKKQQqq..',
      '..BBQQ43QQqq..', // the perch
      '..BBQQQQQQqq..',
      '.433333333322.', // the floor
      '......32......', // the pole
      '......32......',
      '......32......',
      '......32......',
      '......32......',
      '....443221....', // its foot
    ).rows(),

  /** A weather vane: a gilded cock on an arrow, over the arms of the compass, on an iron pole. */
  vane: () =>
    art(
      '..........R.R.....', // the comb
      '...Z......YYYY....', // tail feathers; the head
      '..ZYY.....YKYYy...', // the eye and beak
      '..ZYYY....YYY.....',
      '..ZYYYY..ZYYy.....',
      '...YYYYYZYYYYy....', // the body
      '....yYYYYYYYy.....',
      '......yYYYy.......',
      '.I......JI.....J..', // the arrow: its flight, its head
      'IIJJJJJJJIJJJJJJJI',
      '.I......JI.....I..',
      '.......ZYYy.......', // a gilded ball
      '.......YYYy.......',
      '........JI........',
      'JJ......JI......II', // the arms of the compass, a knob at each end
      'JJJJJJJJJIIIIIIIII',
      '........JI........', // the pole
      '........JI........',
      '.......8776.......', // a stone foot
      '......887766......',
      '.....88777666.....',
    ).rows(),

  /** Corn: one great ear standing in its husk, yellow and full, silk at its tip, on a stalk. */
  corn: () =>
    art(
      '.......43.......', // the silk at the tip of the ear
      '......4334......',
      '......ZYYy......', // the ear: rows of kernels, lit down the left
      '.....ZYYYYy.....',
      '.....ZYyYYy.....',
      '....ZYYYyYYy....',
      '....ZYyYYYyy....',
      '....ZYYYyYYy....',
      'd...ZYyYYYyy...c', // the tips of the husk, peeled back either side
      'de..ZYYYyYYy..cc',
      '.de.ZYyYYYyy.cc.',
      '.ddedZYYyYycdcc.', // the husk cups the foot of the ear
      '..dddeZYYycccc..',
      '...dddeZycccc...',
      '....dddddccc....',
      '.....ddddcc.....',
      '......ddc.......', // the stalk
      '......ddc.......',
      '......ddc.......',
      '.....dddcc......',
      '....mmnmmmnmm...', // dug earth
    ).rows(),

  /** Cabbages: three round heads on a strip of dug earth. */
  cabbages: () => {
    const c = canvas(25, 26);
    // the bed of earth they grow in
    c.R(3, 21, 20, 22, 'm').S('n', 5, 22, 6, 22, 11, 21, 12, 22, 13, 22, 18, 22, 19, 21).outline();
    // one at the back, two in front
    c.paste(cabbage(), 7, 9).paste(cabbage(), 2, 13).paste(cabbage(), 11, 13);
    return c.rows({ outline: false });
  },

  /** A swing: a red seat on two ropes under a wooden frame. */
  swing: () => {
    const c = art(
      '.444444444444443.', // the top beam
      '.333333333333332.',
      '..43.........32..', // the legs, splayed
      '..43.........32..',
      '..43.........32..',
      '..43.........32..',
      '..43.........32..',
      '.43...........32.',
      '.43...........32.',
      '.43...........32.',
      '.43...........32.',
      '.43.sRRRRRRRr.32.', // the seat
      '.43.rrrrrrrrr.32.',
      '.43...........32.',
      '43.............32',
      '43.............32',
      '43.............32',
      '43.............32',
      '43.............32',
      '43.............32',
    ).outline();
    // the ropes: thin, with no line round them
    c.R(8, 4, 8, 12, '3').R(14, 4, 14, 12, '3');
    return c.rows({ outline: false });
  },

  /** An anvil on a stump, a hammer laid across it. */
  anvil: () =>
    art(
      '........Ii........', // the hammer: its head
      '........Ii44444433', // its handle
      '........ii........',
      'J88JJJJJJJJJJJJJI.', // the face of the anvil, the horn to the west
      '.IJJIIIIIIIIIIIIi.',
      '...IIIIIIIIIIIIii.', // the heel to the east
      '......JIIIIIi.....', // the waist
      '......JIIIIIi.....',
      '.....JJIIIIIii....', // the foot
      '....JIIIIIIIIii...',
      '...4444444444443..', // the stump
      '...3323332332221..',
      '...3323332332221..',
      '...3323332332221..',
      '..33233323322211..',
    ).rows(),

  /** A market stall: a striped awning on two posts over a counter of fruit and greens. */
  stall: () =>
    art(
      '.sswwwssswwwssswW.', // the awning, red and white
      'sRRwwwRRRwwwRRRwwW',
      'sRRwwwRRRwwwRRRwwW',
      'RRRwwwRRRwwwRRRwwW',
      'rrrWWWrrrWWWrrrWWx', // its lower edge in shade
      'rr.WW.rr.WW.rr.Wx.', // and cut in tabs
      '.32............32.', // the posts
      '.32............32.',
      '.32..s...F...d.32.', // apples, oranges, greens
      '.32.sRR.FFf.ddc32.',
      '.32.RRr.Fff.dcc32.',
      '444444444444444443', // the counter
      '333333333333333332',
      '.2222222222222221.',
      '.4333233323332332.', // its boarded front
      '.3333233323332332.',
      '.3333233323332332.',
      '.3333233323332332.',
      '.3333233323332332.',
      '.3333233323332332.',
      '.2222122212221221.',
    ).rows(),

  /** A ladder: two rails, lit from the left, and four stout rungs. */
  ladder: () => {
    const c = canvas(25, 26);
    // where each rail runs: a little wider apart at the foot
    const left = (y) => Math.round(9 - ((y - 3) * 3) / 21);
    const right = (y) => Math.round(14 + ((y - 3) * 3) / 21);
    // the rungs
    for (const y of [5, 10, 15, 20]) c.R(left(y) + 2, y, right(y) - 1, y, '4').R(left(y) + 2, y + 1, right(y) - 1, y + 1, '2');
    // the rails
    for (let y = 3; y <= 24; y++) c.S('4', left(y), y).S('3', left(y) + 1, y, right(y), y).S('2', right(y) + 1, y);
    return c.rows();
  },
};
