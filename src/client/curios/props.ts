import type { Sprite } from '../sprites.ts';

/*
 * Props for the Keeper’s scenes: placed by hand, never by the island generator. The ones that point are drawn facing east.
 * Drawn by scripts/art/props.mjs: edit that and run scripts/art/all.mjs.
 */

const TABLE: Sprite = [
  '...ooooooooooooo...',
  '..o4444444444444o..',
  '.o444444444444443o.',
  '.o333333333333333o.',
  'o44444444444444443o',
  'o33333333333333333o',
  'o44444444444444433o',
  'o33333333333333332o',
  'o22222222222222221o',
  '.o32o21ooooo21o32o.',
  '.o32o21o...o21o32o.',
  '.o32o21o...o21o32o.',
  '.o32o21o...o21o32o.',
  '.o32o21o...o21o32o.',
  '.o32ooo.....ooo32o.',
  '.o32o.........o32o.',
  '..oo...........oo..',
];

const CHAIR: Sprite = [
  '.ooo...........',
  'o443o..........',
  'o4432o.........',
  '.o432o.........',
  '.o432o.........',
  '.o4432o........',
  '..o432o........',
  '..o432oooooooo.',
  '..o43244444444o',
  '..o44444444443o',
  '..o33333333332o',
  '..o32ooooooo32o',
  '..o32ooooooo32o',
  '..o32222222232o',
  '..o32ooooooo32o',
  '..o32o.....o32o',
  '..o32o.....o32o',
  '...oo.......oo.',
];

const FOOTPRINTS: Sprite = [
  '............ooooo..',
  '.......ooo.oonnnnn.',
  '.......onn.onnnnnnm',
  '.......onm.onnnnnmm',
  '........mm..nmmmm..',
  '...................',
  '...................',
  '.oo..ooooo.........',
  'onn.oonnnnn........',
  'onn.onnnnnnm.......',
  'nmm.nnnnnnmm.......',
  '.....mmmmm.........',
];

const HEADSTONE: Sprite = [
  '....oooooo....',
  '...o888776o...',
  '..o88777766o..',
  '.o8877777665o.',
  '.o8777577665o.',
  '.o8775557665o.',
  '.o8777577665o.',
  '.o8777577665o.',
  '.o8777777665o.',
  '.o8755555665o.',
  '.o8777777665o.',
  '.o8775557665o.',
  '.o8777777665o.',
  '.o8777777665o.',
  '.o8777776665o.',
  'o887777666655o',
  'ocb777666655bo',
  '.oooooooooooo.',
];

const ARROWSIGN: Sprite = [
  '......oo....oo.....',
  '.....o43o..o44o....',
  '.ooooo32oooo444oo..',
  'o4444444444444444o.',
  '.o3333333333333332o',
  'o2222222222222222o.',
  '.ooooo32oooo222oo..',
  '.....o32o..o22o....',
  '.....o32o...oo.....',
  '.....o32o..........',
  '.....o32o..........',
  '.....o32o..........',
  '.....o32o..........',
  '.....o32o..........',
  '.....o32o..........',
  '.....o32o..........',
  '.....o32o..........',
  '......oo...........',
];

export const PROPS = { table: TABLE, chair: CHAIR, footprints: FOOTPRINTS, headstone: HEADSTONE, arrowsign: ARROWSIGN } satisfies Record<string, Sprite>;
