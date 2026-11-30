// Props for the Keeper's scenes: small plain things that are placed by hand to tell a story
// (a table and a chair, a trail of footprints, one grave, a sign that points the way).
// The island generator never picks them: in src/shared/site.ts they have no home.
// One function per kind, placed by hand as rows of letters (the fills and the dark lines inside
// a drawing: rows() adds the outline round it); draw.mjs says how the art looks.
// Three of them point: they are drawn facing EAST, and the game flips them to face west.
// Look at them with: node --experimental-strip-types --no-warnings scripts/art/preview.mjs props
import { canvas } from './draw.mjs';

/** A canvas just big enough for these rows of letters and the outline round them. */
const art = (rows) => {
  for (const row of rows) if (row.length !== rows[0].length) throw new Error(`a row is ${row.length} wide, not ${rows[0].length}: ${row}`);
  return canvas(rows[0].length + 2, rows.length + 2).paste(rows, 1, 1);
};

export const PROPS = {
  table: () => art([
    // the bare top, seen from a little above: planks running east and west
    '..4444444444444..',
    '.444444444444443.',
    '.333333333333333.',
    '44444444444444443',
    '33333333333333333',
    '44444444444444433',
    // its front edge
    '33333333333333332',
    '22222222222222221',
    // four legs: the far pair just inside the near pair, in shade, their feet higher up the picture
    '.32.21.....21.32.',
    '.32.21.....21.32.',
    '.32.21.....21.32.',
    '.32.21.....21.32.',
    '.32.21.....21.32.',
    '.32...........32.',
    '.32...........32.',
  ]).rows(),

  chair: () => art([
    // the back, leaning a little: a post with a top rail
    '443..........',
    '4432.........',
    '.432.........',
    '.432.........',
    '.4432........',
    '..432........',
    '..432........',
    // the seat, reaching east
    '..43244444444',
    '..44444444443',
    '..33333333332',
    // two legs and a rung between them
    '..32.......32',
    '..32.......32',
    '..32222222232',
    '..32.......32',
    '..32.......32',
    '..32.......32',
  ]).rows(),

  footprints: () => {
    // Two boots, toes to the east: a square heel, a gap under the arch, and a longer sole that swells on the outer side of the foot.
    // Pressed into the earth, so there is no outline round them: the edge nearest the sun is in shadow
    // (drawn in the outline's colour, so the chart still shows them in ink under the fog) and the far edge catches the light.
    const left = [
      '.....ooooo..',
      'ooo.oonnnnn.',
      'onn.onnnnnnm',
      'onm.onnnnnmm',
      '.mm..nmmmm..',
    ];
    const right = [
      '.oo..ooooo..',
      'onn.oonnnnn.',
      'onn.onnnnnnm',
      'nmm.nnnnnnmm',
      '.....mmmmm..',
    ];
    // the left foot is a stride ahead of the right
    return canvas(20, 12).paste(left, 7, 0).paste(right, 0, 7).rows({ outline: false });
  },

  headstone: () => art([
    // one slab with a rounded top, its right side in shade
    '...888776...',
    '..88777766..',
    '.8877777665.',
    // a cross cut into it
    '.8777577665.',
    '.8775557665.',
    '.8777577665.',
    '.8777577665.',
    '.8777777665.',
    // two lines of writing
    '.8755555665.',
    '.8777777665.',
    '.8775557665.',
    '.8777777665.',
    '.8777777665.',
    '.8777776665.',
    // the plinth, grass against it
    '887777666655',
    'cb777666655b',
  ]).rows(),

  arrowsign: () => art([
    // the top of the post, and the barbs of the arrow's head
    '.....43....44....',
    '.....32....444...',
    // the board: a notch cut in its tail, its head pointing east
    '4444444444444444.',
    '.3333333333333332',
    '2222222222222222.',
    '.....32....222...',
    '.....32....22....',
    // the post
    '.....32..........',
    '.....32..........',
    '.....32..........',
    '.....32..........',
    '.....32..........',
    '.....32..........',
    '.....32..........',
    '.....32..........',
    '.....32..........',
  ]).rows(),
};
