// What the ground of the five older worlds is dressed with: trees for the woods, rocks for rocky
// ground, peaks for high ground, reeds for the marsh, bushes and small bits for open ground.
// Sixteen pixels to a square. draw.mjs says how the game's art looks and what the helpers do.
// Look at it with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs decor
import { canvas } from './draw.mjs';

/** The two ground colours the sheet is drawn on (the mixed world's grass and sand). */
export const GROUND = ['#8fc356', '#f2dc9c'];

/*
 * Sizes (the preview checks them): trees up to 16 wide and 18 tall, rocks 16 x 12, peaks 15 x 12,
 * reeds 9 x 8, bush 10 x 8, bits 5 x 4 (bits have no outline: rows({ outline: false })).
 * Each list holds () => rows. Three trees, two rocks, two peaks, one or two reeds, two bushes, four bits.
 */

/**
 * A drawing made by hand, as rows of letters, one letter a pixel. It is given its outline here,
 * so the rows hold only what is inside it (an 'o' in them is a line drawn within the thing).
 * `outline: false` is for the reeds and the bits, which have none.
 */
const hand = (lines, outline = true) => {
  const width = lines[0].length;
  lines.forEach((line, r) => { if (line.length !== width) throw new Error(`row ${r} is ${line.length} wide, not ${width}`); });
  return canvas(width + 2, lines.length + 2).paste(lines, 1, 1).rows({ outline });
};

// ---- mixed: an ordinary green island ----

const mixedOak = () => {
  const c = canvas(16, 18);
  // The trunk, with a foot of roots.
  c.R(7, 12, 7, 16, '2').R(8, 12, 8, 16, '1').S('1', 6, 16, 9, 16);
  // The crown: one big mass, then lobes over it, each lit from the top left.
  c.ball(7.5, 7.5, 6.5, 5.5, 'leaf');
  c.ball(7, 4.5, 4, 3.2, 'bcde');
  c.ball(3.8, 7.5, 3, 3, 'bcde');
  c.ball(11.2, 7.5, 3, 3, 'abcd');
  c.ball(7.5, 10.2, 3.6, 2.4, 'abcd');
  return c.rows();
};

const mixedPine = () => hand([
  '.....ec.....',
  '.....dc.....',
  '....edcb....',
  '...eddcbb...',
  '..eddccbbb..',
  '....bcbba...',
  '...ddccbb...',
  '..eddccbba..',
  '.edddccbbba.',
  '...bccbbaa..',
  '..dddccbbba.',
  '.eddddccbbba',
  'edddddccbbaa',
  '....a21a....',
  '.....21.....',
  '....1211....',
]);

const mixedBirch = () => hand([
  '....eedd....',
  '..eeedddcc..',
  '.eeeeddddcc.',
  '.eeedddddccc',
  'eeeddddcdccc',
  'eedddddcccbc',
  'edddcddccccb',
  'eddddccdcccb',
  '.ddcdcccccbb',
  '.dcdcwWccbb.',
  '..dc.wW.bb..',
  '.....w5.....',
  '.....wW.....',
  '.....5W.....',
  '.....wW.....',
  '....xwWx....',
]);

const mixedBoulder = () => hand([
  '.....dddc.....',
  '...ddedccb77..',
  '..8dccbc77766.',
  '.888cb7777666.',
  '.8877777676665',
  '88777767666655',
  '87777676666555',
  '87766666655555',
  '.666665555555.',
]);

const mixedStones = () => hand([
  '...8887.......',
  '..888777......',
  '.88877776.....',
  '.887777666....',
  '8877776666.87.',
  '8777766665o776',
  '877766665o8776',
  '77666655o87665',
  '.666555o.7665.',
]);

const mixedPeak = () => hand([
  '.......w.....',
  '......wwW....',
  '.....wwwWW...',
  '....7wwwW66..',
  '..w.77w7666..',
  '.ww77775w665.',
  '.w777775666..',
  '7777777566655',
  '7777777756655',
  '7777777775655',
]);

const mixedTwins = () => hand([
  '.........w...',
  '........wwW..',
  '...w...wwwW6.',
  '..wwW..7wwW6.',
  '.wwwW6.777666',
  '.7wwW66757666',
  '7777666656665',
  '7777666665655',
]);

const mixedReeds = () => hand([
  '..n......',
  '..n...n..',
  '..1.n.n..',
  '..b.n.1..',
  'd.b.1.b.d',
  '.db.b.bd.',
  '.db.b.bd.',
  '..b.b.b..',
], false);

const mixedBush = () => {
  const c = canvas(10, 8);
  c.ball(4.5, 4, 3.6, 2.6, 'leaf').ball(3, 3, 2.2, 1.8, 'cde');
  c.S('R', 2, 4, 5, 2, 6, 5, 4, 5);
  return c.rows();
};

const mixedGorse = () => hand([
  '.ZY..ZY.',
  'ZYYcZYYb',
  'cYbbcYyb',
  'bcZYbbZY',
  'bbYybaYy',
  '.abbaab.',
]);

const mixedTuft = () => hand(['e.e.e', '.ece.', '.ccc.'], false);
const mixedDaisy = () => hand(['.w.', 'wYw', '.w.', '.c.'], false);
const mixedPebble = () => hand(['.87.', '8766', '.65.'], false);
const mixedMushroom = () => hand(['.sR.', 'RwRr', '.Wx.'], false);

/**
 * mixed (its grass is #8fc356, its sand #f2dc9c).
 * An ordinary green island. trees: an oak, a pine, a birch (white trunk). rocks: two grey boulders, one mossy. peaks: two grey mountains with snow caps. reeds: bulrushes with brown heads. bush: a round green bush with red berries, and a gorse bush in yellow flower. bits: a tuft of grass, a daisy, a pebble, a mushroom.
 */
export const MIXED_DECOR = {
  trees: [mixedOak, mixedPine, mixedBirch],
  rocks: [mixedBoulder, mixedStones],
  peaks: [mixedPeak, mixedTwins],
  reeds: [mixedReeds],
  bush: [mixedBush, mixedGorse],
  bits: [mixedTuft, mixedDaisy, mixedPebble, mixedMushroom],
};

// ---- shore: a beach island, bright and tropical ----

const shorePalm = () => hand([
  '..eedd..ddcc..',
  '.eddddcdddccb.',
  'edd.ccddcc.cbb',
  'dd.dccbbccb.bb',
  'd.ddc3212cbb.b',
  '..dc..32..bb..',
  '..c...21...b..',
  '......32......',
  '......32......',
  '......21......',
  '......32......',
  '......32......',
  '......21......',
  '......32......',
  '......32......',
  '.....3221.....',
]);

const shoreBentPalm = () => hand([
  '...edd...ddc..',
  '..eddddcdddcc.',
  '.dd.ccddccc.cb',
  'dd.dcbbbccb.bb',
  'd.dd.2132cbb.b',
  '..d...32..bb.b',
  '.....32....b..',
  '....32........',
  '....21........',
  '....32........',
  '....32........',
  '.....21.......',
  '.....32.......',
  '.....3221.....',
]);

const shoreGrape = () => {
  const c = canvas(16, 16);
  // A short forked trunk, pale and smooth.
  c.R(7, 10, 7, 14, '3').R(8, 10, 8, 14, '2').S('2', 6, 14, 9, 14).S('3', 5, 10, 6, 11).S('2', 10, 10, 9, 11);
  // The crown, low and wide, made of big round leaves laid over each other like scales.
  c.E(7.5, 6, 6.5, 4.6, 'b');
  const leaves = [[4, 3, 'bcde'], [8, 2.6, 'bcde'], [11.5, 3.6, 'bcdd'], [2.6, 6, 'bcde'], [6.2, 5.6, 'bcde'], [10, 6, 'abcd'], [13, 6.6, 'abcc'], [4.5, 8.6, 'abcd'], [8.4, 8.8, 'abcd'], [11.6, 8.8, 'aabc']];
  for (const [x, y, tones] of leaves) c.ball(x, y, 2.3, 1.9, tones, { only: 'abcde' });
  // A leaf or two turned red, and bunches of grapes under the rim.
  c.S('s', 9, 5).S('R', 10, 5).S('P', 3, 10, 12, 10).S('v', 3, 11, 12, 11);
  return c.rows();
};

const shoreRock = () => hand([
  '....wwwWW.....',
  '..wwwwWWWWx...',
  '.wwwWWWWWWxx..',
  '.wwWWfWWWxxxx.',
  'wwWfffffWxxxx6',
  'wWWWfFfWxxxx66',
  'WWWfWxxfxxx666',
  '.xxxxxxx66666.',
]);

const shoreArch = () => hand([
  '...wwwwWW.....',
  '..wwwWWWWWx...',
  '.wwWWWWWWWxx..',
  '.wWWWWWWWxxxx.',
  'wwWWx...WWxxx.',
  'wWWx.....Wxx6.',
  'wWWx.....Wxx66',
  'WWxx.....xxx66',
  'Wxx6.....xx666',
]);

const shoreDune = () => hand([
  '.....d.c.....',
  '....dcdcb.d..',
  '....SScb4.cb.',
  '...SSSS443cb.',
  '..SSSSS4433..',
  '..SSS4SS4433.',
  '.SSSSSSS44333',
  '.SS4SSSS44433',
  'SSSSS4SSS4433',
  'SSSSSSSS44433',
]);

const shoreCliff = () => hand([
  '..ddddcdd....',
  '.ddcddccbcc..',
  '.dS4c4S3bcbb.',
  '.SS44SS433b3.',
  '.SS4SSS4333..',
  '.S44444S333m.',
  'SSS4SSS44333m',
  'SS4SSSS44333m',
  'S44444SS4333m',
  'SSSSSSS443333',
]);

const shoreDuneGrass = () => hand([
  '...4..4..',
  '..4e..e4.',
  '..e.e.e..',
  '.e..d.d.e',
  '.d.ed.de.',
  'e.d.d.d.e',
  '.dd.d.dd.',
  '..d.c.d..',
], false);

const shoreHibiscus = () => hand([
  '..sddc..',
  '.sYRdccb',
  'cdRccscb',
  'ccccRYRb',
  'bccbbrba',
  '.bbbbaa.',
]);

const shoreBeachGrass = () => hand([
  'e..e.d..',
  'ed.eddc.',
  'edeeddcd',
  'eddedccd',
  'ddddcccb',
  '.dccccb.',
]);

const shoreShell = () => hand(['.wGw.', 'wGwGw', '.wGw.', '..g..'], false);
const shoreDriftwood = () => hand(['..3..', '4332.', '.221.'], false);
const shorePebble = () => hand(['.JJ.', 'JIIi'], false);
const shoreCrab = () => hand(['R...R', 'RRsRR', '.RRR.', 'R...R'], false);

/**
 * shore (its grass is #7ed07c, its sand #f8e4a8).
 * A beach island, bright and tropical. trees: a coconut palm, a leaning palm, a round sea grape tree. rocks: two pale sea worn rocks, one with a barnacle or a starfish. peaks: two sandy cliffs or dunes with grass on top. reeds: dune grass. bush: a hibiscus with red flowers, and a clump of beach grass. bits: a shell, a bit of driftwood, a pebble, a tiny crab.
 */
export const SHORE_DECOR = {
  trees: [shorePalm, shoreBentPalm, shoreGrape],
  rocks: [shoreRock, shoreArch],
  peaks: [shoreDune, shoreCliff],
  reeds: [shoreDuneGrass],
  bush: [shoreHibiscus, shoreBeachGrass],
  bits: [shoreShell, shoreDriftwood, shorePebble, shoreCrab],
};

// ---- farm: farmland, golden green ----

const farmApple = () => hand([
  '....dddddc....',
  '..ddeedddccc..',
  '.ddeeddsRcccb.',
  '.deedddRrccbb.',
  'ddsRddccccsRbb',
  'ddRrdccccbRrbb',
  'dddddccsRcbbbb',
  'cdcccccRrbbbba',
  '.ccsRccbbbbba.',
  '.ccRrbbbbsRaa.',
  '..bbbbbbbRra..',
  '......21......',
  '......21......',
  '.....1211.....',
]);

const farmPoplar = () => hand([
  '...dc...',
  '...dc...',
  '..edcb..',
  '..edcb..',
  '..ddcb..',
  '.eddcbb.',
  '.edccbb.',
  '.eddcbb.',
  '.ddccbba',
  'eddccbba',
  'eddcdbba',
  'edccbbba',
  '.ddccbba',
  '.dccbba.',
  '...21...',
  '...21...',
]);

const farmWillow = () => hand([
  '...e..d..c....',
  '.e.ed.dd.cc.b.',
  '.eeeddddcccbb.',
  'eeeedddddccbbb',
  'eededddcdcccbb',
  'eeddeddcdccbcb',
  '.edddddcccbbb.',
  '..dedcdcccbb..',
  '....233221....',
  '.....3221.....',
  '.....3221.....',
  '.....32N1.....',
  '.....3221.....',
  '....332211....',
]);

const farmStones = () => {
  const c = canvas(16, 12);
  // A heap of stones cleared from the field: each one ringed in dark, the near ones over the far.
  const stone = (x, y, rx, ry, tones = 'stone') => c.E(x, y, rx + 1, ry + 1, 'o').ball(x, y, rx, ry, tones);
  stone(7.5, 4, 3.2, 2.6);
  stone(3.6, 7.2, 2.8, 2.4);
  stone(11.4, 7, 3, 2.6, '5567');
  stone(7.4, 8.2, 2.4, 2);
  // Grass grown up between them.
  c.S('d', 1, 9, 14, 9).S('c', 1, 10, 14, 10);
  return c.rows();
};

const farmWall = () => hand([
  '887.887.887...',
  '776577657765..',
  '555555555555..',
  '8887588887587.',
  '77765777765776',
  '55555555555766',
  '87588887588665',
  '76577776577655',
]);

const farmHill = () => hand([
  '....dddd.....',
  '..ddeeedddc..',
  '.ddeeeddddcc.',
  '.deeedddddccc',
  'ddeeddbbbdccc',
  'dddbbbaaabbcc',
  'dbbaaYYYYaabb',
  'baaYY4YY4YYaa',
  'aYYY4YYY4YYYy',
  'YY4YYY4YYYyyy',
]);

const farmHills = () => hand([
  '........ddd..',
  '..ddd..deedc.',
  '.deedddeeddcc',
  'deeedcdeddccc',
  'deeddcbdddccb',
  'ddddcccbaaccb',
  'dddccccbbcabb',
  'dddccccbbbbab',
]);

const farmRushes = () => hand([
  '..b...b..',
  'b.bn.nb.b',
  'b.b.b.b.b',
  'bnb.b.bnb',
  '.bb.b.bb.',
  '.cbcbcbc.',
  '..bcbcb..',
  '..cbcbc..',
], false);

const farmHedge = () => hand([
  '.dedddc.',
  'dedddccb',
  'dcdccwcb',
  'cwccbccb',
  'ccbcbbwa',
  'cbbbbbaa',
]);

const farmBerries = () => hand([
  '..dd.c..',
  '.ddPdccc',
  'ddvdcPcb',
  'dcccvPbb',
  'cPcbbbvb',
  '.cbbbba.',
]);

const farmButtercup = () => hand(['.Y.', 'YZY', '.Y.', '.c.'], false);
const farmClover = () => hand(['.G.', 'GwG', '.c.', 'c.c'], false);
const farmWheat = () => hand(['Y.Y', '.Y.', 'YYY', '.4.'], false);
const farmPebble = () => hand(['.W7.', 'x766'], false);

/**
 * farm (its grass is #b6cf58, its sand #efd896).
 * Farmland, golden green. trees: an apple tree with red apples, a poplar, a pollarded willow. rocks: two field stones, one with a bit of dry stone wall. peaks: two rounded green hills with a hedge line. reeds: rushes by a duck pond. bush: a hedge clump, and a berry bush. bits: a buttercup, a clover, a wheat ear, a pebble.
 */
export const FARM_DECOR = {
  trees: [farmApple, farmPoplar, farmWillow],
  rocks: [farmStones, farmWall],
  peaks: [farmHill, farmHills],
  reeds: [farmRushes],
  bush: [farmHedge, farmBerries],
  bits: [farmButtercup, farmClover, farmWheat, farmPebble],
};

// ---- ruins: old stone on grey green turf ----

const ruinsCypress = () => hand([
  '...b....',
  '...bb...',
  '...cba..',
  '..cbba..',
  '..cbbaa.',
  '..cbbaa.',
  '.ccbbaa.',
  '.cbbbaa.',
  '.ccbbaaa',
  'cccbbaaa',
  'ccbbbaaa',
  '.cbbbaaa',
  '.ccbbaa.',
  '..cbbaa.',
  '...21...',
  '...21...',
]);

const ruinsOlive = () => {
  const c = canvas(16, 16);
  // A thick trunk that twists and forks.
  c.P([[5, 15], [6, 9], [4, 6], [6, 6], [8, 9], [10, 6], [12, 6], [10, 10], [10, 15]], '2');
  c.R(6, 10, 7, 15, '3').S('1', 9, 11, 9, 12, 9, 13, 9, 14, 8, 10).S('N', 7, 12, 7, 13).S('2', 4, 15, 11, 15);
  // Three clumps of leaf, green in the shade and silver in the light.
  c.ball(4, 4.5, 3.4, 2.8, 'bcJ7');
  c.ball(11.5, 4.5, 3.4, 2.8, 'abcJ');
  c.ball(7.5, 3, 3.2, 2.4, 'bcJ7');
  return c.rows();
};

const ruinsDeadTrunk = () => hand([
  '....W.x.....',
  '....Wxx.....',
  '....Wx6...x.',
  '....Wx6..x6.',
  '...cWx6.x6..',
  '..cbcx66x6..',
  '.cdcbbx666..',
  '.ccbcbbx6...',
  'cdcbccbb6...',
  'ccbcdcbab...',
  '.cbccbcba...',
  '.ccbcbbab...',
  '..cbcWx6a...',
  '..bcbWx6....',
  '...bWWx66...',
  '..cWWxx665..',
]);

const ruinsBlocks = () => hand([
  '..wwwwwwww....',
  '.w88888888o...',
  '8888888877o87.',
  '8777777776o776',
  '8777777776o766',
  '8777777776o766',
  '7766666665o665',
]);

const ruinsDrum = () => {
  const c = canvas(16, 12);
  // A drum of a fallen column, lying on its side: fluted along its length.
  c.grad(4, 2, 14, 9, '5678', 'v');
  c.R(4, 4, 14, 4, '6').R(4, 6, 14, 6, '5').R(4, 8, 14, 8, '5');
  c.R(13, 2, 14, 9, '5');
  // Its near end, a pale disc with the hole for the dowel.
  c.E(4, 5.5, 2.6, 3.6, '8').E(4, 5.5, 1.6, 2.6, 'w').S('6', 4, 5, 4, 6);
  return c.rows();
};

const ruinsColumnCrag = () => hand([
  '......www....',
  '.......w8....',
  '.......w8....',
  '.......w8....',
  '....J.Jw8I...',
  '...JJJJJIIi..',
  '..JJJJIJIIii.',
  '.JJJJJIIIIiii',
  '.JJJIJJIIiiii',
  'JJJJJJIIIIiii',
]);

const ruinsWallCrag = () => hand([
  '...88........',
  '...w87.......',
  '...w8788.....',
  '...w87.87.87.',
  '..Jw8788788I.',
  '..JJJJJIIIIi.',
  '.JJJJIJIIIii.',
  '.JJJJJIIIiiii',
  'JJJIJJJIIiiii',
  'JJJJJJIIIiiii',
]);

const ruinsReeds = () => hand([
  '.W...w...',
  'WW..ww.W.',
  '.x..Wx.WW',
  '.x..x...x',
  '.x..x..x.',
  '.4x.x.x4.',
  '..4.4.4..',
  '..4.3.4..',
], false);

const ruinsThorn = () => hand([
  '.2..b..2',
  '2b2.2c2.',
  '.2b2b22b',
  'b212c21.',
  '.21b212b',
  '..1221..',
]);

const ruinsIvyStone = () => hand([
  '.cdc8887',
  'cdcbc887',
  'dcbcb776',
  'cbc87776',
  'bc877766',
  'c7776665',
]);

const ruinsShard = () => hand(['.smm', 'sm..', 'n...'], false);
const ruinsDryTuft = () => hand(['4.4.4', '.434.', '.333.'], false);
const ruinsFlower = () => hand(['.L.', 'LYL', '.L.', '.b.'], false);
const ruinsChip = () => hand(['w8.', '876', '.65'], false);

/**
 * ruins (its grass is #93b89c, its sand #e6dcc0).
 * Old ruins on grey green turf. trees: a dark cypress, a twisted olive tree, an ivy covered dead trunk. rocks: two blocks of fallen masonry (cut stone, one with a carved line). peaks: two grey crags with a ruined wall or a single column on top. reeds: pale dry reeds. bush: a thorn bush, and ivy over a stone. bits: a shard of pottery, a tuft of dry grass, a small flower, a stone chip.
 */
export const RUINS_DECOR = {
  trees: [ruinsCypress, ruinsOlive, ruinsDeadTrunk],
  rocks: [ruinsBlocks, ruinsDrum],
  peaks: [ruinsColumnCrag, ruinsWallCrag],
  reeds: [ruinsReeds],
  bush: [ruinsThorn, ruinsIvyStone],
  bits: [ruinsShard, ruinsDryTuft, ruinsFlower, ruinsChip],
};

// ---- curios: a place that is not quite real ----

const curiosToadstool = () => hand([
  '....ssRRRR....',
  '..sswwRRRRRR..',
  '.ssRwwRRRwwRr.',
  '.sRRRRRRRwwRr.',
  'sRRwwRRRRRRRrr',
  'sRRwwRRRwRRrrr',
  'RRRRRRRRRRrrrr',
  '.xxxWWWWxxxxx.',
  '.....wWWx.....',
  '.....wWWx.....',
  '....WWWWxx....',
  '.....wWWx.....',
  '.....wWWx.....',
  '....wwWWxx....',
  '....wWWWxx....',
]);

const curiosLollipop = () => {
  const c = canvas(16, 18);
  // The stick.
  c.R(7, 12, 7, 16, 'w').R(8, 12, 8, 16, 'x');
  // The sweet: two colours wound round each other, lighter toward the top left.
  const [cx, cy, r] = [7.5, 6.5, 5.6];
  for (let y = 0; y <= 13; y++) for (let x = 0; x <= 15; x++) {
    const [dx, dy] = [x - cx, y - cy];
    const d = Math.hypot(dx, dy);
    if (d > r) continue;
    const turn = (((Math.atan2(dy, dx) / (2 * Math.PI) + d / 5) % 1) + 1) % 1;
    const light = -(dx + dy) / r;
    c.S(turn < 0.5 ? (light > 0.25 ? 'G' : light > -0.55 ? 'M' : 'g') : light > 0.25 ? 'w' : light > -0.55 ? 'W' : 'x', x, y);
  }
  return c.rows();
};

const curiosTopiary = () => hand([
  '....dd....',
  '....dc....',
  '...eddb...',
  '...ddcbb..',
  '....abba..',
  '..eeddc...',
  '..eddccbb.',
  '...bccbbba',
  '.....aabaa',
  '.eeddcc...',
  'eeddcccbb.',
  '.dddccbbba',
  '...cbbbaaa',
  '....21....',
  '....21....',
  '...1211...',
]);

const curiosCrystals = () => hand([
  '......wG......',
  '.....wGGM.....',
  '.....wGMM.....',
  '..w..wGMM..G..',
  '.wGG.wGMM.GMg.',
  '.wGMowGMMoGMg.',
  'wGGMowGMMoGMgg',
  'wGMMowGMMoMMgg',
  'wGMMgwGMMgMggg',
  'GGMMggGMggMggg',
]);

const curiosBoulder = () => {
  const c = canvas(16, 12);
  // A boulder the colour of a rose, with a small one leaning on it.
  c.ball(6.5, 6, 5.5, 4.4, 'gMGGS');
  c.E(12, 8, 3, 2.6, 'o').ball(12, 8.2, 2.2, 2, 'gMGS');
  // A glint.
  c.S('w', 4, 3, 4, 4, 3, 4, 5, 4, 4, 5);
  return c.rows();
};

const curiosScoop = () => hand([
  '......wG.....',
  '.....wwwW....',
  '....wwwwWW...',
  '...GwGwwGWg..',
  '..GGGGwGGggg.',
  '..GGGGGGGMgg.',
  '.GGGGGGGGMMgg',
  '.GGGGGGGMMMgg',
  'GGGGGGGGMMggg',
  'GGGGGGGMMMggg',
]);

const curiosCandy = () => {
  const c = canvas(15, 12);
  // A pointed hill, striped on the slant like a stick of rock.
  c.P([[7, 0], [8, 0], [14, 11], [1, 11]], 'L');
  for (let y = 1; y <= 10; y++) for (let x = 1; x <= 13; x++) {
    if (c.get(x, y) === '.') continue;
    const stripe = (((x + y * 1.2) % 5) + 5) % 5 < 2.5;
    const shade = x > 7 + (y - 5) * 0.2;
    c.S(stripe ? (shade ? 'W' : 'w') : shade ? 'P' : 'L', x, y);
  }
  c.R(0, 11, 15, 11, '.');
  return c.rows();
};

const curiosReeds = () => hand([
  '.VT...TV.',
  'T..T.T..T',
  '.T.T.T.T.',
  '...T.T...',
  '...T.TT..',
  '..TT..T..',
  '..T...T..',
  '..u...u..',
], false);

const curiosBall = () => hand([
  '..dddc..',
  '.dGddcwc',
  'ddddGccb',
  'dwdccccb',
  'cccGcbwb',
  '.cbbbba.',
]);

const curiosCube = () => hand([
  '.eeeeee.',
  'eeeeeedb',
  'ddddddbb',
  'ccccccba',
  'ccccccba',
  'ccccccaa',
]);

const curiosButton = () => hand(['.BBQ.', 'BqQqQ', 'QQQQq', '.Qqq.'], false);
const curiosMarble = () => hand(['.Ff.', 'FwFf', 'fFfr', '.fr.'], false);
const curiosStarFlower = () => hand(['..w..', 'wwYww', '.w.w.'], false);
const curiosMushroom = () => hand(['.LP.', 'PGPv', '.Wx.'], false);

/**
 * curios (its grass is #c7b5e8, its sand #f6e4bc).
 * A place that is not quite real: lilac meadows, rose coloured rock. trees: a giant red spotted toadstool, a lollipop tree (a round swirl of colour on a stick), a clipped topiary spiral. rocks: two pink crystals or rose coloured boulders. peaks: two pointed pastel hills like scoops of ice cream or stripes of candy. reeds: curly teal reeds. bush: a round bush clipped like a ball with flowers, and a bush clipped like a cube. bits: a button, a marble, a tiny star flower, a mushroom.
 */
export const CURIOS_DECOR = {
  trees: [curiosToadstool, curiosLollipop, curiosTopiary],
  rocks: [curiosCrystals, curiosBoulder],
  peaks: [curiosScoop, curiosCandy],
  reeds: [curiosReeds],
  bush: [curiosBall, curiosCube],
  bits: [curiosButton, curiosMarble, curiosStarFlower, curiosMushroom],
};
