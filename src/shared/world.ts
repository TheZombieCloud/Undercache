/*
 * The world is one archipelago that grows by an island a day. Island No. 1 sits in the
 * middle and each new one takes the next place on a spiral of rings around it (the
 * cells of a honeycomb, so neighbours are always the same distance apart), nudged a
 * little so the rows don't look ruled. No island ever moves.
 */

/** Screen pixels between neighbouring islands, across and down. */
const ACROSS = 118;
const DOWN = 158;

// Walking once round a ring of the honeycomb, starting from its east corner.
const TURNS = [
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
  [1, 0],
  [0, 1],
] as const;

/** Where island number `n` (1, 2, 3…) sits on the world map, in screen pixels from the centre. */
export const spotOf = (n: number): { x: number; y: number } => {
  let i = Math.max(0, Math.floor(n) - 1);
  if (i === 0) return { x: 0, y: 0 };
  let ring = 1;
  i -= 1;
  while (i >= ring * 6) {
    i -= ring * 6;
    ring++;
  }
  let q = ring;
  let r = 0;
  const side = Math.floor(i / ring);
  for (let s = 0; s < side; s++) {
    q += TURNS[s]![0] * ring;
    r += TURNS[s]![1] * ring;
  }
  q += TURNS[side]![0] * (i % ring);
  r += TURNS[side]![1] * (i % ring);
  const nudgeX = ((n * 37) % 13) - 6;
  const nudgeY = ((n * 53) % 11) - 5;
  return { x: Math.round(ACROSS * (q + r / 2)) + nudgeX, y: DOWN * r + nudgeY };
};

/** The most islands the world map shows: the newest ones. */
export const WORLD_LIMIT = 60;
