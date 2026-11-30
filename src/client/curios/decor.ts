import type { Sprite } from '../sprites.ts';

/*
 * What the ground of the five older worlds is dressed with: trees, rocks, peaks, reeds, bushes and small bits.
 * Drawn by scripts/art/decor.mjs: edit that and run scripts/art/all.mjs.
 */

const MIXED_TREES_1: Sprite = [
  '.....ooooo......',
  '....oeeeddoo....',
  '...oeeeddccco...',
  '..oeedddccbcco..',
  '.oeeeddccbddcbo.',
  '.oeeddccbddccbo.',
  'oedddccbbdccbbao',
  'odddccbdcccbbaao',
  '.occbddcccbbaao.',
  '.ocbdcccbbaaaao.',
  '..obbcbbbaaaao..',
  '...obaaaaaaao...',
  '....ooo21ooo....',
  '......o21o......',
  '......o21o......',
  '.....o1211o.....',
  '......oooo......',
];

const MIXED_TREES_2: Sprite = [
  '......oo......',
  '.....oeco.....',
  '.....odco.....',
  '....oedcbo....',
  '...oeddcbbo...',
  '..oeddccbbbo..',
  '...oobcbbao...',
  '...oddccbbo...',
  '..oeddccbbao..',
  '.oedddccbbbao.',
  '..oobccbbaao..',
  '..odddccbbbao.',
  '.oeddddccbbbao',
  'oedddddccbbaao',
  '.ooooa21aoooo.',
  '.....o21o.....',
  '....o1211o....',
  '.....oooo.....',
];

const MIXED_TREES_3: Sprite = [
  '.....oooo.....',
  '...ooeeddoo...',
  '..oeeedddcco..',
  '.oeeeeddddcco.',
  '.oeeedddddccco',
  'oeeeddddcdccco',
  'oeedddddcccbco',
  'oedddcddccccbo',
  'oeddddccdcccbo',
  '.oddcdcccccbbo',
  '.odcdcwWccbbo.',
  '..odcowWobbo..',
  '...ooow5ooo...',
  '.....owWo.....',
  '.....o5Wo.....',
  '.....owWo.....',
  '....oxwWxo....',
  '.....oooo.....',
];

const MIXED_ROCKS_1: Sprite = [
  '......oooo......',
  '....oodddcooo...',
  '...oddedccb77o..',
  '..o8dccbc77766o.',
  '.o888cb7777666o.',
  '.o8877777676665o',
  'o88777767666655o',
  'o87777676666555o',
  'o87766666655555o',
  '.o666665555555o.',
  '..oooooooooooo..',
];

const MIXED_ROCKS_2: Sprite = [
  '....oooo........',
  '...o8887o.......',
  '..o888777o......',
  '.o88877776o.....',
  '.o887777666ooo..',
  'o8877776666o87o.',
  'o8777766665o776o',
  'o877766665o8776o',
  'o77666655o87665o',
  '.o666555oo7665o.',
  '..ooooooo.oooo..',
];

const MIXED_PEAKS_1: Sprite = [
  '........o......',
  '.......owo.....',
  '......owwWo....',
  '.....owwwWWo...',
  '...oo7wwwW66o..',
  '..owo77w7666o..',
  '.oww77775w665o.',
  '.ow777775666oo.',
  'o7777777566655o',
  'o7777777756655o',
  'o7777777775655o',
  '.ooooooooooooo.',
];

const MIXED_PEAKS_2: Sprite = [
  '..........o....',
  '.........owo...',
  '....o...owwWo..',
  '...owo.owwwW6o.',
  '..owwWoo7wwW6o.',
  '.owwwW6o777666o',
  '.o7wwW66757666o',
  'o7777666656665o',
  'o7777666665655o',
  '.ooooooooooooo.',
];

const MIXED_REEDS_1: Sprite = [
  '..n......',
  '..n...n..',
  '..1.n.n..',
  '..b.n.1..',
  'd.b.1.b.d',
  '.db.b.bd.',
  '.db.b.bd.',
  '..b.b.b..',
];

const MIXED_BUSH_1: Sprite = [
  '..ooooo...',
  '.oeedRco..',
  'oeddcccbo.',
  'odRcccbbao',
  '.occRbRao.',
  '..obaaao..',
  '...oooo...',
];

const MIXED_BUSH_2: Sprite = [
  '..oo..oo..',
  '.oZYooZYo.',
  'oZYYcZYYbo',
  'ocYbbcYybo',
  'obcZYbbZYo',
  'obbYybaYyo',
  '.oabbaabo.',
  '..oooooo..',
];

const MIXED_BITS_1: Sprite = [
  'e.e.e',
  '.ece.',
  '.ccc.',
];

const MIXED_BITS_2: Sprite = [
  '.w.',
  'wYw',
  '.w.',
  '.c.',
];

const MIXED_BITS_3: Sprite = [
  '.87.',
  '8766',
  '.65.',
];

const MIXED_BITS_4: Sprite = [
  '.sR.',
  'RwRr',
  '.Wx.',
];

export const MIXED_DECOR = { trees: [MIXED_TREES_1, MIXED_TREES_2, MIXED_TREES_3], rocks: [MIXED_ROCKS_1, MIXED_ROCKS_2], peaks: [MIXED_PEAKS_1, MIXED_PEAKS_2], reeds: [MIXED_REEDS_1], bush: [MIXED_BUSH_1, MIXED_BUSH_2], bits: [MIXED_BITS_1, MIXED_BITS_2, MIXED_BITS_3, MIXED_BITS_4] } satisfies Record<string, readonly Sprite[]>;

const SHORE_TREES_1: Sprite = [
  '...oooo..oooo...',
  '..oeeddooddcco..',
  '.oeddddcdddccbo.',
  'oeddoccddccocbbo',
  'oddodccbbccbobbo',
  'ododdc3212cbbobo',
  '.oodcoo32oobboo.',
  '..oco.o21o.obo..',
  '...o..o32o..o...',
  '......o32o......',
  '......o21o......',
  '......o32o......',
  '......o32o......',
  '......o21o......',
  '......o32o......',
  '......o32o......',
  '.....o3221o.....',
  '......oooo......',
];

const SHORE_TREES_2: Sprite = [
  '....ooo...ooo...',
  '...oeddoooddco..',
  '..oeddddcdddcco.',
  '.oddoccddcccocbo',
  'oddodcbbbccbobbo',
  'ododdo2132cbbobo',
  '.oodo.o32oobbobo',
  '...o.o32o..oboo.',
  '....o32o....o...',
  '....o21o........',
  '....o32o........',
  '....o32o........',
  '.....o21o.......',
  '.....o32oo......',
  '.....o3221o.....',
  '......oooo......',
];

const SHORE_TREES_3: Sprite = [
  '.....oooooo.....',
  '...oodeedcboo...',
  '..oddcddcbdddo..',
  '.obcbeedbbdccbo.',
  '.oedcedccsRccco.',
  'oddcddccccccccbo',
  '.ocbdcbbdcacbbo.',
  '.obdccbdcccbbao.',
  '..ocbbaccbbbao..',
  '..oPoaabaaaoPo..',
  '..ovoo3322oovo..',
  '...o..o32o..o...',
  '......o32o......',
  '.....o2322o.....',
  '......oooo......',
];

const SHORE_ROCKS_1: Sprite = [
  '.....ooooo......',
  '...oowwwWWoo....',
  '..owwwwWWWWxo...',
  '.owwwWWWWWWxxo..',
  '.owwWWfWWWxxxxo.',
  'owwWfffffWxxxx6o',
  'owWWWfFfWxxxx66o',
  'oWWWfWxxfxxx666o',
  '.oxxxxxxx66666o.',
  '..oooooooooooo..',
];

const SHORE_ROCKS_2: Sprite = [
  '....oooooo......',
  '...owwwwWWoo....',
  '..owwwWWWWWxo...',
  '.owwWWWWWWWxxo..',
  '.owWWWWWWWxxxxo.',
  'owwWWxoooWWxxxo.',
  'owWWxo...oWxx6o.',
  'owWWxo...oWxx66o',
  'oWWxxo...oxxx66o',
  'oWxx6o...oxx666o',
  '.oooo.....ooooo.',
];

const SHORE_PEAKS_1: Sprite = [
  '......o.o......',
  '.....odoco.o...',
  '....odcdcbodo..',
  '....oSScb4ocbo.',
  '...oSSSS443cbo.',
  '..oSSSSS4433o..',
  '..oSSS4SS4433o.',
  '.oSSSSSSS44333o',
  '.oSS4SSSS44433o',
  'oSSSSS4SSS4433o',
  'oSSSSSSSS44433o',
  '.ooooooooooooo.',
];

const SHORE_PEAKS_2: Sprite = [
  '...ooooooo.....',
  '..oddddcddoo...',
  '.oddcddccbcco..',
  '.odS4c4S3bcbbo.',
  '.oSS44SS433b3o.',
  '.oSS4SSS4333o..',
  '.oS44444S333mo.',
  'oSSS4SSS44333mo',
  'oSS4SSSS44333mo',
  'oS44444SS4333mo',
  'oSSSSSSS443333o',
  '.ooooooooooooo.',
];

const SHORE_REEDS_1: Sprite = [
  '...4..4..',
  '..4e..e4.',
  '..e.e.e..',
  '.e..d.d.e',
  '.d.ed.de.',
  'e.d.d.d.e',
  '.dd.d.dd.',
  '..d.c.d..',
];

const SHORE_BUSH_1: Sprite = [
  '...oooo...',
  '..osddcoo.',
  '.osYRdccbo',
  'ocdRccscbo',
  'occccRYRbo',
  'obccbbrbao',
  '.obbbbaao.',
  '..oooooo..',
];

const SHORE_BUSH_2: Sprite = [
  '.o..o.o...',
  'oeooeodo..',
  'oedoeddco.',
  'oedeeddcdo',
  'oeddedccdo',
  'oddddcccbo',
  '.odccccbo.',
  '..oooooo..',
];

const SHORE_BITS_1: Sprite = [
  '.wGw.',
  'wGwGw',
  '.wGw.',
  '..g..',
];

const SHORE_BITS_2: Sprite = [
  '..3.',
  '4332',
  '.221',
];

const SHORE_BITS_3: Sprite = [
  '.JJ.',
  'JIIi',
];

const SHORE_BITS_4: Sprite = [
  'R...R',
  'RRsRR',
  '.RRR.',
  'R...R',
];

export const SHORE_DECOR = { trees: [SHORE_TREES_1, SHORE_TREES_2, SHORE_TREES_3], rocks: [SHORE_ROCKS_1, SHORE_ROCKS_2], peaks: [SHORE_PEAKS_1, SHORE_PEAKS_2], reeds: [SHORE_REEDS_1], bush: [SHORE_BUSH_1, SHORE_BUSH_2], bits: [SHORE_BITS_1, SHORE_BITS_2, SHORE_BITS_3, SHORE_BITS_4] } satisfies Record<string, readonly Sprite[]>;

const FARM_TREES_1: Sprite = [
  '.....oooooo.....',
  '...oodddddcoo...',
  '..oddeedddccco..',
  '.oddeeddsRcccbo.',
  '.odeedddRrccbbo.',
  'oddsRddccccsRbbo',
  'oddRrdccccbRrbbo',
  'odddddccsRcbbbbo',
  'ocdcccccRrbbbbao',
  '.occsRccbbbbbao.',
  '.occRrbbbbsRaao.',
  '..obbbbbbbRrao..',
  '...oooo21oooo...',
  '......o21o......',
  '.....o1211o.....',
  '......oooo......',
];

const FARM_TREES_2: Sprite = [
  '....oo....',
  '...odco...',
  '...odco...',
  '..oedcbo..',
  '..oedcbo..',
  '..oddcbo..',
  '.oeddcbbo.',
  '.oedccbbo.',
  '.oeddcbbo.',
  '.oddccbbao',
  'oeddccbbao',
  'oeddcdbbao',
  'oedccbbbao',
  '.oddccbbao',
  '.odccbbao.',
  '..oo21oo..',
  '...o21o...',
  '....oo....',
];

const FARM_TREES_3: Sprite = [
  '....o..o..o.....',
  '..ooeoodooco.o..',
  '.oeoedoddoccobo.',
  '.oeeeddddcccbbo.',
  'oeeeedddddccbbbo',
  'oeededddcdcccbbo',
  'oeeddeddcdccbcbo',
  '.oedddddcccbbbo.',
  '..odedcdcccbbo..',
  '...oo233221oo...',
  '.....o3221o.....',
  '.....o3221o.....',
  '.....o32N1o.....',
  '.....o3221o.....',
  '....o332211o....',
  '.....oooooo.....',
];

const FARM_ROCKS_1: Sprite = [
  '......oooo......',
  '.....oooooo.....',
  '....oo8877oo....',
  '...oo887766ooo..',
  '.oooo77766ooooo.',
  'ooo87oo66o7766oo',
  'oo8876oooo76655o',
  'o7776o8876o6555o',
  'o7666o7766o5555o',
  'od655o6655o555do',
  'ocooooo55oooooco',
  '.oooooooooooooo.',
];

const FARM_ROCKS_2: Sprite = [
  '.ooo.ooo.ooo....',
  'o887o887o887o...',
  'o776577657765o..',
  'o555555555555o..',
  'o8887588887587o.',
  'o77765777765776o',
  'o55555555555766o',
  'o87588887588665o',
  'o76577776577655o',
  '.oooooooooooooo.',
];

const FARM_PEAKS_1: Sprite = [
  '.....oooo......',
  '...ooddddooo...',
  '..oddeeedddco..',
  '.oddeeeddddcco.',
  '.odeeedddddccco',
  'oddeeddbbbdccco',
  'odddbbbaaabbcco',
  'odbbaaYYYYaabbo',
  'obaaYY4YY4YYaao',
  'oaYYY4YYY4YYYyo',
  'oYY4YYY4YYYyyyo',
  '.ooooooooooooo.',
];

const FARM_PEAKS_2: Sprite = [
  '.........ooo...',
  '...ooo..odddo..',
  '..odddoodeedco.',
  '.odeedddeeddcco',
  'odeeedcdeddccco',
  'odeeddcbdddccbo',
  'oddddcccbaaccbo',
  'odddccccbbcabbo',
  'odddccccbbbbabo',
  '.ooooooooooooo.',
];

const FARM_REEDS_1: Sprite = [
  '..b...b..',
  'b.bn.nb.b',
  'b.b.b.b.b',
  'bnb.b.bnb',
  '.bb.b.bb.',
  '.cbcbcbc.',
  '..bcbcb..',
  '..cbcbc..',
];

const FARM_BUSH_1: Sprite = [
  '..oooooo..',
  '.odedddco.',
  'odedddccbo',
  'odcdccwcbo',
  'ocwccbccbo',
  'occbcbbwao',
  'ocbbbbbaao',
  '.oooooooo.',
];

const FARM_BUSH_2: Sprite = [
  '...oo.o...',
  '..oddocoo.',
  '.oddPdccco',
  'oddvdcPcbo',
  'odcccvPbbo',
  'ocPcbbbvbo',
  '.ocbbbbao.',
  '..oooooo..',
];

const FARM_BITS_1: Sprite = [
  '.Y.',
  'YZY',
  '.Y.',
  '.c.',
];

const FARM_BITS_2: Sprite = [
  '.G.',
  'GwG',
  '.c.',
  'c.c',
];

const FARM_BITS_3: Sprite = [
  'Y.Y',
  '.Y.',
  'YYY',
  '.4.',
];

const FARM_BITS_4: Sprite = [
  '.W7.',
  'x766',
];

export const FARM_DECOR = { trees: [FARM_TREES_1, FARM_TREES_2, FARM_TREES_3], rocks: [FARM_ROCKS_1, FARM_ROCKS_2], peaks: [FARM_PEAKS_1, FARM_PEAKS_2], reeds: [FARM_REEDS_1], bush: [FARM_BUSH_1, FARM_BUSH_2], bits: [FARM_BITS_1, FARM_BITS_2, FARM_BITS_3, FARM_BITS_4] } satisfies Record<string, readonly Sprite[]>;

const RUINS_TREES_1: Sprite = [
  '....o.....',
  '...obo....',
  '...obbo...',
  '...ocbao..',
  '..ocbbao..',
  '..ocbbaao.',
  '..ocbbaao.',
  '.occbbaao.',
  '.ocbbbaao.',
  '.occbbaaao',
  'occcbbaaao',
  'occbbbaaao',
  '.ocbbbaaao',
  '.occbbaao.',
  '..ocbbaao.',
  '...o21oo..',
  '...o21o...',
  '....oo....',
];

const RUINS_TREES_2: Sprite = [
  '......oooo......',
  '...ooo77JJoooo..',
  '..o7777JJccJcco.',
  '.o77JJJJccbcccbo',
  'o7JJJcccbbbccbbo',
  'oJJJccbbbbcbbaao',
  '.occbbboobbbaaao',
  '..obbb2o.oaaaao.',
  '...ooo22o22ooo..',
  '.....o22222o....',
  '.....o3312o.....',
  '.....o3321o.....',
  '.....o3N21o.....',
  '.....o3N21o.....',
  '....oo3321oo....',
  '...o2o33ooo2o...',
];

const RUINS_TREES_3: Sprite = [
  '.....o.o.....',
  '....oWoxo....',
  '....oWxxo..o.',
  '....oWx6o.oxo',
  '....oWx6oox6o',
  '...ocWx6ox6o.',
  '..ocbcx66x6o.',
  '.ocdcbbx666o.',
  '.occbcbbx6o..',
  'ocdcbccbb6o..',
  'occbcdcbabo..',
  '.ocbccbcbao..',
  '.occbcbbabo..',
  '..ocbcWx6ao..',
  '..obcbWx6o...',
  '...obWWx66o..',
  '..ocWWxx665o.',
  '...oooooooo..',
];

const RUINS_ROCKS_1: Sprite = [
  '...oooooooo.....',
  '..owwwwwwwwo....',
  '.ow88888888ooo..',
  'o8888888877o87o.',
  'o8777777776o776o',
  'o8777777776o766o',
  'o8777777776o766o',
  'o7766666665o665o',
  '.oooooooooooooo.',
];

const RUINS_ROCKS_2: Sprite = [
  '...ooooooooooo.',
  '..o88888888855o',
  '.o8w8888888855o',
  'o8www866666655o',
  'o8w6w877777755o',
  'o8w6w855555555o',
  'o8www866666655o',
  '.o8w8555555555o',
  '..o85555555555o',
  '...ooooooooooo.',
];

const RUINS_PEAKS_1: Sprite = [
  '.......ooo.....',
  '......owwwo....',
  '.......ow8o....',
  '.......ow8o....',
  '.....o.ow8o....',
  '....oJoJw8Io...',
  '...oJJJJJIIio..',
  '..oJJJJIJIIiio.',
  '.oJJJJJIIIIiiio',
  '.oJJJIJJIIiiiio',
  'oJJJJJJIIIIiiio',
  '.ooooooooooooo.',
];

const RUINS_PEAKS_2: Sprite = [
  '....oo.........',
  '...o88o........',
  '...ow87oo......',
  '...ow8788o.oo..',
  '...ow87o87o87o.',
  '..oJw8788788Io.',
  '..oJJJJJIIIIio.',
  '.oJJJJIJIIIiio.',
  '.oJJJJJIIIiiiio',
  'oJJJIJJJIIiiiio',
  'oJJJJJJIIIiiiio',
  '.ooooooooooooo.',
];

const RUINS_REEDS_1: Sprite = [
  '.W...w...',
  'WW..ww.W.',
  '.x..Wx.WW',
  '.x..x...x',
  '.x..x..x.',
  '.4x.x.x4.',
  '..4.4.4..',
  '..4.3.4..',
];

const RUINS_BUSH_1: Sprite = [
  '..o..o..o.',
  '.o2ooboo2o',
  'o2b2o2c2o.',
  '.o2b2b22bo',
  'ob212c21o.',
  '.o21b212bo',
  '..o1221oo.',
  '...oooo...',
];

const RUINS_BUSH_2: Sprite = [
  '..ooooooo.',
  '.ocdc8887o',
  'ocdcbc887o',
  'odcbcb776o',
  'ocbc87776o',
  'obc877766o',
  'oc7776665o',
  '.oooooooo.',
];

const RUINS_BITS_1: Sprite = [
  '.smm',
  'sm..',
  'n...',
];

const RUINS_BITS_2: Sprite = [
  '4.4.4',
  '.434.',
  '.333.',
];

const RUINS_BITS_3: Sprite = [
  '.L.',
  'LYL',
  '.L.',
  '.b.',
];

const RUINS_BITS_4: Sprite = [
  'w8.',
  '876',
  '.65',
];

export const RUINS_DECOR = { trees: [RUINS_TREES_1, RUINS_TREES_2, RUINS_TREES_3], rocks: [RUINS_ROCKS_1, RUINS_ROCKS_2], peaks: [RUINS_PEAKS_1, RUINS_PEAKS_2], reeds: [RUINS_REEDS_1], bush: [RUINS_BUSH_1, RUINS_BUSH_2], bits: [RUINS_BITS_1, RUINS_BITS_2, RUINS_BITS_3, RUINS_BITS_4] } satisfies Record<string, readonly Sprite[]>;

const CURIOS_TREES_1: Sprite = [
  '.....oooooo.....',
  '...oossRRRRoo...',
  '..osswwRRRRRRo..',
  '.ossRwwRRRwwRro.',
  '.osRRRRRRRwwRro.',
  'osRRwwRRRRRRRrro',
  'osRRwwRRRwRRrrro',
  'oRRRRRRRRRRrrrro',
  '.oxxxWWWWxxxxxo.',
  '..oooowWWxoooo..',
  '.....owWWxo.....',
  '....oWWWWxxo....',
  '.....owWWxo.....',
  '.....owWWxo.....',
  '....owwWWxxo....',
  '....owWWWxxo....',
  '.....oooooo.....',
];

const CURIOS_TREES_2: Sprite = [
  '......oo......',
  '....oowwoo....',
  '...owwwwwwo...',
  '..owwGGGwWWo..',
  '.owGGGGGMWWWo.',
  '.oGGGGGMMMWWo.',
  'owGGGwWMMMWxgo',
  'owGGwWWMMWxxgo',
  '.oGGWWWWWxxxo.',
  '.oGMMWWWxxxgo.',
  '..oMMMWxxggo..',
  '...oMMggggo...',
  '....ooggoo....',
  '.....owxo.....',
  '.....owxo.....',
  '.....owxo.....',
  '.....owxo.....',
  '......oo......',
];

const CURIOS_TREES_3: Sprite = [
  '.....oo.....',
  '....oddo....',
  '....odco....',
  '...oeddbo...',
  '...oddcbbo..',
  '...ooabbao..',
  '..oeeddcoo..',
  '..oeddccbbo.',
  '...obccbbbao',
  '..ooooaabaao',
  '.oeeddccooo.',
  'oeeddcccbbo.',
  '.odddccbbbao',
  '..oocbbbaaao',
  '....o21oooo.',
  '....o21o....',
  '...o1211o...',
  '....oooo....',
];

const CURIOS_ROCKS_1: Sprite = [
  '.......oo.......',
  '......owGo......',
  '.....owGGMo.....',
  '...o.owGMMo.o...',
  '..owoowGMMooGo..',
  '.owGGowGMMoGMgo.',
  '.owGMowGMMoGMgo.',
  'owGGMowGMMoGMggo',
  'owGMMowGMMoMMggo',
  'owGMMgwGMMgMgggo',
  'oGGMMggGMggMgggo',
  '.oooooooooooooo.',
];

const CURIOS_ROCKS_2: Sprite = [
  '.....oooo.......',
  '...ooSSGGoo.....',
  '..oSwSGGGGGo....',
  '.oSwwwGGGGGMo...',
  '.oGGwGGGGGMMoo..',
  'oGGGGGGGMMMoooo.',
  '.oGGGGGMMMoSGGoo',
  '.oGGGMMMgoSGGMgo',
  '..oMMMggggGMMggo',
  '...ooggggooogoo.',
  '.....oooo..ooo..',
];

const CURIOS_PEAKS_1: Sprite = [
  '.......oo......',
  '......owGo.....',
  '.....owwwWo....',
  '....owwwwWWo...',
  '...oGwGwwGWgo..',
  '..oGGGGwGGgggo.',
  '..oGGGGGGGMggo.',
  '.oGGGGGGGGMMggo',
  '.oGGGGGGGMMMggo',
  'oGGGGGGGGMMgggo',
  'oGGGGGGGMMMgggo',
  '.ooooooooooooo.',
];

const CURIOS_PEAKS_2: Sprite = [
  '.....oLo......',
  '.....oPPo.....',
  '....oLPWWo....',
  '....oLWWPo....',
  '...oLwWPPPo...',
  '...owwLPWWo...',
  '..owwLLWWWPo..',
  '..owLLwWWPPo..',
  '.oLLLwwPPPWWo.',
  '.oLLwwLPPWWPo.',
  'oLwwwLLwWWPPWo',
  '.oooooooooooo.',
];

const CURIOS_REEDS_1: Sprite = [
  '.VT...TV.',
  'T..T.T..T',
  '.T.T.T.T.',
  '...T.T...',
  '...T.TT..',
  '..TT..T..',
  '..T...T..',
  '..u...u..',
];

const CURIOS_BUSH_1: Sprite = [
  '...oooo...',
  '..odddcoo.',
  '.odGddcwco',
  'oddddGccbo',
  'odwdccccbo',
  'occcGcbwbo',
  '.ocbbbbao.',
  '..oooooo..',
];

const CURIOS_BUSH_2: Sprite = [
  '..oooooo..',
  '.oeeeeeeo.',
  'oeeeeeedbo',
  'oddddddbbo',
  'occccccbao',
  'occccccbao',
  'occccccaao',
  '.oooooooo.',
];

const CURIOS_BITS_1: Sprite = [
  '.BBQ.',
  'BqQqQ',
  'QQQQq',
  '.Qqq.',
];

const CURIOS_BITS_2: Sprite = [
  '.Ff.',
  'FwFf',
  'fFfr',
  '.fr.',
];

const CURIOS_BITS_3: Sprite = [
  '..w..',
  'wwYww',
  '.w.w.',
];

const CURIOS_BITS_4: Sprite = [
  '.LP.',
  'PGPv',
  '.Wx.',
];

export const CURIOS_DECOR = { trees: [CURIOS_TREES_1, CURIOS_TREES_2, CURIOS_TREES_3], rocks: [CURIOS_ROCKS_1, CURIOS_ROCKS_2], peaks: [CURIOS_PEAKS_1, CURIOS_PEAKS_2], reeds: [CURIOS_REEDS_1], bush: [CURIOS_BUSH_1, CURIOS_BUSH_2], bits: [CURIOS_BITS_1, CURIOS_BITS_2, CURIOS_BITS_3, CURIOS_BITS_4] } satisfies Record<string, readonly Sprite[]>;
