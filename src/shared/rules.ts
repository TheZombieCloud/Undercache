import { COLUMNS, H } from './site.ts';

/* The numbers and names the whole game agrees on. */

/**
 * Digs on each of the Keeper's islands. They belong to the island, not to the day: every
 * island gives a player three, once, and they keep until they are used. So a new player
 * can dig on every island there is, and a day's island never has to share its digs with
 * an older one.
 */
export const DIGS_PER_ISLAND = 3;
/**
 * Spare digs a day, for going back to one of the Keeper's islands whose three are used.
 * They work from the day after a player's first dig there, so an island is three digs
 * for everybody on the day they land on it, and a miss costs a night.
 *
 * They come out of one count for the whole archipelago, and that is what keeps the
 * riddles worth reading. If an island's digs came back every day, somebody who never
 * reads could tap through the things on every island at once and end up with as many
 * caches as somebody who solves them (balance.test.ts). With one count, however many
 * islands there are, guessing gets two more tries a day.
 */
export const SPARES_PER_DAY = 2;
/**
 * Digs a day on other players' islands. They are counted apart from the Keeper's, so a
 * visit never costs a dig at the day's island, and however many players there are, each
 * brings the same few digs to what other players made.
 */
export const VISITS_PER_DAY = 2;
/** Each burial is a post in the community, so there are only a few a day. */
export const HIDES_PER_DAY = 3;
/**
 * A hole shows how far the nearest of the Keeper's caches is, if one is within this
 * many steps. Caches hidden by players never show: only their riddle leads to them.
 */
export const EARSHOT = 3;
/**
 * Every player buries on an island of their own, so there is always room: a thousand
 * players are a thousand islands. A cache that anybody has found stays buried for good,
 * so that no finder's name is ever taken out of the ground. Its hider can dig one up
 * only while nobody has found it.
 */
/** The most things that can stand on a player's island, with what it came with and what they put there. */
export const MAX_THINGS = 60;
/** How many things an island remembers as they once stood, for the riddles written then. */
export const PAST_KEPT = 300;
/** The first players to bury a cache on an island of their own are its Founders. */
export const FOUNDERS = 50;
/** How many islands a player is shown to choose their own from. */
export const ISLES_OFFERED = 3;
/** A cache's logbook has no last line any more. Its tenth finder fills the first page, which is a feat for them and for its hider. */
export const LOGBOOK_PAGE = 10;

/*
 * Two scores, on two boards, so that neither can be pushed up from the other side.
 *
 * Points are for finding. The Keeper's caches can't be arranged between players (only
 * the server knows where they are), so they are the main source and carry the bonus
 * for being first. A cache hidden by a player can be: its hider can tell a friend, or a
 * second account, where it is. So only one find of a player's cache scores each day,
 * and being first to it is worth a name at the top of the logbook, not extra points.
 * Nobody can earn more from players' caches than one honest find a day is worth.
 *
 * Every find counts on the board for all time. The board for today counts the day's own
 * island and the one player's cache a day: what everybody has the same three digs for.
 * A cache on an older island doesn't count there, or the top of the day would always be
 * whoever was new and working through the islands behind them.
 *
 * Royalties are for hiding. Burying a cache earns nothing. Each different player who
 * finds a cache of yours earns you one royalty, once a week, so a royalty takes another
 * player, and the same few players can't be counted over and over.
 *
 * A star is for a good riddle. A player has one star a day, to give to a riddle they
 * solved. It is worth a second royalty to whoever wrote the riddle, and the riddle given
 * the most stars in a day is that day's riddle of the day. The same limit holds: a
 * player's star reaches the same hider once a week.
 */
export const POINTS = {
  /** Finding a cache: one of the Keeper's after its first finder, or a player's (the first one each day). */
  find: 10,
  /** Being the first to find one of the Keeper's caches. */
  first: 25,
} as const;

/**
 * How hard a riddle of the Keeper's is: 1 easy, 2 tricky, 3 hard. A harder one is worth
 * that many times the points, found or found first. A player's cache has no level (0)
 * and scores as an easy one: otherwise its hider could choose to make it worth more.
 */
export const LEVEL_NAMES = ['', 'Easy', 'Tricky', 'Hard'] as const;
export const levelName = (level: number): string => LEVEL_NAMES[level] ?? '';
export const pointsFor = (level: number, first: boolean): number => (first ? POINTS.first : POINTS.find) * Math.max(1, Math.min(3, level));
/** What the Keeper's caches a player found on one island were worth to them. */
export const earnedOn = (caches: readonly { by: string | null; level: number; found: boolean; first: string | null }[], user: string): number =>
  caches.reduce((sum, c) => sum + (c.by === null && c.found ? pointsFor(c.level, c.first === user) : 0), 0);

export const RIDDLE_MIN = 12;
export const RIDDLE_MAX = 160;

const GRID_REF = new RegExp(`\\bA?[${COLUMNS}](\\d{1,2})\\b`, 'gi');
/** True if the text has a square's name in it, the way the map's edges print them: F7, q18. */
const namesSquare = (text: string): boolean => [...text.matchAll(GRID_REF)].some((m) => Number(m[1]) >= 1 && Number(m[1]) <= H);

/** Trims a riddle and says what's wrong with it, if anything. */
export const checkRiddle = (raw: unknown): { ok: true; riddle: string } | { ok: false; error: string } => {
  if (typeof raw !== 'string') return { ok: false, error: 'Write a riddle first' };
  const riddle = raw.replace(/\s+/g, ' ').trim();
  if (riddle.length < RIDDLE_MIN) return { ok: false, error: `A riddle needs at least ${RIDDLE_MIN} letters` };
  if (riddle.length > RIDDLE_MAX) return { ok: false, error: `Keep the riddle under ${RIDDLE_MAX} letters` };
  // A grid reference (F7, q18) is the answer, not a riddle.
  if (namesSquare(riddle)) return { ok: false, error: 'A riddle can’t name the square. Describe the way there instead' };
  return { ok: true, riddle };
};

export const NOTE_MIN = 2;
export const NOTE_MAX = 80;

/** A line a finder leaves in a cache's logbook. Like a riddle, it can't name a square. */
export const checkNote = (raw: unknown): { ok: true; note: string } | { ok: false; error: string } => {
  if (typeof raw !== 'string') return { ok: false, error: 'Write a line first' };
  const note = raw.replace(/\s+/g, ' ').trim();
  if (note.length < NOTE_MIN) return { ok: false, error: 'Write a line first' };
  if (note.length > NOTE_MAX) return { ok: false, error: `Keep it under ${NOTE_MAX} letters` };
  if (namesSquare(note)) return { ok: false, error: 'A note can’t name the square. Others are still looking' };
  return { ok: true, note };
};

/**
 * Digging up a cache nobody found gives the day's burial back, this many times a day. Each burial is a post in
 * the community, so there has to be an end to burying, digging up and burying again.
 */
export const REBURIES_PER_DAY = 2;

export const WORDS_MAX = 70;

/** What a player writes on a thing on their island: a sign, a name, a clue. Nothing is fine too. Like a riddle, it can't name a square. */
export const checkWords = (raw: unknown): { ok: true; words: string } | { ok: false; error: string } => {
  if (raw === undefined || raw === null) return { ok: true, words: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'Write a few words, or leave it blank' };
  const words = raw.replace(/\s+/g, ' ').trim();
  if (words.length > WORDS_MAX) return { ok: false, error: `Keep it under ${WORDS_MAX} letters` };
  if (namesSquare(words)) return { ok: false, error: 'What is written can’t name a square. That would be the answer' };
  return { ok: true, words };
};

/*
 * Titles. A player earns them on six ladders, each counting one thing, and by a few
 * feats. One title is worn: it is shown beside the player's name in the game, and it is
 * their user flair in the community, with the number that earned it ("Tracker · 31
 * finds"). The player chooses which ladder or feat to wear.
 *
 * A rung is held when its number is reached, so a ladder never disagrees with a player's
 * record. Feats are things that happened once, and are kept as a list.
 */

/**
 * What a player's record counts. `streak` is the run of days they are on now, `best` the
 * longest they have had, `kinds` the different keepsakes they hold, and `stars` the stars
 * finders have given their riddles.
 */
export type Stats = {
  finds: number;
  firsts: number;
  hides: number;
  royalties: number;
  streak: number;
  best: number;
  sweeps: number;
  signed: number;
  kinds: number;
  stars: number;
  /** Different kinds of thing they have uncovered: their field guide. */
  seen: number;
  /** Squares of land they were the first of anyone to uncover. */
  charted: number;
};

export type LadderId = 'firsts' | 'hides' | 'finds' | 'sweeps' | 'keeps' | 'streak' | 'guide' | 'charts';
export type TitleKind = LadderId | 'feat';

type Rung = { id: string; tier: Tier; name: string; stat: keyof Stats; need: number; how: string };
type Ladder = {
  id: LadderId;
  /** What the ladder counts, as a heading. */
  name: string;
  rungs: readonly Rung[];
  /** The number shown beside the ladder, and the words that follow a title in a flair. */
  count: (s: Stats) => number;
  tail: (s: Stats) => string;
  /** How far the player is toward the next rung. A streak is climbed with the run they are on, not their best. */
  toward: (s: Stats) => number;
};

const many = (n: number, one: string, more: string): string => (n === 1 ? `1 ${one}` : `${n} ${more}`);

/** In the order a title is picked when the player hasn't chosen: the rarer the ladder, the earlier. */
export const LADDERS: readonly Ladder[] = [
  {
    id: 'firsts',
    name: 'First to find',
    rungs: [
      { id: 'first', tier: 1, name: 'First to Find', stat: 'firsts', need: 1, how: 'Be the first to find a cache' },
      { id: 'first5', tier: 2, name: 'Trailblazer', stat: 'firsts', need: 5, how: 'Be the first to find 5 caches' },
      { id: 'first15', tier: 3, name: 'Vanguard', stat: 'firsts', need: 15, how: 'Be the first to find 15 caches' },
      { id: 'first40', tier: 4, name: 'Uncatchable', stat: 'firsts', need: 40, how: 'Be the first to find 40 caches' },
    ],
    count: (s) => s.firsts,
    tail: (s) => many(s.firsts, 'first', 'firsts'),
    toward: (s) => s.firsts,
  },
  {
    id: 'hides',
    name: 'Royalties for hiding',
    rungs: [
      { id: 'hide', tier: 1, name: 'Hider', stat: 'hides', need: 1, how: 'Hide a cache of your own' },
      { id: 'royal', tier: 2, name: 'Well Hidden', stat: 'royalties', need: 3, how: 'Earn 3 royalties from caches you hid' },
      { id: 'royal25', tier: 3, name: 'Riddlesmith', stat: 'royalties', need: 25, how: 'Earn 25 royalties from caches you hid' },
      { id: 'royal100', tier: 4, name: 'Sphinx', stat: 'royalties', need: 100, how: 'Earn 100 royalties from caches you hid' },
    ],
    count: (s) => s.royalties,
    tail: (s) => (s.royalties > 0 ? many(s.royalties, 'royalty', 'royalties') : many(s.hides, 'cache', 'caches')),
    toward: (s) => s.royalties,
  },
  {
    id: 'finds',
    name: 'Caches found',
    rungs: [
      { id: 'find', tier: 1, name: 'Finder', stat: 'finds', need: 1, how: 'Find a cache' },
      { id: 'ten', tier: 2, name: 'Seasoned', stat: 'finds', need: 10, how: 'Find 10 caches' },
      { id: 'find25', tier: 2, name: 'Tracker', stat: 'finds', need: 25, how: 'Find 25 caches' },
      { id: 'find60', tier: 3, name: 'Pathfinder', stat: 'finds', need: 60, how: 'Find 60 caches' },
      { id: 'find150', tier: 4, name: 'Old Salt', stat: 'finds', need: 150, how: 'Find 150 caches' },
    ],
    count: (s) => s.finds,
    tail: (s) => many(s.finds, 'find', 'finds'),
    toward: (s) => s.finds,
  },
  {
    id: 'sweeps',
    name: 'Islands cleared',
    rungs: [
      { id: 'sweep', tier: 2, name: 'Clean Sweep', stat: 'sweeps', need: 1, how: 'Find all the Keeper’s caches on one island' },
      { id: 'sweep5', tier: 3, name: 'Surveyor', stat: 'sweeps', need: 5, how: 'Clear 5 islands of the Keeper’s caches' },
      { id: 'sweep15', tier: 4, name: 'Cartographer', stat: 'sweeps', need: 15, how: 'Clear 15 islands of the Keeper’s caches' },
    ],
    count: (s) => s.sweeps,
    tail: (s) => many(s.sweeps, 'island', 'islands'),
    toward: (s) => s.sweeps,
  },
  {
    id: 'keeps',
    name: 'Keepsakes',
    rungs: [
      { id: 'keep5', tier: 2, name: 'Beachcomber', stat: 'kinds', need: 5, how: 'Collect 5 different keepsakes' },
      { id: 'keep12', tier: 3, name: 'Collector', stat: 'kinds', need: 12, how: 'Collect 12 different keepsakes' },
      { id: 'keep24', tier: 4, name: 'Curator', stat: 'kinds', need: 24, how: 'Collect all 24 keepsakes' },
    ],
    count: (s) => s.kinds,
    tail: (s) => `${s.kinds} keepsakes`,
    toward: (s) => s.kinds,
  },
  {
    id: 'streak',
    name: 'Days in a row',
    rungs: [
      { id: 'streak3', tier: 1, name: 'Regular', stat: 'best', need: 3, how: 'Dig 3 days in a row' },
      { id: 'streak7', tier: 2, name: 'Devoted', stat: 'best', need: 7, how: 'Dig 7 days in a row' },
      { id: 'streak14', tier: 3, name: 'Steadfast', stat: 'best', need: 14, how: 'Dig 14 days in a row' },
      { id: 'streak30', tier: 4, name: 'Tireless', stat: 'best', need: 30, how: 'Dig 30 days in a row' },
    ],
    count: (s) => s.streak,
    tail: (s) => `best ${s.best} days`,
    toward: (s) => s.streak,
  },
  {
    id: 'guide',
    name: 'Field guide',
    rungs: [
      { id: 'guide15', tier: 1, name: 'Sightseer', stat: 'seen', need: 15, how: 'Uncover 15 different kinds of thing' },
      { id: 'guide50', tier: 2, name: 'Naturalist', stat: 'seen', need: 50, how: 'Uncover 50 different kinds of thing' },
      { id: 'guide120', tier: 3, name: 'Chronicler', stat: 'seen', need: 120, how: 'Uncover 120 different kinds of thing' },
      { id: 'guide240', tier: 4, name: 'Seen It All', stat: 'seen', need: 240, how: 'Uncover 240 different kinds of thing' },
    ],
    count: (s) => s.seen,
    tail: (s) => many(s.seen, 'thing', 'things'),
    toward: (s) => s.seen,
  },
  {
    id: 'charts',
    name: 'Squares charted first',
    rungs: [
      { id: 'chart25', tier: 1, name: 'Scout', stat: 'charted', need: 25, how: 'Be the first to chart 25 squares' },
      { id: 'chart150', tier: 2, name: 'Mapmaker', stat: 'charted', need: 150, how: 'Be the first to chart 150 squares' },
      { id: 'chart600', tier: 3, name: 'Pioneer', stat: 'charted', need: 600, how: 'Be the first to chart 600 squares' },
      { id: 'chart2000', tier: 4, name: 'Great Explorer', stat: 'charted', need: 2000, how: 'Be the first to chart 2,000 squares' },
    ],
    count: (s) => s.charted,
    tail: (s) => many(s.charted, 'square', 'squares'),
    toward: (s) => s.charted,
  },
];

/**
 * Feats, least to most rare. One with a `stat` is held once that number is reached. The
 * others are recorded when they happen (`u:{user}.feats`).
 */
export const FEATS: readonly { id: string; tier: Tier; name: string; how: string; stat?: keyof Stats; need?: number }[] = [
  { id: 'dig', tier: 1, name: 'Digger', how: 'Dig for the first time' },
  { id: 'oneshot', tier: 2, name: 'One Shot', how: 'Find one of the Keeper’s caches with your first dig on an island' },
  { id: 'scribe', tier: 2, name: 'Scribe', how: 'Sign 10 logbooks', stat: 'signed', need: 10 },
  { id: 'closer', tier: 2, name: 'Tenth Line', how: 'Be the tenth finder of a player’s cache' },
  { id: 'full', tier: 3, name: 'Full Page', how: 'Have a cache you hid found by ten players' },
  { id: 'founder', tier: 3, name: 'Founder', how: `Be one of the first ${FOUNDERS} players to bury a cache on an island of their own` },
  { id: 'cold', tier: 3, name: 'Cold Case', how: 'Be first to a cache nobody found for three days' },
  { id: 'onmap', tier: 3, name: 'On the Map', how: 'Chart more of an island than anyone else' },
  { id: 'hattrick', tier: 4, name: 'Hat Trick', how: 'Be first to all three of the Keeper’s caches on an island' },
  { id: 'laureate', tier: 4, name: 'Laureate', how: 'Write a riddle of the day, the one finders gave the most stars' },
];

/** How long a cache has to lie unfound for its first finder to earn Cold Case. */
export const COLD_AFTER_DAYS = 3;

/**
 * An island carries the name of whoever charted the most of it first. Holding that name
 * with at least this many squares is the feat On the Map: more than one day's digs can
 * chart, so it isn't won by simply being the first to arrive.
 */
export const CHIEF_MIN = 40;

/** The feats that are recorded when they happen. */
export type FeatId = 'dig' | 'oneshot' | 'closer' | 'full' | 'founder' | 'cold' | 'onmap' | 'hattrick' | 'laureate';
export const isFeatId = (v: string): v is FeatId => FEATS.some((f) => f.id === v && f.stat === undefined);

/*
 * How a title looks. Each kind has its colour, and the higher the rung, the more is
 * made of it. Tier 1 is a plain tag. Tier 2 has a trim. Tier 3 has a sheen that moves.
 * Tier 4, the top of a ladder or the rarest feats, is gold whatever its kind, and it
 * glitters. On Reddit a flair can only be one colour and a line of text, so there the
 * tier is stars after the name, and a crown at the top.
 */
export type Tier = 1 | 2 | 3 | 4;

export const TITLE_COLOURS: Record<TitleKind, { bg: string; light: boolean }> = {
  firsts: { bg: '#a8243f', light: true },
  hides: { bg: '#5b3a8c', light: true },
  finds: { bg: '#256266', light: true },
  sweeps: { bg: '#2f5082', light: true },
  keeps: { bg: '#7a5230', light: true },
  streak: { bg: '#b8551a', light: true },
  guide: { bg: '#2f7d4f', light: true },
  charts: { bg: '#6b6f1f', light: true },
  feat: { bg: '#3a2832', light: true },
};

/** Gold: every title of the top tier. */
export const GILT = { bg: '#f2c14e', light: false } as const;

/** The colours a title is shown in: its kind's, or gold at the top. */
export const titleLook = (t: { kind: TitleKind; tier: Tier }): { bg: string; light: boolean } => (t.tier === 4 ? GILT : TITLE_COLOURS[t.kind]);

/** A mark for each kind of title, for where a drawing can't go: the flair on Reddit. */
const EMBLEMS: Record<TitleKind, string> = { firsts: '🚩', hides: '📜', finds: '⛏️', sweeps: '🧭', keeps: '🐚', streak: '🔥', guide: '📖', charts: '🗺️', feat: '⭐' };

const rungsHeld = (ladder: Ladder, s: Stats): number => ladder.rungs.filter((r) => s[r.stat] >= r.need).length;

/** Every title a player holds: rungs reached, and feats (the recorded ones are passed in). */
export const heldTitles = (s: Stats, feats: readonly string[]): string[] => [
  ...LADDERS.flatMap((l) => l.rungs.filter((r) => s[r.stat] >= r.need).map((r) => r.id)),
  ...FEATS.filter((f) => (f.stat !== undefined && f.need !== undefined ? s[f.stat] >= f.need : feats.includes(f.id))).map((f) => f.id),
];

export const titleName = (id: string): string => LADDERS.flatMap((l) => l.rungs).find((r) => r.id === id)?.name ?? FEATS.find((f) => f.id === id)?.name ?? id;

/**
 * A title as it is shown. `text` is the title with the number that earned it ("Tracker ·
 * 31 finds"). `flair` is the same as it is written on Reddit, with its mark and stars.
 */
export type Title = { id: string; name: string; kind: TitleKind; tier: Tier; text: string; flair: string };

const titled = (id: string, name: string, kind: TitleKind, tier: Tier, tail: string): Title => {
  const text = tail ? `${name} · ${tail}` : name;
  return { id, name, kind, tier, text, flair: `${tier === 4 ? '👑' : EMBLEMS[kind]} ${text}${tier > 1 ? ` ${'★'.repeat(tier - 1)}` : ''}` };
};

/** A title by its id, with only its name on it: for announcing one that was just earned. */
export const bareTitle = (id: string): Title => {
  for (const l of LADDERS) {
    const rung = l.rungs.find((r) => r.id === id);
    if (rung) return titled(id, rung.name, l.id, rung.tier, '');
  }
  const feat = FEATS.find((f) => f.id === id);
  return titled(id, feat?.name ?? id, 'feat', feat?.tier ?? 1, '');
};

const topOf = (ladder: Ladder, s: Stats): Title | null => {
  const rung = ladder.rungs[rungsHeld(ladder, s) - 1];
  return rung ? titled(rung.id, rung.name, ladder.id, rung.tier, ladder.tail(s)) : null;
};

/**
 * The title a player wears. `wear` is the ladder or the feat they chose. Wearing a
 * ladder means wearing its highest rung, so the title grows as they climb. With no
 * choice (or one they don't hold) it is the ladder they are furthest up, then a feat.
 */
export const wornTitle = (s: Stats, feats: readonly string[], wear: string): Title | null => {
  const held = heldTitles(s, feats);
  const chosen = LADDERS.find((l) => l.id === wear);
  if (chosen) {
    const top = topOf(chosen, s);
    if (top) return top;
  }
  const feat = (id: string): Title | null => {
    const f = FEATS.find((x) => x.id === id);
    return f && held.includes(id) ? titled(id, f.name, 'feat', f.tier, '') : null;
  };
  const worn = feat(wear);
  if (worn) return worn;
  let best: Ladder | null = null;
  for (const l of LADDERS) if (rungsHeld(l, s) > (best ? rungsHeld(best, s) : 0)) best = l;
  if (best) return topOf(best, s);
  for (let i = FEATS.length - 1; i >= 0; i--) {
    const t = feat(FEATS[i]!.id);
    if (t) return t;
  }
  return null;
};

/** What a player can choose to wear: each ladder they have a rung on, and each feat they hold. */
export const wearable = (s: Stats, feats: readonly string[]): Title[] => {
  const held = heldTitles(s, feats);
  const out: Title[] = [];
  for (const l of LADDERS) {
    const top = topOf(l, s);
    if (top) out.push(top);
  }
  for (const f of FEATS) if (held.includes(f.id)) out.push(titled(f.id, f.name, 'feat', f.tier, ''));
  return out;
};

/** The next rung in reach: the title, how far along the player is, and what it takes. */
export type Goal = { id: string; name: string; kind: LadderId; have: number; need: number; how: string };

/** The next rung on one ladder, or null at the top. */
export const nextRung = (id: LadderId, s: Stats): Goal | null => {
  const ladder = LADDERS.find((l) => l.id === id);
  const rung = ladder?.rungs[ladder ? rungsHeld(ladder, s) : 0];
  if (!ladder || !rung) return null;
  // Hiding's first rung counts caches hidden; the rest of that ladder counts royalties.
  const have = rung.stat === 'best' ? ladder.toward(s) : s[rung.stat];
  return { id: rung.id, name: rung.name, kind: ladder.id, have: Math.min(have, rung.need), need: rung.need, how: rung.how };
};

/** Ladders in the order a new player meets them, for goals that are equally far off. */
const GOAL_ORDER: readonly LadderId[] = ['finds', 'streak', 'guide', 'charts', 'firsts', 'hides', 'sweeps', 'keeps'];

/** The goal the player is closest to, across all ladders. */
export const nextGoal = (s: Stats): Goal | null => {
  let best: Goal | null = null;
  for (const id of GOAL_ORDER) {
    const g = nextRung(id, s);
    if (g && (!best || g.have / g.need > best.have / best.need)) best = g;
  }
  return best;
};

export const DAY_MS = 86_400_000;
export const dayOf = (now: number): string => new Date(now).toISOString().slice(0, 10);
export const isDayId = (id: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(id);
/** A player's own island is `isle-<number>`, numbered in the order they were settled. The id says nothing about whose it is. */
export const isIsleId = (id: string): boolean => /^isle-\d+$/.test(id);
export const dayBefore = (day: string): string => dayOf(Date.parse(day) - DAY_MS);
/** The week a moment falls in, named by its Monday (UTC). */
export const weekOf = (now: number): string => {
  const day = dayOf(now);
  return dayOf(Date.parse(day) - ((new Date(now).getUTCDay() + 6) % 7) * DAY_MS);
};
