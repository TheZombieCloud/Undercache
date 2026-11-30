/*
 * The panels and buttons are pixel art too, drawn here as tiny 12 x 12 sprites and
 * used as CSS border-images (nine-slice): the corners stay as drawn and the edges and
 * middle stretch. They are scaled by the same factor as the map's pixels (--u in
 * index.css), so a pixel in a button is the size of a pixel in a tree.
 *
 * The parchment panel carries the same double ruled line as the map's border.
 */

const COLOURS: Record<string, string> = {
  k: '#2b2118', // ink
  H: '#f8edcb', // parchment, lit edge
  p: '#ecdcb0', // parchment
  S: '#cdb37c', // parchment, shaded edge
  n: '#bfa36c', // the ruled line
  A: '#e9705a', // wax red, lit
  B: '#c23b2b',
  C: '#8f2a22',
  D: '#fbf2d2', // plain button, lit
  E: '#ecd9aa',
  F: '#c7ab72',
  G: '#55a39c', // teal, lit
  I: '#2f7772',
  J: '#1c4f4e',
  L: '#42665f', // dark (the bar along the bottom), lit
  M: '#2a4843',
  N: '#172e2b',
  e: '#0e1f1d', // dark outline
  O: '#5c766f', // switched off
  P: '#4a635d',
  Q: '#3a504b',
  q: '#2a3c38',
  // The table: three greens.
  x: '#213a37',
  y: '#1d3431',
  z: '#254340',
};

const box = (top: string, body: string, low: string, edge = 'k'): string[] => [
  `.${edge.repeat(10)}.`,
  `${edge}${top.repeat(10)}${edge}`,
  `${edge}${top}${body.repeat(9)}${edge}`,
  ...Array.from({ length: 6 }, () => `${edge}${body.repeat(10)}${edge}`),
  `${edge}${low.repeat(10)}${edge}`,
  `${edge}${low.repeat(10)}${edge}`,
  `.${edge.repeat(10)}.`,
];

/** The same button pushed in: one row lower, with a thinner base. */
const pressed = (body: string, low: string, edge = 'k'): string[] => [
  '............',
  `.${edge.repeat(10)}.`,
  ...Array.from({ length: 8 }, () => `${edge}${body.repeat(10)}${edge}`),
  `${edge}${low.repeat(10)}${edge}`,
  `.${edge.repeat(10)}.`,
];

const FRAMES: Record<string, string[]> = {
  // A sheet of parchment with a ruled double border.
  paper: [
    '.kkkkkkkkkk.',
    'kHHHHHHHHHHk',
    'kHppppppppSk',
    'kHpnnnnnnpSk',
    ...Array.from({ length: 4 }, () => 'kHpnppppnpSk'),
    'kHpnnnnnnpSk',
    'kHppppppppSk',
    'kSSSSSSSSSSk',
    '.kkkkkkkkkk.',
  ],
  // A plain slip of parchment, for cards inside a sheet.
  slip: ['.SSSSSSSSSS.', 'SHHHHHHHHHHS', ...Array.from({ length: 8 }, () => 'SHHHHHHHHHHS'), 'SHHHHHHHHHHS', '.SSSSSSSSSS.'],
  wax: box('A', 'B', 'C'),
  'wax-down': pressed('B', 'C'),
  plain: box('D', 'E', 'F'),
  'plain-down': pressed('E', 'F'),
  teal: box('G', 'I', 'J'),
  'teal-down': pressed('I', 'J'),
  dark: box('L', 'M', 'N', 'e'),
  'dark-down': pressed('M', 'N', 'e'),
  off: box('O', 'P', 'Q', 'q'),
};

/** The baize on the table: a small repeating weave. */
const FELT = ['xxyxxxzx', 'xyxxxzxx', 'xxxzxxxy', 'xzxxxyxx', 'zxxxyxxx', 'xxxyxxxz', 'xxyxxxzx', 'yxxxzxxx'];

const toUrl = (rows: string[]): string => {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0]!.length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = COLOURS[row[x]!];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  return canvas.toDataURL();
};

let installed = false;

/** Publishes every frame as a CSS variable (--img-paper, --img-wax, …). Call once before the first render. */
export const installUiArt = (): void => {
  if (installed) return;
  installed = true;
  const root = document.documentElement;
  for (const [name, rows] of Object.entries(FRAMES)) root.style.setProperty(`--img-${name}`, `url(${toUrl(rows)})`);
  root.style.setProperty('--img-felt', `url(${toUrl(FELT)})`);
};
