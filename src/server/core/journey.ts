import { Hono, type Context } from 'hono';
import { telemetry } from '@devvit/analytics/server/reddit';
import { DIGS_PER_ISLAND } from '../../shared/rules';

/*
 * Devvit Journeys: one journey per island's own three digs.
 *
 *   App.Ready           client, when the map is interactive
 *   Journey.Start       client, on the first dig of a visit to one of the Keeper's islands
 *   Journey.Progress    server, after each dig it has checked (digs used out of the island's three)
 *   Journey.Interaction client, for hide, riddles, ranks, logbook, share, follow
 *   Journey.End         server, when the island's last dig is used (score = points
 *                       earned on the island; a win is having found a cache with those digs)
 *
 * The client sends its journey id in the x-devvit-journey-id header.
 * Telemetry must never break play, so every call swallows its own errors.
 */

const safely = async (what: string, fn: () => Promise<unknown>) => {
  try {
    await fn();
  } catch (error) {
    console.warn(`telemetry ${what} failed`, error);
  }
};

const journeyIdOf = (c: Context) => c.req.header('x-devvit-journey-id') ?? '';

export const trackDig = (c: Context, sid: string, digsUsed: number, found: number) => {
  const journeyId = journeyIdOf(c);
  if (!journeyId) return Promise.resolve();
  return safely('progress', () =>
    telemetry.journeyProgress({
      journeyId,
      progress: Math.min(0.95, digsUsed / DIGS_PER_ISLAND),
      action: 'dig',
      actionDetails: `${sid} dig_${digsUsed} found_${found}`,
    })
  );
};

export const trackEnd = (c: Context, points: number) => {
  const journeyId = journeyIdOf(c);
  if (!journeyId) return Promise.resolve();
  return safely('end', () => telemetry.endJourney({ journeyId, complete: true, game: { win: points > 0, score: points } }));
};

const unrecorded = { receipt: { status: 'JOURNEY_RECEIPT_UNSPECIFIED', message: 'Not recorded' } };

const text = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, 64) : '');

/**
 * The endpoints @devvit/analytics/client/reddit posts to (its own router is Express;
 * this app is Hono). Mounted at /api/telemetry.
 */
export const journeyRoutes = new Hono();

journeyRoutes.post('/journey/start', async (c) => {
  try {
    return c.json(await telemetry.startJourney());
  } catch (error) {
    console.warn('telemetry start failed', error);
    return c.json({ journeyId: '', ...unrecorded });
  }
});

journeyRoutes.post('/journey/app-ready', async (c) => {
  try {
    return c.json(await telemetry.appReady());
  } catch (error) {
    console.warn('telemetry app-ready failed', error);
    return c.json(unrecorded);
  }
});

journeyRoutes.post('/journey/interaction', async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const field = (k: string) => (typeof body === 'object' && body !== null && k in body ? text(Reflect.get(body, k)) : '');
  const action = field('action');
  if (!action) return c.json({ error: 'action is required.', ...unrecorded }, 400);
  try {
    return c.json(await telemetry.journeyInteraction({ journeyId: field('journeyId'), action, actionDetails: field('actionDetails') }));
  } catch (error) {
    console.warn('telemetry interaction failed', error);
    return c.json(unrecorded);
  }
});
