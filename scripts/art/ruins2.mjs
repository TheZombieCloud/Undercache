// More old and strange things, and more things with no business on an island.
// One function per kind. Most are placed by hand as rows of letters (the fills and the dark
// lines inside a drawing: rows() adds the outline round it); draw.mjs says how the art looks.
// Look at them with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs ruins2
import { canvas } from './draw.mjs';

/** A canvas just big enough for these rows of letters and the outline round them. */
const art = (rows) => {
  for (const row of rows) if (row.length !== rows[0].length) throw new Error(`a row is ${row.length} wide, not ${rows[0].length}: ${row}`);
  return canvas(rows[0].length + 2, rows.length + 2).paste(rows, 1, 1);
};

export const RUINS2 = {
  urn: () => art([
    // the lip, and the neck between two handles
    '...FFFFFFf...',
    '....Ffffn....',
    '..FF.Ffn.fn..',
    '.F...Ffn...n.',
    '.F...Ffn...n.',
    '..f.NNNNN.n..',
    // the shoulders and the belly, a black band of ticks round it
    '..FFFFffffn..',
    '.FFFFFfffffn.',
    'FFFFFffffffnn',
    'NNNNNNNNNNNNN',
    'FNFFNffNffNnn',
    'NNNNNNNNNNNNN',
    '.FFfffffffnn.',
    '.Fffffffffnn.',
    '..Ffffffnnn..',
    '...fffffnn...',
    '....fffnn....',
    // the stem and the foot
    '.....Ffn.....',
    '....FFfnn....',
    '...FFfffnn...',
  ]).rows(),

  sarcophagus: () => art([
    // the striped headcloth round a face, a jewel on the brow
    '....BQQQq....',
    '...ZYYRYYy...',
    '..BQSSSSSQq..',
    '..ZYSoSoSYy..',
    '..BQSSSS4Qq..',
    '..ZYYSS4YYy..',
    '.BQQQYqYQQqq.',
    // the shoulders under a broad collar of blue and red
    'ZYYYYYqYYYYyy',
    'ZBQQQQQQQQQqy',
    'ZYsRRRRRRRryy',
    'ZYYBQQQQQqYyy',
    'ZYYYYZZZYYYyy',
    // the body narrowing to the feet: a column of signs, two straps
    '.ZYYYZyZYYyy.',
    '.ZQQQZZZQQqy.',
    '.ZYYYZyZYYyy.',
    '..ZYYZZZYyy..',
    '..ZRRZyZRry..',
    '..ZYYZZZYyy..',
    // the foot block
    '.ZYYYYYYYYyy.',
    '.YYYYyyyyyyy.',
  ]).rows(),

  altar: () => art([
    // a flame in a golden bowl
    '........F........',
    '.......FZF.......',
    '......fFZFf......',
    '......ZYYYy......',
    '.......Yyy.......',
    // the slab, a red cloth laid over it
    '888888sRRRr777776',
    '877777sRRRr666665',
    '.55555sRRRr55555.',
    // the block, the cloth hanging down its front with a gold sign and a gold hem
    '..8777sRYRr7665..',
    '..8777sYZYr7665..',
    '..8777sRYRr7665..',
    '..8777sRRRr6665..',
    '..8777YyYyY6665..',
    '..8776777666655..',
    // two steps, moss in the corner
    '.888777777766665.',
    '.877777777666655.',
    '88877777777666665',
    'cb777777766666555',
  ]).rows(),

  dolmen: () => art([
    // the capstone, tilted, dark underneath
    '.........8888776.',
    '....8888877777665',
    '.8888777777776665',
    '88777777777666655',
    '8777776666655555.',
    '.66655555.87665..',
    // two uprights, the taller on the right, moss at their feet
    '..88776...87665..',
    '..87776...87665..',
    '..87766...87765..',
    '..87765...87665..',
    '..87766...86665..',
    '..88766...87655..',
    '..87766...87665..',
    '.c87766...87665..',
    'cbc7765..c876655b',
  ]).rows(),

  swordstone: () => art([
    // the pommel, the red grip, the golden guard
    '........Z........',
    '.......ZYy.......',
    '.......sRr.......',
    '.......sRr.......',
    '.......sRr.......',
    '...ZZYYYYYYYyy...',
    '...Yy..w8J..yy...',
    // the blade
    '.......w8J.......',
    '.......w8J.......',
    '.......w8J.......',
    '.......w8J.......',
    '.......w8J.......',
    // the boulder, a slit where the blade goes in and a crack running down from it
    '.....887w8J76....',
    '...8887ooo77666..',
    '..88877757776665.',
    '.887777775766665.',
    '88777776756666655',
    '87777767666666555',
    'cb776666666655555',
    'bcb66666665555555',
  ]).rows(),

  shield: () => art([
    // a steel rim round a red field, a golden cross with a boss where it meets
    'JJJJJJJJJJJJJJI',
    'JsssssZYyssssrI',
    'JsRRRRZYyRRRRrI',
    'JsRRRRZYyRRRRrI',
    'JZZZZZZZZZZZZyI',
    'JYYYYYZwZYYYYyI',
    'JyyyyyyYyyyyyyI',
    'JsRRRRZYyRRRRrI',
    'JsRRRRZYyRRRrrI',
    'JsRRRRZYyRRRrrI',
    // the sides curve in to the point
    '.JsRRRZYyRRrrI.',
    '.JsRRRZYyRRrrI.',
    '..JsRRZYyRrrI..',
    '..IJsRZYyRrrI..',
    '...IJRZYyrrI...',
    '....IJZYyrI....',
    '.....IJYyI.....',
    // the point stuck in a mound of earth
    '...cmmIIinnb...',
    '.cmmmmmnnnnnnb.',
    'mmmmmnnnnnnnNNN',
  ]).rows(),

  catapult: () => art([
    // a boulder in the cup at the end of the arm
    '............877...',
    '...........87766..',
    '...........87665..',
    '..........N76655N.',
    '..........3222221.',
    // the arm, leaning on a post, a brace between them
    '...........43.....',
    '..........43.32...',
    '.........43..32...',
    '........43....32..',
    '.......432222232..',
    '......43.......32.',
    // a coil of rope at the foot of the arm
    '.xW..43........32.',
    '.Wx.43..........32',
    // the bed, on two wooden wheels with iron hubs
    '444444444444444443',
    '321111222222111121',
    '.133321....133321.',
    '.13Ji21....13Ji21.',
    '.12ii21....12ii21.',
    '.122221....122221.',
    '..1111......1111..',
  ]).rows(),

  brazier: () => art([
    // the fire: three tongues, white at the heart
    '.........f.......',
    '........ff.......',
    '........fFf......',
    '....f..fFFf......',
    '....ff.fFZFf..f..',
    '...fFffFZZFf.ff..',
    '...fFFfFZwZFffFf.',
    '..ffFZFFZwZFFFFf.',
    '..fFFZZFZwwZFZFf.',
    // glowing coals
    '.rrOrrOOrOOrrOrr.',
    // the iron bowl
    'JJJJJJJIIIIIIIiii',
    '.JIIIIIIIiiiiiiK.',
    '..IIIIIIiiiiiKK..',
    '...IIIIiiiiiKK...',
    '....IIiiiiiKK....',
    // three legs, braced with a ring
    '...II...i...KK...',
    '...II...i...KK...',
    '..IIiiiiiiiiiKK..',
    '..II....i....KK..',
    '.II.....i.....KK.',
    '.II.....i.....KK.',
  ]).rows(),

  dragonskull: () => art([
    // two great horns curving up and in
    '..4...........3..',
    '.S4...........32.',
    'S4.............32',
    'S4...wwwwwww...32',
    '443.wwwwwwwWW.322',
    '.443wwwwwwwWWx32.',
    '..43wwwwwwwWWx2..',
    // slanted eye sockets
    '...wwKKwwwKKWWx..',
    '...wwKKKwKKKWxx..',
    '...wwwKKwKKWWxx..',
    // the long snout, the hole of the nose
    '....wwwwwwwWWx...',
    '....wwwwKwwWWx...',
    '.....wwKKKWWx....',
    '.....wwwKwWWx....',
    '.....wwwwwWWx....',
    '.....wwwwwWWx....',
    // teeth, a fang at either end
    '.....w.w.w.W.....',
    '.....w.....W.....',
  ]).rows(),

  runestone: () => art([
    // a tall rough stone, lit from the left
    '.....877.....',
    '....88776....',
    '...8877766...',
    '..888777766..',
    // three runes cut down its face: an arrow, a diamond, a fork
    '..887u777665.',
    '.887uuu77665.',
    '.8877u777665.',
    '.8877u776665.',
    '.88777777665.',
    '.8877u777665.',
    '.887u7u76665.',
    '.8877u776665.',
    '.88777757665.',
    '.887u7u77665.',
    '.887uuu76665.',
    '.8877u776655.',
    '.8877u7766655',
    // its foot in the moss
    '.887777766555',
    'cb87777666555',
    'bcb7776665555',
  ]).rows(),

  hourglass: () => art([
    // the top plate, on two thin posts
    '4444444444443',
    '3333333333322',
    // the upper glass, half full of sand
    '3..VVVVVVV..2',
    '3.VwVVVVVVU.2',
    '3.VwVVVVVVU.2',
    '3.VYYYYYYyU.2',
    '3..VYYYYyU..2',
    '3...VYYyU...2',
    '3....VYU....2',
    // the neck, the sand running through
    '3.....Y.....2',
    '3.....Y.....2',
    // the lower glass, a heap at the bottom
    '3....VYU....2',
    '3...VVYVU...2',
    '3..VwVYVVU..2',
    '3.VwVVYVVVU.2',
    '3.VVVYYYVVU.2',
    '3.VVYYYYYyU.2',
    '3..YYYYYYy..2',
    // the bottom plate
    '4444444444443',
    '3222222222221',
  ]).rows(),

  gong: () => art([
    // the frame: a beam with turned-up ends on two posts
    '4...............3',
    '44444444444444433',
    '32222222222222211',
    // two cords
    '32....x...x....21',
    '32....x...x....21',
    // the bronze disc: a bright rim, a ring beaten into it, a boss in the middle
    '32....ZZZYY....21',
    '32...ZZYYYYy...21',
    '32..ZYYYYYYYy..21',
    '32.ZZYYyyyYYYy.21',
    '32.ZYYyZZYyYYy.21',
    '32.ZYYyZwYyYYy.21',
    '32.YYYyYYyyYyy.21',
    '32.YYYYyyyYYyy.21',
    '32..YYYYYYYyy..21',
    '32...YYYYyyy...21',
    '32....yyyyy....21',
    '32.............21',
    '32.............21',
    // the feet
    '432...........321',
    '3221.........3221',
  ]).rows(),

  ammonite: () => {
    const c = canvas(20, 20);
    // the slab of rock it lies on
    c.paste(['...8877777776666..', '.8887777777666665.', 'cb8777777666665555'], 1, 16);
    // the shell: a round of pale stone, lit from the top left
    const [cx, cy] = [9.5, 8.5];
    c.ball(cx, cy, 7.5, 7.5, 'sand');
    // a point on the coil `k` eighths of a turn round from the mouth (due south), `r` from the middle
    const at = (k, r = 7.5 - 0.45 * k) => [Math.round(cx - Math.sin((k * Math.PI) / 4) * r), Math.round(cy + Math.cos((k * Math.PI) / 4) * r)];
    // ribs across the last, widest whorl: each a step darker than the stone under it
    const darker = { S: '4', 4: '3', 3: '2' };
    for (const k of [3.6, 4.3, 5, 5.7, 6.4, 7.1]) for (let r = 8.6 - 0.45 * k; r <= 7.4; r += 0.5) { const [x, y] = at(k, r); c.S(darker[c.get(x, y)] ?? c.get(x, y), x, y); }
    // the groove between one whorl and the next, winding in to the middle, and the lip of the mouth
    for (let k = 2.5; k < 16; k += 0.25) c.L(...at(k), ...at(k + 0.25), '2');
    c.L(...at(8), ...at(0, 6.4), '2');
    return c.rows();
  },

  meteorite: () => art([
    // still burning where it split
    '.........f.......',
    '........fFf......',
    // a pitted black rock, cracks glowing through it
    '.....JJIfFOii....',
    '...JJJIIiOiiiii..',
    '..JJKKIiiOiiiKKi.',
    '..JIKKiiOFOiiKKi.',
    '.JIIIiiOiiiOiiiKK',
    '.IIIiiOOiiiiOiiKK',
    '.IIiiiOiiiKiiOiKK',
    '.IiiiiiiiKKiiiKKK',
    '.iiiKiiiiiiiiKKKK',
    // the rim of earth it threw up
    'mmiiiiiiiiiKKKKKn',
    'mmmniiiiiKKKKnnnN',
    'mmmmnmmnnnmnnnnNN',
    '.nnnnnnnnNNNNNNN.',
  ]).rows(),

  geyser: () => art([
    // the head of the spout, breaking into spray
    '.......www.......',
    '.....wwwwwwV.....',
    '..V.wwwwwwwwV.V..',
    '.VwVwwwwwwwwVVwV.',
    '.VVwwwwwwwwwVUVV.',
    '..VVwwwwwwwVUUV..',
    '.V..VwwwwwVUU..U.',
    '.U...VwwwVUU...U.',
    // the column of water
    '......VwwVU......',
    '......VwwVU......',
    '......VwwVU......',
    '......VwwVU......',
    '......VwwVU......',
    '.....VVwwVUU.....',
    // the vent: a mound of rock with a pool in it
    '...87VVwwVUU66...',
    '..887UVwwVUU665..',
    '.88777UUUUU66655.',
    '.8777777666666555',
    '88777776666655555',
    'cb777666666555555',
  ]).rows(),

  cave: () => art([
    // a crag, grass on its shoulder
    '......8877.......',
    '....cd887766.....',
    '...88887777666...',
    '..8888777777666..',
    '.888877777776666.',
    '.888777777776666.',
    // the mouth: black, two teeth of rock hanging in it, the far wall just lit
    '888777KKKKK766665',
    '88777KK6KK6K66655',
    '8777KKK5KKKKi6655',
    '8777KKKKKKKi56655',
    '8776KKKKKKKi56655',
    '8777KKKKKKKi56555',
    '8767KKKKKKKi56655',
    '8777KKKKKKKi56555',
    'c777KKKKKKKi56655',
    // earth trodden at the threshold
    'bc77NnKKKKnN55555',
  ]).rows(),

  mine: () => art([
    // the hillside
    '......88777......',
    '....8888777766...',
    '..88887777776665.',
    '.8887777777766665',
    // the lintel
    '88444444444444365',
    '87322222222222165',
    // two props, the dark between them, a heap of gold in a cart
    '87743KKKKKKK32665',
    '87743KKKKKKK32665',
    '87643KKKKKKK32655',
    '87743KKKKKKK32665',
    '87743KKZYyKK32665',
    '87743KZYYYyK32665',
    '87643JJJJJIi32655',
    '87743KIIIiiK32665',
    '87743KIIiiiK32665',
    '87743KIiiiiK32555',
    '87743KJiKJiK32665',
    'c7743KiiKiiK32655',
    // the rails
    'bc7432J222J232555',
  ]).rows(),

  idol: () => art([
    // a three-pointed crown, a jewel in the band
    '...Z..Z..Y...',
    '...ZYYRYYy...',
    // a broad face: wide ears, red eyes, bared teeth
    '..ZZYYYYYYy..',
    'ZYZNNYYYNNyYy',
    'ZyZNRYYYRNyyy',
    'yyZYYYZYYYyyy',
    '..ZYNwNwNYy..',
    '...YYYYYYy...',
    // a squat body, hands on its knees
    '.ZYYyYYYyYYy.',
    'ZYYyZYYYYyYYy',
    'ZYyZYYZYYYyYy',
    'ZYyZYYYYYyyYy',
    '.ZYYyyyyyYYy.',
    '.ZYYYYyYYYYy.',
    'ZYYYYYyYYYYYy',
    'yyyyyyyyyyyyy',
    // the stone pedestal
    '8888877777666',
    '.87777776665.',
    '.87777766665.',
    '.87767766655.',
    '8877777666655',
  ]).rows(),

  tablet: () => art([
    // two arched tablets cut from one stone, a corner broken off
    '..888.....77...',
    '.88877...7776..',
    // lines of writing down both
    '888777757777665',
    '887777757777665',
    '885555757555565',
    '887777757777665',
    '885557757555765',
    '887777757777665',
    '885555757555565',
    '887777757777665',
    '885575757557565',
    '887777757777665',
    '885555757555565',
    '887777757777655',
    '885557757555655',
    '887777757776655',
    '877777757766655',
    // moss at the foot
    'c77777757666555',
    'bcb7777576655cb',
  ]).rows(),

  pawprint: () => art([
    // four toes, each ending in a claw: hollows in the earth, dark under the near edge
    '.....N....N......',
    '....NNn..NNn.....',
    '....Nnnm.Nnnm....',
    '....Nnnm.Nnnm....',
    '.N..nnmm.nnmm.N..',
    'NNn..mm...mm.NNn.',
    'Nnnm.........Nnnm',
    'Nnnm.........Nnnm',
    // the pad
    'nnmm..NNNNN..nnmm',
    '.mm.NNNnnnnnn.mm.',
    '...NNnnnnnnnnm...',
    '...Nnnnnnnnnnm...',
    '...Nnnnnnnnnmm...',
    '...Nnnnnnnnnmm...',
    '...nnnnnnnnmmm...',
    '....nnmm.nmmm....',
    '.....mm...mm.....',
  ]).rows(),
};

export const CURIOS2 = {
  jukebox: () => art([
    // the arched top, a glowing tube round a lit window, a record standing in it
    '...sRRRRRr...',
    '.ssRRRRRRRRr.',
    'sRRZFFFFFFRRr',
    'sRFZZZZZZZFRr',
    'sRFZZZZZZZFRr',
    'sRFZZKKKZZFRr',
    'sRFZKKKKKYFRr',
    'sRFKKKRKKKFRr',
    // a chrome band with three buttons
    'sRfJJJJJJIfRr',
    'sRfJRJYJQIfRr',
    'sRfIIIIIIifRr',
    // the speaker grille
    'sRfYyYyYyYfRr',
    'sRfYyYyYyYfRr',
    'sRfYyYyYyYfRr',
    'sRfYyYyYyYfRr',
    'sRfYyYyYyYfRr',
    'sRfyyyyyyyfRr',
    // the base
    'sRRRRRRRRRRRr',
    'sRRRRRRRRRRrr',
    'rrrrrrrrrrrrr',
  ]).rows(),

  television: () => art([
    // rabbit ears
    '...J.........J...',
    '....J.......J....',
    '.....J.....J.....',
    '......J...J......',
    '.......JIi.......',
    // a wooden set: the screen in its dark surround, two dials, a red lamp, the speaker
    '44444444444444443',
    '43333333333333332',
    '43iiiiiiiiii33332',
    '43iVVVVUUUUi3JI32',
    '43iVwVUUUUUi3Ii32',
    '43iVVUUUUUUi3R332',
    '43iVUUUUUUUi3JI32',
    '43iUUUUUUUui3Ii32',
    '43iUUUUUUuui31132',
    '43iiiiiiiiii31132',
    '43333333333333322',
    '32222222222222221',
    // splayed legs
    '..32.........21..',
    '.32...........21.',
    '.32...........21.',
  ]).rows(),

  fridge: () => art([
    // the freezer door: a red badge, a steel handle
    '.wwwwwwwwWx.',
    'wwwwwwWWWWxx',
    'wRRwwwWWWJxx',
    'wwwwwwWWWIxx',
    'wwwwwwWWWIxx',
    'wwwwwwWWWWxx',
    'oooooooooooo',
    // the big door: its handle, a note under a magnet
    'wwwwwwWWWWxx',
    'wwwwwwWWWJxx',
    'wwwwwwWWWIxx',
    'wwRYwwWWWIxx',
    'wwYYwwWWWIxx',
    'wwwwwwWWWixx',
    'wwwwwwWWWWxx',
    'wwwwwwWWWWxx',
    'wwwwwwWWWWxx',
    'wwwwwwWWWWxx',
    'wwwwwWWWWxxx',
    'WWWWWWWxxxxx',
    // the feet
    '.ii......ii.',
  ]).rows(),

  trafficlight: () => art([
    // the head: red, amber and green, a hood jutting out over each
    '.IIIIIIK.',
    'IIisRRiKK',
    '.IiRRRiK.',
    '.IiRRriK.',
    '.IiiiiiK.',
    'IIiZFFiKK',
    '.IiFFFiK.',
    '.IiFFfiK.',
    '.IiiiiiK.',
    'IIieddiKK',
    '.IiddciK.',
    '.IidcciK.',
    '.IiiiiiK.',
    '.iiiiiKK.',
    // the pole and its foot
    '...IJi...',
    '...IJi...',
    '...IJi...',
    '...IJi...',
    '...IJi...',
    '..IIJii..',
    '.IIJJiii.',
  ]).rows(),

  vending: () => art([
    // a red sign across the top
    'BBBBBBBBBBBBBq',
    'BsRRRRRRRRRrQq',
    'BRRwwRRwwRRrQq',
    'BQQQQQQQQQQQQq',
    // three shelves of cans behind glass; the coin slot and a button beside them
    'BQVVVVVVVVQiiq',
    'BQsRVZYVdcQiJq',
    'BQRrVYyVcbQiiq',
    'BQiiiiiiiiQiiq',
    'BQwwVFfVLPQiYq',
    'BQWxVffVPvQiiq',
    'BQiiiiiiiiQQQq',
    'BQdcVsRVZYQQQq',
    'BQcbVRrVYyQQQq',
    'BQiiiiiiiiQQQq',
    'BQQQQQQQQQQQQq',
    // the tray the cans fall into
    'BQKKKKKKKKQQqq',
    'BQKiiiiiiKQQqq',
    'BQQQQQQQQQQQqq',
    'BQQQQQQQQQQqqq',
    'qqqqqqqqqqqqqq',
    'ii..........ii',
  ]).rows(),

  arcade: () => art([
    // the lit sign
    '.LLLLLLLLLLv.',
    'LYYYYYYYYYYyv',
    'LYRRYRRYRRYyv',
    '.PvvvvvvvvvK.',
    // the screen: a green invader
    '.PKKKKKKKKKv.',
    '.PKqqqqqqqKv.',
    '.PKqqdddqqKv.',
    '.PKqdKdKdqKv.',
    '.PKqdddddqKv.',
    '.PKqdqdqdqKv.',
    '.PKRKKKKKKKv.',
    // the shelf of controls: a red stick, two buttons
    'LLLLLLLYLwLLv',
    'PPPPPPPPPPPPv',
    '.vvvvvvvvvvK.',
    // the coin door
    '.PPPPPPPPPPv.',
    '.PPPKKKKKPPv.',
    '.PPPKYKYKPPv.',
    '.PPPKKKKKPPv.',
    '.PPPPPPPPPvv.',
    '.PPPPPPPPPvv.',
    'vvvvvvvvvvvvK',
  ]).rows(),

  typewriter: () => art([
    // a sheet of paper, half typed
    '.....wwwwwwwW....',
    '.....wxxxxxwW....',
    '.....wwwwwwwW....',
    '.....wxxxxwwW....',
    'J....wwwwwwwW....',
    '.J...wxxxwwwW....',
    // the roller, a knob at either end and the return lever up on the left
    'iJJJJwwwwwwwWJJIi',
    'iIIIIIIIIIIIIIIii',
    // the type bars in their well, a red spool either side
    '..IIIIIIIIIIIIi..',
    '..IiKKKKKKKKKiK..',
    '..IiRKJKJKJKRiK..',
    // rows of round keys and the space bar
    '.IIiiiiiiiiiiiiK.',
    '.IiwwiwwiwwiwwiK.',
    '.IiiiiiiiiiiiiiK.',
    'IIwwiwwiwwiwwiwwK',
    'IiiiiiiiiiiiiiiiK',
    'IiwiwwwwwwwwwiwiK',
    'IiiiiiiiiiiiiiiKK',
    'iiiiiiiiiiiiiKKKK',
  ]).rows(),

  key: () => art([
    // the bow: a thick ring you can see through
    '...ZZZYY...',
    '.ZZYYYYYYy.',
    'ZZYYYYYYYYy',
    'ZYYY...YYyy',
    'ZYY.....Yyy',
    'ZYY.....Yyy',
    'YYYY...Yyyy',
    'YYYYYYYYyyy',
    '.YYYYYyyyy.',
    '...YYYyy...',
    // two collars on the shank
    '..ZZYYYyy..',
    '....ZYy....',
    '...ZYYYy...',
    '....ZYy....',
    '....ZYy....',
    // the bit: two teeth
    '....ZYyYYy.',
    '....ZYyYYy.',
    '....ZYyy...',
    '....ZYyYYy.',
    '....ZYyYyy.',
  ]).rows(),

  dice: () => art([
    // the top face: one red pip
    '....wwwwwwwwwwwW',
    '...wwwwwRRwwwwWx',
    '..wwwwwRRwwwwWxx',
    '.wwwwwwwwwwwWxxx',
    // the front face shows five, the side in shade shows two
    'wwwwwwwwwwwWxxox',
    'wooWWWWWWooWxxox',
    'wooWWWWWWooWxxxx',
    'wWWWWWWWWWWWxxxx',
    'wWWWWWWWWWWWxxxx',
    'wWWWWooWWWWWxxxx',
    'wWWWWooWWWWWxoxx',
    'wWWWWWWWWWWWxoxx',
    'wWWWWWWWWWWWxxx.',
    'wooWWWWWWooWxx..',
    'wooWWWWWWooWx...',
    'xxxxxxxxxxxx....',
  ]).rows(),

  rook: () => art([
    // the battlements
    '.www.www.wWx.',
    '.wwW.wwW.wWx.',
    '.wwwwwwwwWWx.',
    '.wwwwwwwWWWx.',
    '.WWWWWWWWWxx.',
    '..xxxxxxxxx..',
    // the round tower
    '...wwwWWxx...',
    '...wwwWWxx...',
    '...wwwWWxx...',
    '...wwwWWxx...',
    '...wwwWWxx...',
    '...wwwWWxx...',
    '..wwwwWWWxx..',
    '..wwwwWWWxx..',
    '..xxxxxxxxx..',
    // the foot: two rings
    '.wwwwwwWWWxx.',
    '.WWWWWWWWxxx.',
    'wwwwwwwwWWWxx',
    'wwwwwwwWWWxxx',
    'WWWWWWxxxxxxx',
  ]).rows(),

  tophat: () => art([
    // the crown: wider at the top, a streak of shine down the silk
    '....IIIIIIIii....',
    '...JIIIIIIiiiK...',
    '...JIiiiiiiiKK...',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    '....JIiiiiiKK....',
    // a red band
    '....sRRRRRRrr....',
    '....sRRRRRrrr....',
    // the brim, curled up at the sides
    '.I..JIiiiiiKK..K.',
    'IIIIIIIiiiiiiiKKK',
    'IiiiiiiiiiiiKKKKK',
    '.KKKKKKKKKKKKKKK.',
  ]).rows(),

  bed: () => art([
    // the headboard, a plump pillow against it
    '.4................',
    '443...............',
    '432...............',
    '432...............',
    '432.www...........',
    '432wwwwW.BBBBBB.4.',
    // the sheet turned down over a blue blanket; the footboard
    '432wwwWxwBQQQQQ443',
    '432WWWxxwQQQBQQ432',
    '432wwwwwwQQQQQq432',
    '432WWWWWWQQBQQq432',
    '432xxxxxxqqqqqq432',
    // the frame and the legs
    '433333333333333332',
    '322222222222222221',
    '32..............21',
    '32..............21',
  ]).rows(),

  // (left as it was: not in the game)
  wardrobe: () => canvas(18, 22).R(3, 2, 14, 20, '2').R(3, 2, 14, 3, '3').R(4, 5, 8, 18, '3').R(9, 5, 13, 18, '3').S('Y', 8, 12, 9, 12).R(3, 20, 4, 21, '1').R(13, 20, 14, 21, '1').S('4', 5, 6, 10, 6).rows(),

  mirror: () => art([
    // a crest on a gilded oval frame
    '.....ZYy.....',
    '...ZZYYYYy...',
    '..ZZYYYYYYy..',
    // the glass: bright at the top left, two streaks of light across it
    '.ZZYCCCVVYYy.',
    'ZZYCCwCVVVYyy',
    'ZYCCwCVVVVVYy',
    'ZYCwCVVVVVUYy',
    'ZYwCVVVVVUUYy',
    'ZYCVVVVwVUUYy',
    'ZYVVVVwVUUUYy',
    'ZYVVVwVUUUUYy',
    'ZYVVVVUUUUuYy',
    'YYVVUUUUUuuyy',
    'YYyVUUUUuuyyy',
    '.YYyUUUuuyyy.',
    '..YYyyyyyyy..',
    '...yyyyyyy...',
    // the stem and the foot
    '.....YYy.....',
    '.....YYy.....',
    '..ZYYYYYYyy..',
    '.ZYYYYYYYYyy.',
  ]).rows(),

  carousel: () => art([
    // the twisted brass pole; the horse's head, pink mane flying
    '........Z.........',
    '........Y...w.....',
    '........y.Gwww....',
    '........YGGwwww...',
    '........yGGwwoww..',
    '........YGgwwwYwww',
    '........yGgwww.wW.',
    // the body under a red saddle, the tail streaming behind
    '...wwsRRYRwwww....',
    '.GGwwRRRyRrwwww...',
    'GG.wwwYYYYwwwwW...',
    'Gg.wwwwwywwwwWW...',
    'g..wwWxxYxxxWwww..',
    // the legs at a gallop, golden hooves
    '..ww.wW.y...ww.ww.',
    '.ww..wW.Y...ww..ww',
    '.wW..wW.y..ww...yy',
    '.yy..wW.Y..ww.....',
    '.....yy.y..yy.....',
    '........Y.........',
    '........y.........',
    // the platform
    '..ZYYYYYYYYYYYyy..',
    '..sRRRRRRRRRRRRr..',
    '..RRRRRRRRRRRrrr..',
  ]).rows(),

  globe: () => art([
    // the brass arm that holds it, from pole to pole
    '.......ZYy.....',
    // the ball: sea and two green lands, lit from the top left
    '....VVVUU.Yy...',
    '..VddVVVUUU.y..',
    '.VdddcVVUUUU.y.',
    '.VddccVUUUUU.y.',
    'VVdccVUUcccUu.y',
    'VVVcVUUccccuu.y',
    'VVUUUUcccbUuu.y',
    'UUUUUUccbbUuu.y',
    'UUUUUUUcbbuuu.y',
    '.UUUUUUUbuuu.y.',
    '.UUUUUuuuuuu.y.',
    '..UUuuuuuuu.y..',
    '....uuuuu.yy...',
    '......YYyy.....',
    // the stem and a turned wooden foot
    '.......Yy......',
    '.......Yy......',
    '....4433322....',
    '..44333332222..',
    '..33322222211..',
  ]).rows(),

  gumball: () => art([
    // the cap, and a glass ball full of gumballs
    '.....sRr.....',
    '....CCCCV....',
    '...CwCCCVV...',
    '..CwCCCCVVV..',
    '.CRRYYQQccVU.',
    '.CRRYYQQccVU.',
    '.CYGGccRRQQU.',
    '.VYGGccRRQQU.',
    '.VQQffRRccGU.',
    '..QQffRRccG..',
    '...GGYYQQU...',
    '....UUUUu....',
    // a chrome collar, the red body: the coin plate with its knob, the chute
    '...JJJJJII...',
    '..sRRRRRRRr..',
    '..sRJJJJIRr..',
    '..sRJIiIIRr..',
    '..sRJJIIIRr..',
    '..sRRKKKRRr..',
    '..sRRKiKRrr..',
    // the foot
    '.sRRRRRRRRrr.',
    '.RRRRRRRrrrr.',
  ]).rows(),

  lavalamp: () => art([
    // the cap
    '....JIi....',
    '...JJIIi...',
    '...JIIii...',
    // the glass: purple, pink wax rising and falling in it
    '...LPPPv...',
    '...LPGPv...',
    '..LPPGPPv..',
    '..LPPPPPv..',
    '.LPPGGPPPv.',
    '.LPGGGMPPv.',
    '.LPGGMMPPv.',
    '.LPPMMPPPv.',
    '.LPPPPGGPv.',
    '.LPGGGGMPv.',
    '.LGGGGMMMv.',
    // the metal base: waisted, then flaring to the ground
    '.JJJJIIIIi.',
    '..JJIIIii..',
    '...JIIii...',
    '..JJIIIii..',
    '.JJIIIIiii.',
    'JJJIIIIiiii',
  ]).rows(),

  magnet: () => art([
    // a red horseshoe, dark on its underside
    '....sssRRRR....',
    '..sssRRRRRRRr..',
    '.ssRRRRRRRRRRr.',
    'ssRRRrrrrrRRRRr',
    'sRRRr.....sRRRr',
    'sRRr.......sRRr',
    'sRRr.......sRRr',
    'sRRr.......sRRr',
    'sRRr.......sRRr',
    'sRRr.......sRRr',
    'sRRr.......sRRr',
    'sRRr.......sRRr',
    // bare steel at the two poles
    'oooo.......oooo',
    '8877.......8776',
    '8777.......8766',
    '8776.......7766',
    '7766.......7665',
  ]).rows(),

  duckie: () => art([
    // the head: a black eye, an orange bill
    '.........ZZYY....',
    '........ZZYYYY...',
    '.......ZZwYYYYy..',
    '.......ZYYYYoYyFf',
    '.......YYYYYYYyff',
    // the body, tail cocked, a wing pressed into its side
    'Z......YYYYYYyy..',
    'ZZ....ZZYYYYYyy..',
    'ZYYZZZZYYYYYYyy..',
    'ZYYYYYYYYYYYYYyy.',
    '.YYYZZZZZYYYYYyy.',
    '.YYyYYYYYYyYYYyy.',
    '.YYYyyyyyyYYYyyy.',
    '..YYYYYYYYYYyyy..',
    // the puddle it sits in
    '.UUyyyyyyyyyyyUU.',
    '..UVVUUUUUUUUUu..',
  ]).rows(),

  cake: () => art([
    // one lit candle, a cherry either side
    '.......F.......',
    '.......Z.......',
    '.......w.......',
    '.......R.......',
    '...sR..w..sR...',
    // the top tier: pink sponge, white icing running down
    '...wwwwwwwWW...',
    '...wGwwGGwgg...',
    '...GGwGGGGgg...',
    '...GGGGGGGgg...',
    '...GGGGGGGgg...',
    '...GGGGGGggg...',
    // the bottom tier, a ribbon round it
    '.wwwwwwwwwwwWW.',
    '.wGwwGGwGGwWgg.',
    '.GGwGGGwGGGggg.',
    '.GGGGGGGGGGggg.',
    '.MMMMMMMMMMggg.',
    '.GGGGGGGGGGggg.',
    '.GGGGGGGGGgggg.',
    // the plate on its stand
    '888888877777766',
    '.....87766.....',
    '...887777666...',
  ]).rows(),

  gift: () => art([
    // the bow: two loops, a knot, two tails
    '..ZZ.......YY..',
    '.ZYYY.....YYYy.',
    '.ZYYYYZYyYYYYy.',
    '..YYyyZYyyYYy..',
    '....yYZYyYy....',
    // the lid
    'sssssyZYyyssssr',
    'sRRRRRZYyRRRRRr',
    'rrrrrrZYyrrrrrr',
    // the box, ribbon up it and round it
    '.sRRRRZYyRRRRr.',
    '.sRRRRZYyRRRRr.',
    '.sRRRRZYyRRRRr.',
    '.sRRRRZYyRRRRr.',
    '.ZZZZZZZZYYYYy.',
    '.YYYYYYYYyyyyy.',
    '.sRRRRZYyRRRRr.',
    '.sRRRRZYyRRRrr.',
    '.sRRRRZYyRRrrr.',
    '.rrrrryYyrrrrr.',
  ]).rows(),

  easel: () => art([
    // the block where the legs meet
    '......434......',
    '......323......',
    // the canvas: a sun over green hills and the sea
    'wwwwwwwwwwwwwWx',
    'wVVVVVVVVVVVVVx',
    'wVVVVVVVVVYYVVx',
    'wVVVdVVVVVYYVVx',
    'wVVddcVVVVVVVVx',
    'wVdddccVVVdVVVx',
    'wddddcccVddcVVx',
    'wdddccccdddccVx',
    'wUUUUUUUUUUUUUx',
    'wUVVUUUUUVVUUUx',
    'xxxxxxxxxxxxxxx',
    // the ledge it rests on
    '444444444444443',
    // three legs, the back one in shade
    '..32...1...32..',
    '..32...1...32..',
    '.32....1....32.',
    '.32....1....32.',
    '.32....1....32.',
    '32.....1.....32',
    '32.....1.....32',
  ]).rows(),

  drum: () => art([
    // two sticks crossed on the skin
    '.S...........S.',
    '..4.........3..',
    '...4.......3...',
    '....4.....3....',
    '.....4...3.....',
    '......4.3......',
    // the skin inside its golden hoop
    '...Zwww3wwwy...',
    '.Zwwww3w4wwwWy.',
    'Zwwww3www4wWWxy',
    'ZYYYYYYYYYYYYyy',
    // the red shell, white cord laced up and down it
    'swRRRwRRRwrrrxr',
    'swRRRwRRRwrrrxr',
    'sRwRwRwRwRxrxrr',
    'sRwRwRwRwRxrxrr',
    'sRwRwRwRwRxrxrr',
    'sRRwRRRwRRrxrrr',
    'sRRwRRRwRRrxrrr',
    // the bottom hoop
    'ZYYYYYYYYYYYYyy',
    '.YYYYYYYYYyyyy.',
  ]).rows(),

  harp: () => art([
    // the crown of the pillar, and the neck dipping across to the top of the soundbox
    'ZYy.........ZYy',
    'ZYyZYY.....ZYYy',
    'ZYyYYYYYYYYYYyy',
    'ZYy.wyyyyyyZYy.',
    // the strings, shorter and shorter, down to the slanting soundbox
    'ZYy.w.w.w.wZYy.',
    'ZYy.w.w.w.ZYy..',
    'ZYy.w.w.w.ZYy..',
    'ZYy.w.w.wZYy...',
    'ZYy.w.w.wZYy...',
    'ZYy.w.w.ZYy....',
    'ZYy.w.w.ZYy....',
    'ZYy.w.wZYy.....',
    'ZYy.w.wZYy.....',
    'ZYy.w.ZYy......',
    'ZYy.w.ZYy......',
    'ZYy.wZYy.......',
    'ZYy.wZYy.......',
    'ZYy.ZYy........',
    'ZYyZYy.........',
    // the foot
    'ZYYYYYy........',
    'YYYYYYyy.......',
  ]).rows(),
};
