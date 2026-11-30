/*
 * What a player did on the post's preview in the feed, handed to the game when it
 * opens: the riddle the preview showed, and the spot they tapped (if they tapped one).
 * The preview and the game are two pages of the same app, so it goes through the
 * browser's own storage. If that isn't there, the game just opens as it would have.
 */

const KEY = 'undercache:from-card';
/** Anything left longer ago than this is forgotten: it belonged to another visit. */
const FRESH_MS = 2 * 60 * 1000;

export type Handoff = { riddle: string; cell: number | null };

export const leave = (site: string, riddle: string, cell: number | null): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ site, riddle, cell, at: Date.now() }));
  } catch {
    // No storage: the game opens as it would have.
  }
};

/** What was left for this island, if it is fresh. It is taken away as it is read. */
export const take = (site: string): Handoff | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    localStorage.removeItem(KEY);
    const v: unknown = JSON.parse(raw);
    if (typeof v !== 'object' || v === null || !('site' in v) || !('riddle' in v) || !('cell' in v) || !('at' in v)) return null;
    if (v.site !== site || typeof v.riddle !== 'string' || typeof v.at !== 'number' || Date.now() - v.at >= FRESH_MS) return null;
    return { riddle: v.riddle, cell: typeof v.cell === 'number' && Number.isInteger(v.cell) ? v.cell : null };
  } catch {
    return null;
  }
};
