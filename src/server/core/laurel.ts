import { crown } from '../../shared/engine';
import { dayBefore, dayOf } from '../../shared/rules';
import { markFound } from './post';
import { store } from './store';

/**
 * Crowns yesterday's riddle of the day, if it hasn't been done: the riddle finders gave
 * the most stars. The engine lets only one caller do it, so this is safe to call from
 * every request. Its post's flair turns gold.
 */
export const crownYesterday = async (): Promise<void> => {
  try {
    const now = Date.now();
    const won = await crown(store, dayBefore(dayOf(now)), now);
    if (won) await markFound(won);
  } catch (error) {
    console.warn('riddle of the day failed', error);
  }
};
