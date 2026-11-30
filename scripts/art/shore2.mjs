// More things for the shore: drawn here, written to src/client/curios/shore2.ts by all.mjs.
// draw.mjs says how the game's art looks.
// Look at them with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs shore2
//
// Every one is lit from the top left and stands on its last row. The birds and the seal are
// seen from the side: the gull, the seal and the penguin look east, the flamingo and the
// parrot look west.
import { canvas } from './draw.mjs';

/**
 * A drawing placed by hand: rows of palette letters, fills only (rows() adds the outline; an
 * 'o' inside a row is a line drawn on purpose). It lands on a canvas with room round it, so
 * the shading helpers can still be used on top.
 */
const art = (...rows) => canvas(25, 26).paste(rows, 3, 2);

/** How brightly a round form is lit at nx, ny (-1 to 1 across it), from the top left: 0 to 1. */
const lit = (nx, ny) => Math.max(0, Math.min(0.999, 0.5 - (nx * 0.55 + ny * 0.7) * 0.62 - (nx * nx + ny * ny) * 0.12));

export const SHORE2 = {
  /** A coconut palm: a leaning ringed trunk under a crown of drooping fronds. */
  palm: () =>
    art(
      '....dddd..cccc...', // the fronds arch out from the crown
      '..ddeeeedcdcccbb.',
      '.deeddddecccbbbbb',
      'dee.dd.deccb.cbbb',
      'de..d.ddcccbb..bb',
      'd..dd.dc21cbb...b', // coconuts under the crown
      'd..d..c2121.bb..a',
      '...d..c.32..ab...',
      '...c....32...a...',
      '........432......', // the trunk, ringed
      '........32.......',
      '........32.......',
      '.......432.......',
      '.......32........',
      '.......32........',
      '......432........',
      '......322........',
      '......3221.......',
      '.....43221.......',
      '....4332211......', // the foot of the trunk spreads
    ).rows(),

  /** A bottle washed up with a letter in it, corked, standing in the sand. */
  bottle: () =>
    art(
      '......32.....', // the cork
      '......32.....',
      '.....VUUu....', // the lip
      '......VUu....', // the neck
      '......VUu....',
      '......VUu....',
      '.....VUUUu...', // the shoulders
      '....VVUUUUu..',
      '...VVUWWWUUu.', // the rolled letter inside
      '...VUWWRWxUu.', // its red ribbon
      '...VUWWRWxUu.',
      '...VUWWWWxUu.',
      '...VUUWWxUUu.',
      '...VUUUUUUUu.',
      '...VUUUUUUuu.',
      '..SVUUUUUUuu4', // the sand heaped round its foot
      '.SSSSUUUuu444',
      'SSSS4SS444443',
      'S4SSS44444433',
    ).rows(),

  /** An orange starfish, lying flat, with a row of pale bumps down each arm. */
  starfish: () => {
    const c = canvas(25, 26);
    // the five arms
    c.star(12, 14, 8.4, 3.6, 5, 'f');
    // light on the upper edges, shade on the lower
    c.bevel('f', 'F', 'R');
    // bumps down each arm
    for (let k = 0; k < 5; k++) {
      const a = (k * 2 * Math.PI) / 5 - Math.PI / 2;
      for (const r of [2.6, 4.6, 6.4]) c.S('Z', Math.round(12 + Math.cos(a) * r), Math.round(14 + Math.sin(a) * r));
    }
    c.S('Z', 12, 14);
    return c.rows();
  },

  /** A pink conch shell. */
  conch: () => {
    const c = canvas(25, 26);
    c.E(11, 17, 7, 4.5, 'G').E(9, 18, 4, 2.2, 'w').E(14, 15, 3, 2.5, 'g', ['G']).P([[15, 13], [19, 11], [16, 16]], 'G').S('g', 17, 13, 12, 14, 10, 15).S('W', 8, 19, 10, 19);
    return c.rows();
  },

  /** A surfboard stood on end in the sand: sea blue, a red and white band across it. */
  surfboard: () => {
    const c = canvas(25, 26);
    // the board: a long leaf, leaning a little, lit down its left side
    for (let y = 3; y <= 21; y++) {
      const t = (y - 3) / 19;
      const half = Math.min(4, 4.4 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.6);
      const mid = 12.5 - (y - 12) * 0.12;
      for (let x = Math.round(mid - half); x <= Math.round(mid + half - 1); x++) {
        const u = (x - (mid - half)) / (2 * half);
        c.S(u < 0.22 ? 'V' : u > 0.75 ? 'u' : 'U', x, y);
      }
    }
    // the band across it
    c.R(6, 9, 18, 10, 'w', ['V', 'U', 'u']).R(6, 11, 18, 12, 'R', ['V', 'U', 'u']).R(15, 11, 18, 12, 'r', ['R']);
    // the stringer down the middle
    c.L(12, 4, 11, 20, 'V', 1, ['U']);
    // the sand it stands in
    c.E(12, 22, 5.5, 1.6, 'S').R(9, 22, 16, 22, '4', ['S']);
    return c.rows();
  },

  /** A folding deckchair seen from the side: a striped sling in a crossed wooden frame. */
  deckchair: () => {
    const c = canvas(25, 26);
    // the prop behind
    c.L(8, 9, 6, 20, '2');
    // the frame that runs from the head rail down to the front foot
    c.L(5, 4, 17, 22, '3', 2);
    // the frame that runs from the back foot up to the knee rail
    c.L(4, 22, 19, 12, '2', 2);
    // the sling, striped red and white, sagging between the two rails
    for (let k = 0; k <= 30; k++) {
      const t = k / 30;
      const x = 5 + t * 14 + Math.sin(Math.PI * t) * 1.5;
      const y = 3 + t * 8 + Math.sin(Math.PI * t) * 4.5;
      c.R(Math.round(x), Math.round(y), Math.round(x) + 1, Math.round(y) + 1, Math.floor(k / 4) % 2 ? 'w' : 'R');
    }
    return c.rows();
  },

  /** A lobster pot: a half barrel of laths and net on a board, the way in at its end. */
  lobsterpot: () => {
    const c = canvas(25, 26);
    // the side: laths running back from the end, over hoops
    for (let y = 9; y <= 20; y++) {
      const half = Math.sqrt(Math.max(0, 1 - ((y - 20) / 12) ** 2)) * 6;
      c.R(9, y, Math.round(14 + half), y, y % 3 === 0 ? '1' : y < 13 ? '4' : '3');
    }
    c.L(15, 9, 15, 20, '2').L(18, 10, 18, 20, '2');
    // the end: a hoop with a net across it and the way in at its middle
    c.E(9, 20, 6, 11.5, '2').E(9, 20, 4.6, 10, 'x').R(3, 21, 20, 25, '.');
    for (let y = 10; y <= 20; y++) for (let x = 4; x <= 14; x++) if ((x + y) % 3 === 0 && c.get(x, y) === 'x') c.S('3', x, y);
    c.E(9, 16, 2, 2.4, 'K');
    // the board it is built on
    c.R(3, 21, 20, 22, '2').R(3, 21, 20, 21, '3');
    return c.rows();
  },

  /** A ship's wheel on its stand: eight spokes with turned handles, a brass boss. */
  wheel: () => {
    const c = canvas(25, 26);
    const [cx, cy] = [12, 11];
    // the stand behind it
    c.cyl(10, 12, 14, 22, 'wood').R(8, 21, 16, 22, '2').R(8, 21, 12, 21, '3');
    // eight spokes, running out past the rim as handles
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      c.L(cx, cy, Math.round(cx + Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 8), k >= 3 && k <= 6 ? '4' : '3');
    }
    // the rim, lit from the top left
    for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d >= 4.4 && d <= 6.5) c.S('1234'[Math.floor(lit((x - cx) / 6.5, (y - cy) / 6.5) * 4)], x, y);
    }
    // the brass boss
    c.E(cx, cy, 1.6, 1.6, 'Y').S('Z', cx - 1, cy - 1).S('y', cx + 1, cy + 1);
    return c.rows();
  },

  /** A life ring hung on a post: red and white quarters. */
  lifering: () => {
    const c = canvas(25, 26);
    const [cx, cy] = [12, 10];
    // the post it hangs on
    c.cyl(11, 2, 13, 22, 'wood').R(9, 21, 15, 22, '2').R(9, 21, 12, 21, '3');
    // the ring, quartered
    for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < 3.2 || d > 7.6) continue;
      const red = Math.abs(x - cx) > Math.abs(y - cy) * 2.2 || Math.abs(y - cy) > Math.abs(x - cx) * 2.2;
      c.S((red ? 'rRs' : 'xWw')[Math.floor(lit((x - cx) / 7.6, (y - cy) / 7.6) * 3)], x, y);
    }
    return c.rows();
  },

  /** A wooden crate: a frame of boards round a panel of planks, with a cross brace. */
  crate: () => {
    const c = canvas(25, 26);
    // the lid, seen from above
    c.R(4, 7, 19, 9, '4').S('3', 9, 7, 9, 8, 9, 9, 14, 7, 14, 8, 14, 9);
    // the front: a frame
    c.R(4, 10, 19, 22, '3');
    // the panel of planks set into it
    c.R(6, 12, 17, 20, '2').R(6, 14, 17, 14, '1').R(6, 17, 17, 17, '1');
    // the brace across the panel
    c.L(6, 19, 16, 12, '3', 2);
    // light and shade on the boards
    c.bevel('3', '4', '2');
    // nails
    c.S('1', 5, 11, 18, 11, 5, 21, 18, 21);
    return c.rows();
  },

  /** A sea turtle. */
  turtle: () => {
    const c = canvas(25, 26);
    c.E(11, 17, 6, 4, 'b').E(11, 16, 4.5, 2.5, 'c').S('d', 9, 15, 12, 15, 10, 17, 13, 17).E(18, 16, 2, 1.8, 'd').S('o', 19, 15).E(6, 20, 2, 1, 'd').E(15, 20, 2, 1, 'd').S('d', 4, 17).R(6, 20, 16, 20, 'a', ['b']);
    return c.rows();
  },

  /** A seagull on a mooring post: white, grey wings tipped black, a yellow bill. */
  gull: () =>
    art(
      '.........www...', // the head
      '........wwwww..',
      '........wwKwwYY', // the eye; the bill
      '........wwwwwYR',
      '.......wwwww...', // the neck
      'K.JJJJJwwwww...', // black wing tips; the grey wing
      '.KIJJJJJJwwww..',
      '..KIIJJJJJwwW..',
      '...KiIIIIJWWW..',
      '.....xWWWWWx...', // the belly
      '.......Y.Y.....', // legs
      '.......Y.Y.....',
      '.....4444443...', // the post
      '.....3332221...',
      '.....WWWWWxx...', // a turn of rope
      '.....WWWWWxx...',
      '.....3332221...',
      '.....3332221...',
      '.....3332221...',
      '.....3332221...',
    ).rows(),

  /** A seal sitting up with a red ball on its nose. */
  seal: () =>
    art(
      '.........sss.....', // the ball
      '........sswRR....',
      '.......ssRRRRr...',
      '.......sRRRRRr...',
      '.......RRRRRrr...',
      '........RRrrr....',
      '.........rrr.....',
      '..........JK.....', // the nose under it
      '.........JJII....',
      '........JJJKIi...', // the eye
      '........JJJIIi...',
      '.......JJJIIIi...', // the neck
      '.......JJJIIi....',
      '......JJJJIIi....',
      'i....JJJJIIIi....', // the tail held up
      'Ii..JJJJJIIIi....',
      'IIiJJJJJIIIIiI...', // the fore flipper
      '.IIJJJIIIIIiiIIi.',
      '..IIIIIIIiii.iIIi',
      '...iiiiii.....iii',
    ).rows(),

  /** A penguin, upright: black back and flippers, white front, an orange bill and feet. */
  penguin: () =>
    art(
      '....iKKK.....', // the head, turned east
      '...iKKKKK....',
      '...KKKwKKFF..', // the eye; the bill
      '...KKKKKKFf..',
      '...KYYwwKK...', // a yellow patch at the throat
      '..iKYwwwwK...',
      '..KKwwwwwKK..', // the shoulders
      '.iKwwwwwwwKK.',
      '.KKwwwwwwwKK.', // the flippers at its sides
      '.KKwwwwwwwWKK',
      'iKKwwwwwwwWKK',
      'iK.wwwwwwWW.K',
      'K..wwwwwwWW.K',
      '...wwwwwWWx..', // the white front
      '...WwwwWWWx..',
      '...xWWWWxx...',
      '....xxxxx....',
      '...ff..ff....', // feet
      '..fff.fff....',
    ).rows(),

  /** A storm lantern stood on the sand: a wire handle, a lit glass, a red tank. */
  lantern: () =>
    art(
      '....IIIII....', // the wire handle
      '...I.....I...',
      '...I.....I...',
      '...I.....I...',
      '...I.sRR.I...', // the cap
      '...IsRRRrI...',
      '..ssRRRRRrr..',
      '..iiiiiiiii..',
      '..IZZFFFFfi..', // the glass, and the flame in it
      '..IZwZFFFfi..',
      '..IZwwFFFfi..',
      '..IZZwFFFfi..',
      '..IZFFFFffi..',
      '..IZFFFFffi..',
      '..iiiiiiiii..',
      '..ssRRRRRrr..', // the tank
      '.ssRRRRRRRrr.',
      '.sRRRRRRRRrr.',
      '.rrrrrrrrrrr.',
    ).rows(),

  /** A fishing net hung to dry between two poles, corks along its top. */
  net: () => {
    const c = canvas(25, 26);
    // the net: a sagging sheet of mesh
    for (let x = 6; x <= 18; x++) {
      const t = (x - 6) / 12;
      const top = Math.round(6 + Math.sin(Math.PI * t) * 3);
      const bottom = Math.round(16 + Math.sin(Math.PI * t) * 3 - (x % 4 === 0 ? 1 : 0));
      for (let y = top; y <= bottom; y++) c.S((x + y) % 4 === 0 || (x - y + 40) % 4 === 0 ? '3' : 'x', x, y);
      // the corks threaded on its top rope
      c.S(x % 3 === 0 ? 'R' : 'W', x, top);
    }
    // the two poles
    c.cyl(4, 4, 5, 22, 'wood').cyl(19, 4, 20, 22, 'wood');
    return c.rows();
  },

  /** A child's bucket and spade: a red pail of sand, a spade stuck in beside it. */
  bucket: () =>
    art(
      '..............Y..', // the grip of the spade
      '.............YYY.',
      '....SSSS......Y..', // sand heaped in the pail
      '..SSSSSSS4....Y..',
      'ZZYYYYYYYYy...y..', // its yellow rim
      'ssRRRRRRRRr...y..',
      '.sRRRRRRRrr..QQQ.', // the blade of the spade
      '.sRZRRRRYRr..BQq.', // the handle of the pail, hanging down
      '.sRRZRRYRRr..BQq.',
      '.sRRRZYRRRr..BQq.',
      '..sRRRRRRr...QQq.',
      '..sRRRRRRr....q..',
      '..sRRRRRrr..SSSS.', // sand at the foot of the spade
      '..sRRRRRrr.SS444.',
      '..rrrrrrrr.S44433',
    ).rows(),

  /** A beach ball: six panels meeting at a button, red, blue and yellow between white. */
  beachball: () => {
    const c = canvas(25, 26);
    const [cx, cy, r] = [12, 15, 7.5];
    // where the panels meet, toward the light
    const [px, py] = [10, 11];
    const panels = ['rRs', 'xWw', 'qQB', 'xWw', 'yYZ', 'xWw'];
    for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) {
      const [nx, ny] = [(x - cx) / r, (y - cy) / r];
      if (nx * nx + ny * ny > 1) continue;
      const turn = (Math.atan2(y - py, x - px) + Math.PI) / (2 * Math.PI);
      c.S(panels[Math.floor(turn * 6 + 0.3) % 6][Math.floor(lit(nx, ny) * 3)], x, y);
    }
    // the button
    c.E(px, py, 1.1, 1.1, 'w');
    return c.rows();
  },

  /** A flamingo on one leg, looking west: a hooked bill, a neck in an S. */
  flamingo: () =>
    art(
      '..GGG........', // the head
      '.GGKGG.......',
      'wwGGGG.......', // the bill, hooked down, black at the tip
      'Kw.GG........',
      'K..GG........',
      '...GG........', // the neck
      '...GGG.......',
      '....GG..GGGG.',
      '....GGGGGGGGG', // the body
      '.....GGGGggGG', // the folded wing
      '.....GGGggggg',
      '......GGGGgg.',
      '.......gGg...',
      '.......g.g...', // one leg down, one tucked up
      '.......g.gg..',
      '.......g.....',
      '.......g.....',
      '.......g.....',
      '.......g.....',
      '.....ggg.....', // the foot
    ).rows(),

  /** Red coral on a rock: thick branches, forking upward. */
  coral: () => {
    const c = canvas(25, 26);
    // the trunk and the main forks
    c.L(12, 20, 12, 14, 'R', 3).L(12, 15, 7, 9, 'R', 2).L(12, 14, 17, 8, 'R', 2).L(12, 13, 12, 5, 'R', 2);
    // the smaller branches
    c.L(8, 10, 5, 5, 'R', 2).L(9, 11, 9, 6, 'R', 2).L(16, 9, 15, 4, 'R', 2).L(17, 9, 19, 5, 'R', 2).L(12, 8, 13, 3, 'R', 2);
    // light down the left of every branch, shade down the right
    c.bevel('R', 's', 'r');
    // the rock it grows on
    c.ball(12, 22, 6, 2.6, 'stone').R(4, 23, 20, 25, '.');
    return c.rows();
  },

  /** A hammock slung between two posts: striped cloth, a pillow at the head. */
  hammock: () => {
    const c = canvas(25, 26);
    // the posts
    c.cyl(4, 6, 5, 22, 'wood').cyl(19, 6, 20, 22, 'wood');
    // the cloth: a striped crescent
    for (let x = 6; x <= 18; x++) {
      const t = (x - 6) / 12;
      const top = 8 + Math.sin(Math.PI * t) * 4;
      const thick = 1 + Math.sin(Math.PI * t) * 4;
      for (let k = 0; k < thick; k++) c.S(k === 0 ? 'B' : k % 2 ? 'w' : 'Q', x, Math.round(top + k));
    }
    // the pillow
    c.E(8, 10, 1.6, 1.2, 'w');
    return c.rows();
  },

  /** A tiki torch: a bamboo pole with a woven head, burning. */
  tiki: () =>
    art(
      '.....f.....', // the flame
      '....fF.....',
      '....fFf....',
      '...fFFf.f..',
      '...fFZFff..',
      '..fFZZFFf..',
      '..fFZwZFf..',
      '..ffFZFff..',
      '.44333222111'.slice(0, 11), // the woven head
      '..433222211'.slice(0, 11),
      '..4Y3Y2Y21.',
      '...433221..',
      '....432....', // the bamboo pole
      '....432....',
      '....Z43....',
      '....432....',
      '....432....',
      '....Z43....',
      '....432....',
      '...44322...',
    ).rows(),

  /** A scarlet macaw on a perch, looking west: a hooked bill, a long tail. */
  parrot: () =>
    art(
      '....sRRR......', // the head
      '...sRRRRR.....',
      '..WwwKRRRR....', // the bare white cheek and the eye
      '.WWwwwRRRR....', // the bill
      '.WK.wRRRRR....',
      '..K.sRRRRRR...',
      '....sRRRRRRr..', // the body
      '....sRRYYRRr..', // the wing: yellow, then blue
      '....RRYYYQRr..',
      '....RRYQQQQr..',
      '.....RQQQQqr..',
      '.....RYQQqq...',
      '33333Y3Y3QQq33', // the perch, and its feet on it
      '2222222222Qq22',
      '......32.RQq..', // the tail hangs behind the post
      '......32.RQ...',
      '......32.RR...',
      '......32..R...',
      '......32......',
      '....443221....',
    ).rows(),

  /** A raft of logs under a patched square sail. */
  raft: () => {
    const c = canvas(25, 26);
    // the mast and its pennant
    c.R(12, 3, 12, 17, '2').P([[13, 3], [17, 4], [13, 6]], 'R');
    // the sail, bellied out, with a patch
    c.P([[6, 7], [18, 7], [19, 15], [5, 15]], 'w').R(5, 13, 19, 15, 'W', ['w']).R(15, 8, 18, 15, 'x', ['w', 'W']).R(8, 10, 10, 12, 'x');
    c.R(5, 6, 19, 6, '2').R(4, 16, 20, 16, '2');
    // the deck: logs running back
    c.R(4, 18, 20, 19, '3').S('2', 7, 18, 7, 19, 10, 18, 10, 19, 13, 18, 13, 19, 16, 18, 16, 19).R(4, 18, 20, 18, '4', ['3']);
    // the ends of the logs
    for (let x = 4; x <= 18; x += 3) c.R(x, 20, x + 2, 22, '3').S('4', x, 20, x + 1, 20).S('2', x + 1, 21).S('1', x + 2, 22);
    return c.rows();
  },

  /** A lifeguard's chair: a high white seat on a braced frame, a ladder up the front. */
  lifeguard: () => {
    const c = canvas(25, 26);
    // the splayed legs
    c.L(9, 11, 6, 22, 'w', 2).L(15, 11, 18, 22, 'W', 2);
    // the rungs of the ladder between them
    c.R(8, 14, 16, 14, 'W').R(8, 17, 17, 17, 'W').R(7, 20, 17, 20, 'W');
    // the seat and its arms
    c.R(7, 10, 17, 11, 'w').R(7, 11, 17, 11, 'x');
    c.R(7, 7, 8, 9, 'w').R(16, 7, 17, 9, 'W');
    // the back, with a red board
    c.R(9, 3, 15, 9, 'W').R(9, 3, 15, 3, 'w').R(10, 5, 14, 7, 'R').R(10, 5, 14, 5, 's');
    return c.rows();
  },
};
