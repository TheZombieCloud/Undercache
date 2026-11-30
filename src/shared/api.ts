import type { Goal, Title } from './rules.ts';
import type { LandmarkKind, Tint, Theme } from './site.ts';

/** One cache, as much as this player is allowed to know about it. */
export type CacheInfo = {
  id: string;
  /** Cache number in this community. */
  no: number;
  /** Who hid it. null for the Keeper's caches. */
  by: string | null;
  riddle: string;
  /** How hard the Keeper made it: 1 easy, 2 tricky, 3 hard. 0 for a player's cache. */
  level: number;
  /** How many players have found it. */
  finds: number;
  /** The first player to find it. */
  first: string | null;
  /** This player has found it. */
  found: boolean;
  /** This player hid it. */
  mine: boolean;
  /** The island it is buried on, and when it was buried. */
  site: string;
  at: number;
  /** Dug up: its hider buried another in its place. It stays on their shelf, and on the map of whoever found it. */
  gone: boolean;
  /** Digs that looked for it, found or not: a player's cache only. It says how hard its riddle is. */
  tries: number;
  /** Where it is: only sent once this player has found it, or if they hid it. */
  cell: number | null;
  /** It holds a rare keepsake. Everyone is told that much. */
  rare: boolean;
  /** The keepsake inside (an id from keepsakes.ts): only sent once this player has found it. */
  holds: string | null;
  /** Stars finders have given its riddle, and whether this player gave it theirs. */
  stars: number;
  starred: boolean;
  /** It was a riddle of the day. */
  laurel: boolean;
  /** The cache's own post, for player-hidden caches. */
  url: string | null;
};

export type SiteView = {
  id: string;
  /** Daily number in this community (0 for test sites). */
  number: number;
  name: string;
  /** One character per cell: the tile if this player has uncovered it, '#' for fogged land, '~' for sea. */
  tiles: string;
  /**
   * The things this player can see: the ones on the old chart, and any others they have
   * uncovered. `tint` is its paint, sent only once they have uncovered it. `west` is true
   * for one that points west. `hidden` is true for one the old chart leaves out: it is only
   * ever sent to a player who has uncovered it, so it tells them nothing new. `at` is when
   * its owner put it on their island: a riddle written before then doesn't know of it.
   * `locked` is sent to the owner only: a cache was buried since, so it can't be moved.
   */
  landmarks: { cell: number; kind: LandmarkKind; tint?: Tint; west?: boolean; hidden?: boolean; at?: number; says?: string; sealed?: boolean }[];
  /** On the player's own island: the kinds of thing it came with. They stay theirs to place, also once they have taken them away. */
  came?: LandmarkKind[];
  /**
   * On a player's island, for a visitor: things its owner has since moved or taken away,
   * that stood when a riddle this visitor can still hunt was written. While they hunt
   * that riddle they are shown the island as it was then.
   */
  past?: { cell: number; kind: LandmarkKind; tint?: Tint; west?: boolean; hidden?: boolean; at?: number; says?: string; sealed?: boolean; until: number }[];
  /**
   * The lie of the land as the old chart washes it in: the ground of every cell, uncovered
   * or not, so the chart shows where the woods and the rock are in faded colour. It says
   * nothing about caches, or about the things the chart leaves out.
   */
  ground: string;
  /** Which world the island belongs to: it decides the colours of its ground and water, and its trees. */
  theme: Theme;
  /**
   * Its fresh water, which the old chart shows like the coast: every lake and pond as the
   * cells it covers, and every river as its cells in order from the spring to the mouth.
   */
  pools: number[][];
  rivers: number[][];
  /** True for the site that opened today. */
  today: boolean;
  /** Whose island it is: null for one of the Keeper's. */
  owner: string | null;
  /** This player's own island: nothing on it is under fog for them, and it is where they bury their caches. */
  yours: boolean;
};

/**
 * A cell this player has dug. `near` is the steps to the nearest of the Keeper's
 * caches they haven't found, if one is within earshot; otherwise null.
 */
export type Dug = { cell: number; near: number | null };

/** A cell this player dug while looking for one player-hidden cache, and didn't find it. */
export type Tried = { id: string; cell: number };

/** A player's record, as anyone may see it. */
export type Card = {
  username: string;
  points: number;
  finds: number;
  firsts: number;
  hides: number;
  /** Earned by hiding: one for each different player who found a cache of theirs, once a week. */
  royalties: number;
  /** The run of days they are on, and the longest they have had. */
  streak: number;
  best: number;
  /** Islands they have cleared of the Keeper's caches, and logbooks they have signed. */
  sweeps: number;
  signed: number;
  /** Stars finders have given the riddles they wrote. */
  stars: number;
  /** The keepsakes they hold: how many different ones, and how many of each (by id). */
  kinds: number;
  keeps: Record<string, number>;
  /**
   * Their field guide: how many different kinds of thing they have uncovered, and which
   * (one character for each kind in the order of LANDMARK_KINDS: '1' for one they have).
   */
  seen: number;
  guide: string;
  /** Squares of land they were the first of anyone to uncover. */
  charted: number;
  /** Every title they hold (ids from rules.ts), and the one they wear. */
  badges: string[];
  title: Title | null;
  /** Place on the finders' board (by points) and on the hiders' board (by royalties). */
  rank: number | null;
  hideRank: number | null;
};

export type Me = Card & {
  /**
   * Spare digs left today, for going back to one of the Keeper's islands whose own three are used, and digs left
   * today on other players' islands: the two are counted apart. (An island's own three are in the view of it.)
   */
  sparesLeft: number;
  visitsLeft: number;
  /** How many of the Keeper's islands a spare dig could take them back to today: ones they first dug on before today and haven't cleared. */
  behind: number;
  /** They have dug today, so the run of days they are on is kept. */
  dugToday: boolean;
  hidesLeft: number;
  /** Their own island's id, once they have settled one. */
  isle: string | null;
  /** They still have today's star to give to a riddle they solved. */
  starLeft: boolean;
  /** The ladder or the feat they chose to wear. '' leaves the choice to the game. */
  wear: string;
  /** The next title in reach. */
  next: Goal | null;
};

/**
 * Which count a dig comes out of.
 *
 *   own     the island's own three. Every one of the Keeper's islands gives them once, and they never refill.
 *   spare   the day's spare digs, for going back to one of the Keeper's islands whose own three are used.
 *           They work from the day after the player's first dig there.
 *   visit   the day's digs on other players' islands.
 */
export type Pool = 'own' | 'spare' | 'visit';

/**
 * What happened while this player was away: how often their caches were found, the
 * stars their riddles were given, the royalties both earned, and any titles that came
 * with them.
 */
export type News = { finds: number; royalties: number; stars: number; lastBy: string; titles: string[] };

export type View = {
  site: SiteView;
  dug: Dug[];
  /** Where this player has already looked for each player-hidden cache. */
  tried: Tried[];
  /** On their own island only: where visitors dug for each of their caches and didn't find it. */
  misses: Miss[];
  caches: CacheInfo[];
  me: Me | null;
  /**
   * On one of the Keeper's islands: how many of the island's own three digs this player has left. They belong to
   * the island and keep until they are used. 0 on a player's island, where digs come out of the day's visits.
   */
  own: number;
  /** A spare dig works here today: this player first dug here on an earlier day. */
  back: boolean;
  /** How many of the Keeper's islands this player has never dug on. Each still has its three digs for them. */
  fresh: number;
  /** The cache this post is about, when opened from a cache's post. */
  focus: string | null;
  /** Players who have dug on this site. */
  diggers: number;
  /** Whose name the island carries: the player who charted the most of it first. Null until somebody digs. */
  chief: Chief | null;
  subreddit: string;
  /** The island's own post, where its riddles are talked over. Null if it has none (a test island before its post is known). */
  postUrl: string | null;
  following: boolean;
  /** How many players' islands have a riddle on them now. */
  afloat: number;
  news: News | null;
  /** Milliseconds until the next island opens, and the day's spare digs and visits refill. */
  nextIn: number;
};

/** A square where `n` digs looked for one cache and didn't find it. Only ever sent to that cache's hider. */
export type Miss = { id: string; cell: number; n: number };

/** The player who was first to chart the most squares of an island, and how many. */
export type Chief = { username: string; squares: number };

/**
 * A cache this dig turned up. `extra` is true for a player's cache found after the one
 * that scores for the day: it counts as a find, and scores no points. `paid` is true if
 * the find earned its hider a royalty (this finder's first from that hider this week).
 */
export type Found = { cache: CacheInfo; first: boolean; points: number; extra: boolean; paid: boolean; inside: Inside | null };

/** The keepsake a find turned up: `fresh` if the player had none of it, how many of it they have now, and how many different ones in all. */
export type Inside = { id: string; fresh: boolean; count: number; kinds: number };

/**
 * `badges` are the titles this earned, by id. `charted` is how many squares this dig was
 * the first of anyone's to uncover. `guide` is what it added to the player's field guide
 * (kinds of thing uncovered for the first time) and how many kinds they now have.
 */
export type DigResponse = { view: View; found: Found[]; near: number | null; badges: string[]; charted: number; guide: { fresh: LandmarkKind[]; total: number } };
export type HideResponse = { view: View; cache: CacheInfo; url: string | null; badges: string[] };

/** One line of a cache's logbook: who found it and where in the order (`place`, from 1), the title they wear, and what they wrote when they signed. */
export type LogEntry = { username: string; at: number; place: number; first: boolean; avatar: string | null; title: Title | null; note: string | null };
export type LogbookResponse = { cache: CacheInfo; entries: LogEntry[] };
export type SignResponse = { book: LogbookResponse; me: Me; badges: string[] };
export type WearResponse = { me: Me };
/** A star was given: the cache with its new count, the player with their star spent, and the island as they now see it. */
export type StarResponse = { cache: CacheInfo; me: Me };

/** A cache somebody hid, as it sits on their shelf: where it is buried, and the last line signed in its logbook. */
export type Kept = { cache: CacheInfo; island: string; number: number; latest: { by: string; note: string } | null };
/** The riddles this player has solved, latest first: every cache they found, wherever it is. */
export type SolvedResponse = { rows: Kept[] };
/** `isle` is their own island, if they have settled one. */
export type PlayerResponse = { player: Card; caches: Kept[]; isle: { id: string; name: string } | null };

/** One row of a board. `points` is points on the finders' boards and royalties on the hiders'. */
export type RankRow = { rank: number; username: string; points: number; title: Title | null; avatar: string | null };
export type Board = 'today' | 'all' | 'hiders';
export type RanksResponse = { rows: RankRow[]; you: RankRow | null; players: number };

/** One riddle on the riddles board: the cache, the island it is on, and the stars it was given in the last week. */
export type RiddleRow = { cache: CacheInfo; island: string; stars: number };
/** `laurel` is the latest riddle of the day. */
export type RiddlesResponse = { rows: RiddleRow[]; laurel: RiddleRow | null };


/** One island on the world map, as this player has charted it. */
export type IslandInfo = {
  id: string;
  number: number;
  name: string;
  /** As in SiteView: the tile where uncovered, '#' for fogged land, '~' for sea. */
  tiles: string;
  /** Which world it belongs to, for its colours on the world map. */
  theme: Theme;
  /** Caches buried there now, and how many of those this player has found. */
  caches: number;
  found: number;
  /** How many of the island's own three digs this player has left. */
  digs: number;
  /** A spare dig is what would bring this player back here, and it works today: the island's own digs are used, one of the Keeper's caches is unfound, and they first dug here before today. */
  back: boolean;
  /** This player has found every one of the Keeper's caches there. */
  swept: boolean;
  /** One of the Keeper's caches there holds something rare, and this player hasn't found it. */
  rare: boolean;
  /** Whose name it carries: who charted the most of it first. */
  chief: Chief | null;
  diggers: number;
  today: boolean;
};
/**
 * A player's island, as it is offered to a visitor: drawn as far as they have charted it,
 * with how many riddles are on it now, how many of those they have solved, and how many
 * nobody has.
 */
export type IsleInfo = {
  id: string;
  name: string;
  owner: string;
  theme: Theme;
  tiles: string;
  caches: number;
  found: number;
  unsolved: number;
  /** Players who have dug there. */
  diggers: number;
};

/**
 * The world map: the Keeper's islands, one for each day. Players' islands are not on it,
 * however many there are. Under it go this player's own island and a few of other
 * players' that are worth a visit today.
 */
/** `founders` is how many Founder titles are still to be had. */
export type WorldResponse = { islands: IslandInfo[]; yours: IsleInfo | null; picks: IsleInfo[]; afloat: number; founders: number };

/** The islands a player may choose their own from, each shown whole. */
export type OfferResponse = { sites: SiteView[] };

export type ShareResponse = { ok: true; commentUrl: string | null };
export type FollowResponse = { ok: true; subscribed: boolean };
export type ErrorResponse = { status: 'error'; message: string };

