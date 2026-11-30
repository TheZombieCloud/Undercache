import { navigateTo, showToast } from '@devvit/web/client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Board, CacheInfo, Card, Found, Kept, LogbookResponse, Me, OfferResponse, PlayerResponse, RanksResponse, RiddleRow, RiddlesResponse, ShareResponse, SignResponse, SiteView, SolvedResponse, View } from '../shared/api';
import { FEATS, LADDERS, MAX_THINGS, NOTE_MAX, NOTE_MIN, POINTS, RIDDLE_MAX, SPARES_PER_DAY, WORDS_MAX, earnedOn, levelName, pointsFor, RIDDLE_MIN, bareTitle, nextRung, titleLook, wearable } from '../shared/rules';
import type { Goal, Title, TitleKind } from '../shared/rules';
import { KEEPSAKES, isKeepsake, keepsakeName } from '../shared/keepsakes';
import type { KeepsakeId, Rarity } from '../shared/keepsakes';
import { LANDMARK_KINDS, THINGS } from '../shared/site';
import type { LandmarkKind, Tint } from '../shared/site';
import { call } from './api';
import { THING_SPRITES, fogged } from './curios';
import { FX } from './fx';
import { CALM, cardBounds, drawChart } from './map';
import { sound } from './sound';
import { BOOK, CHEST_OPEN, EMBLEMS, FLAG, FLAMES, KEEPSAKE_SPRITES, PAL, PIN, SCROLL, SEAL, STAR, TINTS, flipped, halved, spriteUrl, widthOf } from './sprites';
import type { Sprite } from './sprites';
import { WORLD_NAMES, fmtCountdown, hiderOf, huntable, inWords, nth, olderOn, statusOf } from './words';

export const Sheet = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => (
  <div className="veil" onClick={onClose}>
    <section className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <header>
        <h2>{title}</h2>
        <button className="close" onClick={onClose}>
          Close
        </button>
      </header>
      {children}
    </section>
  </div>
);

const Face = ({ url, name }: { url: string | null; name: string }) =>
  url ? <img className="face" src={url} alt="" /> : <span className="face blank">{name.slice(0, 1).toUpperCase()}</span>;

export const Chip = ({ cache }: { cache: CacheInfo }) => {
  const s = statusOf(cache);
  return <span className={`chip ${s.kind === 'open' ? '' : s.kind}`}>{s.text}</span>;
};

// ---- titles ----

const emblems = new Map<string, string>();
/** The tiny drawing on a title's tag: one for each kind of title, and the crown. Two screen pixels to an art pixel. */
const Emblem = ({ of }: { of: keyof typeof EMBLEMS }) => {
  const sprite = EMBLEMS[of];
  let url = emblems.get(of);
  if (url === undefined) emblems.set(of, (url = spriteUrl(sprite)));
  return <img className="px" src={url} alt="" style={{ width: widthOf(sprite) * 2, height: sprite.length * 2 }} />;
};

/**
 * A title the way it is worn: a tag in the colour of the player's flair on Reddit, with
 * its kind's emblem. The tier decides how much is made of it (index.css): a trim, then a
 * sheen that moves, then gold with a crown. In full it also carries the number that
 * earned it, as the flair does. In lists it is `short`: the name alone, so a row of
 * players isn't a row of numbers.
 */
export const Pill = ({ title, short = false }: { title: Title | null; short?: boolean }) => {
  if (!title) return <span className="pill none">Newcomer</span>;
  const look = titleLook(title);
  return (
    <span className={`pill t${title.tier}`} style={{ backgroundColor: look.bg, color: look.light ? '#fff3d6' : '#3a2305' }}>
      <Emblem of={title.kind} />
      <span className="t">{short ? title.name : title.text}</span>
      {title.tier === 4 && <Emblem of="crown" />}
    </span>
  );
};

/** The stars a riddle has been given, as one tag. A riddle of the day says so, on gold. Nothing for a riddle with no stars. */
export const Stars = ({ cache }: { cache: CacheInfo }) => {
  if (cache.stars === 0 && !cache.laurel) return null;
  const count = `${cache.stars} ${cache.stars === 1 ? 'star' : 'stars'}`;
  return (
    <span className={`stars ${cache.laurel ? 'crowned' : ''}`} aria-label={cache.laurel ? `Riddle of the day, ${count}` : count}>
      {cache.laurel ? 'Riddle of the day · ' : ''}★ {cache.stars}
    </span>
  );
};

/**
 * Where a finder gives a riddle their star. Only for a riddle a player wrote, that this
 * player has solved. `left` is whether they still have today's star. `compact` is the
 * button alone, for where what a star does has been said already.
 */
export const StarButton = ({ cache, left, compact = false, onStar }: { cache: CacheInfo; left: boolean; compact?: boolean; onStar: (id: string) => Promise<boolean> }) => {
  const [busy, setBusy] = useState(false);
  const [given, setGiven] = useState(cache.starred);
  if (cache.by === null || cache.mine || !cache.found) return null;
  if (given) return <div className="starred">★ You gave this riddle your star</div>;
  if (!left) return null;
  return (
    <button
      className="star-btn"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void onStar(cache.id).then((ok) => {
          setGiven(ok);
          setBusy(false);
        });
      }}
    >
      <b>★ Give this riddle your star</b>
      {!compact && <span>You get one a day. It earns the hider a royalty.</span>}
    </button>
  );
};

/** The title a player wears, large: its kind's drawing in a frame that says the tier. */
const Crest = ({ title }: { title: Title | null }) => (
  <span className={`crest t${title?.tier ?? 0}`} aria-hidden="true">
    <span className="rays" />
    <span className="disc">{title ? <Icon kind={title.kind} /> : null}</span>
  </span>
);

/** The small drawing that stands for each ladder, and for feats. Each is shown at a whole number of screen pixels per art pixel. */
const ICONS: Record<TitleKind, { sprite: Sprite; scale: number }> = {
  firsts: { sprite: FLAG, scale: 3 },
  hides: { sprite: SCROLL, scale: 3 },
  finds: { sprite: CHEST_OPEN, scale: 3 },
  sweeps: { sprite: SEAL, scale: 3 },
  keeps: { sprite: KEEPSAKE_SPRITES.shell, scale: 3 },
  streak: { sprite: FLAMES[0] ?? STAR, scale: 4 },
  guide: { sprite: BOOK, scale: 3 },
  charts: { sprite: PIN, scale: 3 },
  feat: { sprite: STAR, scale: 2 },
};
const drawn = new Map<TitleKind, string>();
const Icon = ({ kind }: { kind: TitleKind }) => {
  const { sprite, scale } = ICONS[kind];
  let url = drawn.get(kind);
  if (url === undefined) drawn.set(kind, (url = spriteUrl(sprite)));
  return <img className="px" src={url} alt="" style={{ width: widthOf(sprite) * scale, height: sprite.length * scale }} />;
};

// ---- keepsakes ----

/** A keepsake nobody has shown this player yet: its shape, pressed into the paper. */
const UNKNOWN: Record<string, string> = { ...Object.fromEntries(Object.keys(PAL).map((key) => [key, '#dcc993'])), o: '#c3ab73' };

const pictures = new Map<string, string>();
/** One keepsake, drawn at a whole number of screen pixels per art pixel. `known` false draws only its shape. */
export const Keepsake = ({ id, scale, known = true }: { id: KeepsakeId; scale: number; known?: boolean }) => {
  const sprite = KEEPSAKE_SPRITES[id];
  const key = `${id}:${known}`;
  let url = pictures.get(key);
  if (url === undefined) pictures.set(key, (url = spriteUrl(sprite, known ? undefined : UNKNOWN)));
  return <img className="px" src={url} alt="" style={{ width: widthOf(sprite) * scale, height: sprite.length * scale }} />;
};

/** What a cache says about the keepsake inside: which one, once this player has found it. Before that, only whether it is rare. */
export const Holds = ({ cache }: { cache: CacheInfo }) => {
  if (cache.holds && isKeepsake(cache.holds)) {
    return (
      <div className="held">
        <Keepsake id={cache.holds} scale={2} />
        <span>
          It held {aThing(keepsakeName(cache.holds))}
          {cache.rare ? ' (rare)' : ''}
        </span>
      </div>
    );
  }
  return cache.rare ? (
    <div>
      <span className="glint">Something rare inside</span>
    </div>
  ) : null;
};

const RARITIES: { id: Rarity; name: string }[] = [
  { id: 'common', name: 'Common' },
  { id: 'uncommon', name: 'Uncommon' },
  { id: 'rare', name: 'Rare' },
];

/** A player's collection: every keepsake there is, with the ones they hold drawn in full and the rest as shapes. */
const Collection = ({ card, own }: { card: Card; own: boolean }) => (
  <>
    <div className="next">
      <div className="line">
        <span>
          {card.kinds} of {KEEPSAKES.length} keepsakes
        </span>
      </div>
      <div className="meter" role="img" aria-label={`${card.kinds} of ${KEEPSAKES.length}`}>
        <span style={{ width: `${Math.round((100 * card.kinds) / KEEPSAKES.length)}%` }} />
      </div>
    </div>
    {RARITIES.map((r) => (
      <div key={r.id} className="shelf">
        <h3>{r.name}</h3>
        <div className="keeps">
          {KEEPSAKES.filter((k) => k.rarity === r.id).map((k) => {
            const have = card.keeps[k.id] ?? 0;
            return (
              <div key={k.id} className={`keep ${have > 0 ? 'got' : ''} ${r.id}`}>
                {have > 1 && <span className="n">×{have}</span>}
                <span className="art">
                  <Keepsake id={k.id} scale={3} known={have > 0} />
                </span>
                <span>{have > 0 ? k.name : '???'}</span>
              </div>
            );
          })}
        </div>
      </div>
    ))}
    <p className="soft">{own ? 'A cache holds the same keepsake for everybody. Ask around for the ones you are missing.' : 'A cache holds the same keepsake for everybody who finds it.'}</p>
  </>
);

/** The title the player is closest to, and how far they have to go. */
export const NextUp = ({ goal }: { goal: Goal }) => (
  <div className="next">
    <div className="line">
      <span>Next title</span>
      <Pill title={bareTitle(goal.id)} />
    </div>
    <div className="meter" role="img" aria-label={`${goal.have} of ${goal.need}`}>
      <span style={{ width: `${Math.round((100 * goal.have) / goal.need)}%` }} />
    </div>
    <span className="soft">
      {goal.how} · {goal.have} of {goal.need}
    </span>
  </div>
);

/**
 * Every ladder, as far as this player has got: one short row each, with the rung held,
 * the next one and a bar. Tapping a row opens it to show every rung. Feats are one more row.
 */
const Titles = ({ card }: { card: Card }) => {
  const feats = FEATS.filter((f) => card.badges.includes(f.id));
  return (
    <>
      {LADDERS.map((l) => {
        const top = [...l.rungs].reverse().find((r) => card.badges.includes(r.id));
        const goal = nextRung(l.id, card);
        return (
          <details key={l.id} className="ladder">
            <summary>
              <span className="ico">
                <Icon kind={l.id} />
              </span>
              <span className="body">
                <span className="line">
                  <b>{l.name}</b>
                  <span className="num">{l.count(card)}</span>
                </span>
                <span className="step">{!goal ? `${top?.name ?? ''} · the top of this ladder` : top ? `${top.name} › ${goal.name} at ${goal.need}` : goal.how}</span>
                {goal && (
                  <span className="meter thin" role="img" aria-label={`${goal.have} of ${goal.need}`}>
                    <span style={{ width: `${Math.round((100 * goal.have) / goal.need)}%` }} />
                  </span>
                )}
              </span>
            </summary>
            <div className="rungs">
              {l.rungs.map((r) => (
                <span key={r.id} className={card.badges.includes(r.id) ? 'got' : ''}>
                  <Pill title={bareTitle(r.id)} short />
                  <i>{r.need}</i>
                </span>
              ))}
            </div>
          </details>
        );
      })}
      <details className="ladder">
        <summary>
          <span className="ico">
            <Icon kind="feat" />
          </span>
          <span className="body">
            <span className="line">
              <b>Feats</b>
              <span className="num">
                {feats.length} of {FEATS.length}
              </span>
            </span>
            <span className="step">{feats.length > 0 ? feats.map((f) => f.name).join(' · ') : 'Things that happen once'}</span>
          </span>
        </summary>
        <div className="feats">
          {FEATS.map((f) => (
            <div key={f.id} className={`feat ${card.badges.includes(f.id) ? 'got' : ''}`}>
              <Pill title={bareTitle(f.id)} short />
              <span>{f.how}</span>
            </div>
          ))}
        </div>
      </details>
    </>
  );
};

/** A player's numbers in one line: their two scores with their place on each board, and the run of days they are on. */
const tally = (card: Card): string => {
  const parts = [
    card.points > 0 ? `${card.points} points${card.rank ? ` (#${card.rank})` : ''}` : '',
    card.royalties > 0 ? `${card.royalties} ${card.royalties === 1 ? 'royalty' : 'royalties'}${card.hideRank ? ` (#${card.hideRank})` : ''}` : '',
    card.streak > 1 ? `${card.streak}-day streak` : '',
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : 'No points yet';
};

/** The caches a player hid, newest first: each with its riddle, how it is doing, and the last line signed in its logbook. */
const Shelf = ({ caches, own, none, onBook, onSail }: { caches: Kept[] | null; own: boolean; none?: string; onBook: (id: string) => void; onSail?: (id: string) => void }) => {
  if (!caches) return <p className="soft">Looking along the shelf…</p>;
  if (caches.length === 0) {
    return <p>{none ?? (own ? 'Nothing here yet. Every cache you hide is kept here, with each name that signs its logbook.' : 'No caches hidden yet.')}</p>;
  }
  return (
    <>
      {caches.map(({ cache, island, number, latest }) => (
        <div key={cache.id} className="card">
          <div className="head">
            <span>
              No. {cache.no} · {island}
              {number > 0 ? ` · island ${number}` : ''}
            </span>
            <span className="tags">
              <Stars cache={cache} />
              <Chip cache={cache} />
            </span>
          </div>
          <div className="say">{cache.riddle}</div>
          {latest && (
            <div className="note">
              “{latest.note}” <span>u/{latest.by}</span>
            </div>
          )}
          <div className="acts">
            <button className="link" onClick={() => onBook(cache.id)}>
              Logbook ({cache.finds})
            </button>
            {cache.url && (
              <button className="link" onClick={() => navigateTo(cache.url ?? '')}>
                {own ? 'Its post' : 'Go to its post'}
              </button>
            )}
            {onSail && !cache.gone && (
              <button className="link" onClick={() => onSail(cache.site)}>
                Sail there
              </button>
            )}
          </div>
        </div>
      ))}
    </>
  );
};

/** Every kind of thing as a plain shape, for the ones a player hasn't uncovered yet. */
const SHAPE_ONLY: Record<string, string> = Object.fromEntries(Object.keys(PAL).map((k) => [k, k === 'o' ? '#b09b72' : '#d9c89c']));

/** A thing's drawing sized for a box of the guide: twice life size if it fits, else life size, else half. */
const boxed = (sprite: Sprite): { sprite: Sprite; scale: number } => {
  const [w, h] = [widthOf(sprite), sprite.length];
  if (w * 2 <= 48 && h * 2 <= 48) return { sprite, scale: 2 };
  if (w <= 48 && h <= 48) return { sprite, scale: 1 };
  return { sprite: halved(sprite), scale: 1 };
};

/**
 * A player's field guide: every kind of thing there is, in the order they were drawn. One
 * they have uncovered is in colour and has its name. The rest are shapes.
 */
const Guide = ({ card, own }: { card: Card; own: boolean }) => {
  const [picked, setPicked] = useState<LandmarkKind | null>(null);
  const got = (kind: LandmarkKind): boolean => card.guide[LANDMARK_KINDS.indexOf(kind)] === '1';
  // Drawn once, when the page is first opened.
  const pictures = useMemo(
    () =>
      LANDMARK_KINDS.map((kind, i) => {
        const { sprite, scale } = boxed(THING_SPRITES[kind]);
        return { kind, url: spriteUrl(sprite, card.guide[i] === '1' ? undefined : SHAPE_ONLY), w: widthOf(sprite) * scale, h: sprite.length * scale };
      }),
    [card.guide]
  );
  return (
    <>
      <p className="guide-count">
        <b>
          {card.seen} of {LANDMARK_KINDS.length}
        </b>{' '}
        {picked ? (got(picked) ? THINGS[picked].name : 'Not uncovered yet') : own ? 'A thing joins your guide when a dig uncovers it.' : 'kinds of thing uncovered.'}
      </p>
      <div className="guide">
        {pictures.map((p) => (
          <button key={p.kind} className={`${got(p.kind) ? 'got' : ''} ${picked === p.kind ? 'on' : ''}`} onClick={() => setPicked(picked === p.kind ? null : p.kind)} aria-label={got(p.kind) ? THINGS[p.kind].name : 'Not uncovered yet'}>
            <img className="px" src={p.url} alt="" style={{ width: p.w, height: p.h }} loading="lazy" />
          </button>
        ))}
      </div>
    </>
  );
};

type Tab = 'titles' | 'keeps' | 'guide' | 'caches';
const TABS: readonly (readonly [Tab, string])[] = [
  ['titles', 'Titles'],
  ['keeps', 'Keepsakes'],
  ['guide', 'Guide'],
  ['caches', 'Caches'],
];
/** `only`: the tabs to show. A page with one tab shows no row of tabs at all. */
const Tabs = ({ tab, only, onTab }: { tab: Tab; only?: readonly Tab[]; onTab: (t: Tab) => void }) =>
  only && only.length < 2 ? null : (
  <div className="tabs" role="tablist">
    {TABS.filter(([id]) => !only || only.includes(id)).map(([id, name]) => (
      <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => onTab(id)}>
        {name}
      </button>
    ))}
  </div>
);

// ---- every riddle on this island ----
export const Riddles = ({
  view,
  showing,
  onShow,
  onBook,
  onReport,
  onClose,
}: {
  view: View;
  /** The riddle showing above the map: the one the next dig looks for. */
  showing: string | null;
  onShow: (id: string) => void;
  onBook: (id: string) => void;
  /** Reports what is written on this player's island to the moderators. */
  onReport: () => void;
  onClose: () => void;
}) => {
  // A player's island shows a few riddles. The rest are one tap away, and none is ever removed.
  const [all, setAll] = useState(false);
  const older = useMemo(() => olderOn(view), [view]);
  const listed = view.caches.filter((c) => all || !older.has(c.id) || c.id === showing);
  const more = view.caches.length - listed.length;
  return (
    <Sheet title={`Riddles on ${view.site.name}`} onClose={onClose}>
      <div className="scroll">
        {view.site.yours ? (
          <p className="soft">
            {view.caches.length === 0 ? 'Nothing buried here yet. ' : ''}A cache somebody has found stays buried for good. One nobody has found you can dig up by tapping it on the map.
          </p>
        ) : (
          view.caches.some((c) => c.by !== null) && <p className="soft">A cache hidden by a player only turns up if you are digging for it. Pick it here first.</p>
        )}
        {listed.map((c) => (
          <div key={c.id} className={`card ${c.id === showing ? 'focus' : ''}`}>
            <div className="head">
              <span>
                No. {c.no} ·{' '}
                {c.level > 0 ? (
                  <b className={`lvl l${c.level}`}>{`${levelName(c.level)} · ${pointsFor(c.level, false)} pts`}</b>
                ) : c.mine ? (
                  `${c.tries === 1 ? '1 dig has' : `${c.tries} digs have`} looked for it`
                ) : (
                  `hidden by ${hiderOf(c)}`
                )}
              </span>
              <span className="tags">
                <Stars cache={c} />
                <Chip cache={c} />
              </span>
            </div>
            <div className="say">{c.riddle}</div>
            <Holds cache={c} />
            <div className="acts">
              {c.id === showing ? (
                <span className="now">{huntable(c) ? 'You are digging for this one' : 'Showing above the map'}</span>
              ) : (
                <button className="link" onClick={() => onShow(c.id)}>
                  {huntable(c) ? 'Dig for this one' : 'Show above the map'}
                </button>
              )}
              <button className="link" onClick={() => onBook(c.id)}>
                Logbook ({c.finds})
              </button>
              {(c.url || (c.by === null && view.postUrl)) && (
                <button className="link" onClick={() => navigateTo(c.url ?? view.postUrl ?? '')}>
                  Talk it over in the comments
                </button>
              )}
            </div>
          </div>
        ))}
        {more > 0 && (
          <button className="btn" onClick={() => setAll(true)}>
            Older riddles ({more})
          </button>
        )}
        {view.site.owner !== null && !view.site.yours && (
          <button className="link" onClick={onReport}>
            Report what is written on this island
          </button>
        )}
      </div>
    </Sheet>
  );
};

// ---- signing a logbook ----

/** Lines to sign with in one tap. The player can also write their own. */
const IDEAS = ['Thanks for the cache!', 'Clever riddle.', 'That one took me a while.'];

/**
 * Where a finder signs a cache's logbook. `note` is the line they have signed with, if
 * any. Once signed, the line can go under the cache's own post as a comment, but only
 * if they press the button for that.
 */
export const SignBox = ({ cache, note, onSigned }: { cache: CacheInfo; note: string | null; onSigned: (res: SignResponse) => void }) => {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const [posted, setPosted] = useState(false);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await call<SignResponse>('sign', { id: cache.id, note: text });
      setChanging(false);
      setPosted(false);
      onSigned(res);
    } catch (e) {
      showToast((e as Error).message);
    }
    setBusy(false);
  };
  const post = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await call<ShareResponse>('sign-post', { id: cache.id });
      setPosted(true);
      showToast({ text: 'Posted under the riddle', appearance: 'success' });
    } catch (e) {
      showToast((e as Error).message);
    }
    setBusy(false);
  };

  if (note !== null && !changing) {
    return (
      <div className="signed">
        <span className="note">“{note}”</span>
        <span className="acts">
          {cache.url &&
            (posted ? (
              <span className="now">Posted under the riddle</span>
            ) : (
              <button className="link" disabled={busy} onClick={() => void post()}>
                Post it as my comment under the riddle
              </button>
            ))}
          <button
            className="link"
            onClick={() => {
              setText(note);
              setChanging(true);
            }}
          >
            Change
          </button>
        </span>
      </div>
    );
  }
  return (
    <form
      className="signbox"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="ideas">
        {IDEAS.map((idea) => (
          <button type="button" key={idea} onClick={() => setText(idea)}>
            {idea}
          </button>
        ))}
      </div>
      <div className="send">
        <input
          className="field"
          value={text}
          maxLength={NOTE_MAX}
          placeholder="Sign the logbook…"
          aria-label="Your line in the logbook"
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn teal small narrow" disabled={busy || text.trim().length < NOTE_MIN}>
          Sign
        </button>
      </div>
    </form>
  );
};

// ---- one cache's logbook: who found it, in order, and what they wrote ----
export const Logbook = ({
  id,
  me,
  starLeft,
  onStar,
  onPlayer,
  onSigned,
  onReport,
  onClose,
}: {
  id: string;
  me: string | null;
  /** This player still has today's star to give. */
  starLeft: boolean;
  /** Gives the riddle their star. Resolves true if it was given. */
  onStar: (id: string) => Promise<boolean>;
  onPlayer: (name: string) => void;
  onSigned: (res: SignResponse) => void;
  /** Reports a line in this logbook to the moderators. */
  onReport: () => void;
  onClose: () => void;
}) => {
  const [book, setBook] = useState<LogbookResponse | null>(null);
  useEffect(() => {
    call<LogbookResponse>(`logbook?id=${encodeURIComponent(id)}`).then(setBook, (e: Error) => showToast(e.message));
  }, [id]);
  const mine = book?.entries.find((e) => e.username === me);
  return (
    <Sheet title={book ? `Logbook · No. ${book.cache.no}` : 'Logbook'} onClose={onClose}>
      <div className="scroll">
        {!book && <p className="soft">Opening the logbook…</p>}
        {book && (
          <>
            <div className="card">
              <div className="head">
                {book.cache.by && !book.cache.mine ? (
                  <button className="link" onClick={() => onPlayer(book.cache.by ?? '')}>
                    Hidden by u/{book.cache.by}
                  </button>
                ) : (
                  <span>Hidden by {hiderOf(book.cache)}</span>
                )}
                <span className="tags">
                  <Stars cache={book.cache} />
                  <Chip cache={book.cache} />
                </span>
              </div>
              <div className="say">{book.cache.riddle}</div>
              <Holds cache={book.cache} />
              {book.cache.url && (
                <div className="acts">
                  <button className="link" onClick={() => navigateTo(book.cache.url ?? '')}>
                    Talk it over in the comments
                  </button>
                </div>
              )}
            </div>
            {mine && (
              <StarButton
                cache={book.cache}
                left={starLeft}
                compact
                onStar={async (cid) => {
                  const ok = await onStar(cid);
                  if (ok) setBook({ ...book, cache: { ...book.cache, stars: book.cache.stars + 1, starred: true } });
                  return ok;
                }}
              />
            )}
            {mine && (
              <SignBox
                cache={book.cache}
                note={mine.note}
                onSigned={(res) => {
                  setBook(res.book);
                  onSigned(res);
                }}
              />
            )}
            {book.entries.length === 0 && (
              <p>
                Nobody has found this cache yet.{' '}
                {book.cache.by === null ? `The first to find it gets ${pointsFor(book.cache.level, true)} points.` : 'The first to find it goes at the top for good.'}
              </p>
            )}
            {book.entries.map((e) => (
              <div key={e.username} className={`rank log ${e.username === me ? 'you' : ''}`}>
                <span className="n">{e.place}</span>
                <Face url={e.avatar} name={e.username} />
                <span className="who">
                  <span className="line">
                    <button className="name" onClick={() => onPlayer(e.username)}>
                      u/{e.username}
                    </button>
                    <Pill title={e.title} short />
                  </span>
                  {e.note && <span className="note">“{e.note}”</span>}
                </span>
                {e.first && <span className="first">First</span>}
              </div>
            ))}
            {book.cache.finds > book.entries.length && <p className="soft">The first {book.entries.filter((e) => e.username !== me || e.place <= 50).length} of {book.cache.finds} finders.</p>}
            {book.cache.by !== null && book.cache.tries > 0 && (
              <p className="soft">
                {book.cache.tries === 1 ? '1 dig has' : `${book.cache.tries} digs have`} looked for it.
              </p>
            )}
            {book.entries.some((e) => e.note && e.username !== me) && (
              <button className="link" onClick={onReport}>
                Report a line in this logbook
              </button>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
};

// ---- writing the riddle for a cache you are hiding ----

/** Ways into a riddle, shown one at a time in the empty box. */
const OPENERS = [
  'Where the door nobody locks faces the sea, count three steps toward the lamp…',
  'I am as far past the well as the well is past the scarecrow…',
  'Stand where the cannon would hit if it ever fired. Then turn your back on the sea…',
  'One lies, one sleeps, one sings. Dig two steps behind the one that sings…',
];

/** Something standing near the spot, as the player sees it: its drawing, its name, and how far off it is. */
export type Nearby = {
  kind: LandmarkKind;
  name: string;
  steps: number;
  lit: boolean;
  tint?: Tint;
  west?: boolean;
  /** Why a finder can't see what the hider sees here, if they can't: it is off the chart, or only its colour is. */
  unseen: string | null;
};

const sketches = new Map<string, string>();
const Sketch = ({ thing }: { thing: Nearby }) => {
  const key = `${thing.kind}:${thing.lit ? (thing.tint ?? '') : 'ink'}:${thing.west ? 'w' : 'e'}`;
  const { sprite, scale } = boxed(thing.west ? flipped(THING_SPRITES[thing.kind]) : THING_SPRITES[thing.kind]);
  let url = sketches.get(key);
  if (url === undefined) sketches.set(key, (url = spriteUrl(sprite, thing.lit ? (thing.tint ? TINTS[thing.tint] : undefined) : fogged(thing.kind))));
  return <img className="px" src={url} alt="" style={{ width: widthOf(sprite) * scale, height: sprite.length * scale }} />;
};

export const HideSheet = ({
  busy,
  near,
  onBury,
  onClose,
}: {
  busy: boolean;
  near: Nearby[];
  onBury: (riddle: string) => void;
  onClose: () => void;
}) => {
  const [text, setText] = useState('');
  const [opener] = useState(() => OPENERS[Math.floor(Math.random() * OPENERS.length)] ?? OPENERS[0]);
  const length = text.trim().length;
  return (
    <Sheet title="Write its riddle" onClose={onClose}>
      <div className="scroll">
        <p>Lead a finder to your spot by what stands on the island. A riddle can’t name the square.</p>
        {near.length > 0 && (
          <div className="near">
            <span className="soft">Near your spot</span>
            <div className="things">
              {near.map((n, i) => (
                <span key={i} className="thing">
                  <span className="art">
                    <Sketch thing={n} />
                  </span>
                  <span>{n.name}</span>
                  {n.unseen ? <i className="unseen">{n.unseen}</i> : <i>{n.steps === 1 ? '1 step' : `${n.steps} steps`}</i>}
                </span>
              ))}
            </div>
            {near.some((n) => n.unseen) && <span className="soft">The ones in red a finder has to uncover first.</span>}
          </div>
        )}
        <textarea className="field" rows={4} maxLength={RIDDLE_MAX} value={text} placeholder={opener} aria-label="Your riddle" onChange={(e) => setText(e.target.value)} />
        <p className="soft">
          {length} of {RIDDLE_MAX} letters. It becomes a post of its own. Each finder earns you a royalty, and a star from one earns another.
{' '}Once somebody finds it, it stays buried for good.
        </p>
        <button className="btn dig" disabled={busy || length < RIDDLE_MIN} onClick={() => onBury(text)}>
          {busy ? 'Burying…' : 'Bury the cache and post the riddle'}
          {!busy && <span className="sub">The riddle is posted here from your own account</span>}
        </button>
      </div>
    </Sheet>
  );
};

// ---- placing a thing on your own island ----

/**
 * The things a player may put on their island: the kinds in their field guide, and the
 * kinds the island came with. Pick one, say how it stands, and it goes on the picked square.
 */
export const Pieces = ({
  me,
  site,
  busy,
  onPlace,
  onClose,
}: {
  me: Me;
  site: SiteView;
  busy: boolean;
  onPlace: (kind: LandmarkKind) => void;
  onClose: () => void;
}) => {
  const [picked, setPicked] = useState<LandmarkKind | null>(null);
  const pictures = useMemo(
    () =>
      LANDMARK_KINDS.filter((kind, i) => kind !== 'bridge' && (me.guide[i] === '1' || (site.came ?? []).includes(kind))).map((kind) => {
        const { sprite, scale } = boxed(THING_SPRITES[kind]);
        return { kind, url: spriteUrl(sprite), w: widthOf(sprite) * scale, h: sprite.length * scale };
      }),
    [me.guide, site.came]
  );
  const full = site.landmarks.length >= MAX_THINGS;
  return (
    <Sheet title="Place a thing" onClose={onClose}>
      <div className="scroll">
        <p className="soft">
          {pictures.length} of {LANDMARK_KINDS.length} kinds are yours to place. They are the ones in your field guide and the ones your island came with. Uncover more on other islands.
        </p>
        <button className="btn teal" disabled={busy || !picked || full} onClick={() => picked && onPlace(picked)}>
          {full ? `An island has room for ${MAX_THINGS} things` : picked ? `Place the ${THINGS[picked].name.toLowerCase()}` : 'Pick a thing'}
        </button>
        <div className="guide">
          {pictures.map((p) => (
            <button key={p.kind} className={`got ${picked === p.kind ? 'on' : ''}`} onClick={() => setPicked(p.kind)} aria-label={THINGS[p.kind].name}>
              <img className="px" src={p.url} alt="" style={{ width: p.w, height: p.h }} loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
};

/** A keepsake's name as it reads in a sentence ("a scallop shell", "an acorn"). */
const aThing = (name: string): string => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;

// ---- writing on a thing of your own island ----
export const ThingSheet = ({
  name,
  says,
  sealed,
  busy,
  onWrite,
  onClose,
}: {
  name: string;
  /** What is written on it now, and whether only a player who has uncovered the thing can read it. */
  says: string;
  sealed: boolean;
  busy: boolean;
  onWrite: (says: string, sealed: boolean) => void;
  onClose: () => void;
}) => {
  const [text, setText] = useState(says);
  const [shut, setShut] = useState(sealed);
  const same = text.trim() === says && shut === sealed;
  return (
    <Sheet title={`Write on the ${name.toLowerCase()}`} onClose={onClose}>
      <div className="scroll">
        <p className="soft">A sign, a name, a clue for your riddle. Anyone who taps it can read it.</p>
        <textarea className="field" rows={3} value={text} maxLength={WORDS_MAX} placeholder="What should it say?" aria-label="What is written on it" autoFocus onChange={(e) => setText(e.target.value)} />
        <div className="ticks">
          <label>
            <input type="checkbox" checked={shut} onChange={(e) => setShut(e.target.checked)} /> Only readable after a dig beside it
          </label>
        </div>
        <button className="btn teal" disabled={busy || same} onClick={() => onWrite(text, shut && text.trim() !== '')}>
          {text.trim() === '' && says !== '' ? 'Rub it out' : 'Write it'}
        </button>
      </div>
    </Sheet>
  );
};

// ---- picking an island of your own ----

/** A site as a view with nothing else in it: for drawing an island nobody has set foot on yet. */
const bareView = (site: SiteView): View => ({
  site,
  dug: [],
  tried: [],
  misses: [],
  caches: [],
  me: null,
  own: 0,
  back: false,
  fresh: 0,
  focus: null,
  diggers: 0,
  chief: null,
  subreddit: '',
  postUrl: null,
  following: false,
  afloat: 0,
  news: null,
  nextIn: 0,
});

/**
 * Where a player picks the island that will be theirs: three to look through, each
 * shown whole and moving, with others on asking. One tap settles it.
 */
export const Settle = ({ onSettled, onClose }: { onSettled: (home: View) => void; onClose: () => void }) => {
  const [offered, setOffered] = useState<View[] | null>(null);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(true);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  const load = (again: boolean) => {
    call<OfferResponse>(`isle/offer${again ? '?again=1' : ''}`).then(
      (o) => {
        setOffered(o.sites.map(bareView));
        setAt(0);
        setBusy(false);
      },
      (e: Error) => {
        showToast(e.message);
        setBusy(false);
      }
    );
  };
  useEffect(() => load(false), []);

  const shown = offered?.[at];
  const box = useMemo(() => (shown ? cardBounds(shown) : null), [shown]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !shown || !box) return;
    const paint = (t: number) => drawChart(ctx, shown, box.w, box.h, -box.x, -box.y, null, t);
    paint(0);
    if (CALM) return;
    const id = setInterval(() => paint(performance.now() / 1000), 83);
    return () => clearInterval(id);
  }, [shown, box]);

  const settle = async () => {
    if (busy || !shown) return;
    setBusy(true);
    try {
      onSettled(await call<View>('isle/settle', { pick: at }));
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t settle there. Try again');
      setBusy(false);
    }
  };

  const land = shown ? [...shown.site.tiles].filter((t) => t !== '~').length : 0;
  const things = shown?.site.landmarks.length ?? 0;
  return (
    <Sheet title="Pick your island" onClose={onClose}>
      <div className="scroll">
        <p>It is yours for good. You bury your caches on it, and other players sail there to find them.</p>
        {!shown && <p className="soft">Looking for islands nobody has claimed…</p>}
        {shown && box && offered && (
          <div className="settle">
            <div className="pick">
              <button className="turn" aria-label="Previous island" disabled={at === 0} onClick={() => setAt(at - 1)}>
                ‹
              </button>
              <canvas ref={canvas} className="px" width={box.w} height={box.h} role="img" aria-label={`${shown.site.name}, a ${WORLD_NAMES[shown.site.theme].toLowerCase()} island`} />
              <button className="turn" aria-label="Next island" disabled={at >= offered.length - 1} onClick={() => setAt(at + 1)}>
                ›
              </button>
            </div>
            <div className="what">
              <b>{shown.site.name}</b>
              <span>
                {WORLD_NAMES[shown.site.theme]} · {land} squares of land · {things} things to write riddles about
              </span>
              <span className="dots" aria-hidden="true">
                {offered.map((_, i) => (
                  <i key={i} className={i === at ? 'on' : ''} />
                ))}
              </span>
            </div>
          </div>
        )}
        <div className="row">
          <button
            className="btn narrow"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              load(true);
            }}
          >
            Three others
          </button>
          <button className="btn teal" disabled={busy || !shown} onClick={() => void settle()}>
            {shown ? `Settle on ${shown.site.name}` : 'Settle here'}
          </button>
        </div>
      </div>
    </Sheet>
  );
};

// ---- ranks ----
const BOARDS: { id: Board | 'riddles'; name: string }[] = [
  { id: 'today', name: 'Today' },
  { id: 'all', name: 'All time' },
  { id: 'hiders', name: 'Hiders' },
  { id: 'riddles', name: 'Riddles' },
];

/** One riddle on the riddles board: the riddle itself, who wrote it and where, and its stars. */
const RiddleCard = ({ row, crowned, onBook, onPlayer, onSail }: { row: RiddleRow; crowned?: boolean; onBook: (id: string) => void; onPlayer: (name: string) => void; onSail: (id: string) => void }) => (
  <div className={`card ${crowned ? 'crowned' : ''}`}>
    <div className="head">
      <span>
        {crowned ? 'Riddle of the day' : `No. ${row.cache.no}`} · {row.island}
      </span>
      <span className="stars">★ {row.stars}</span>
    </div>
    <div className="say">{row.cache.riddle}</div>
    <div className="acts">
      {row.cache.by && !row.cache.mine ? (
        <button className="link" onClick={() => onPlayer(row.cache.by ?? '')}>
          u/{row.cache.by}
        </button>
      ) : (
        <span className="now">{row.cache.mine ? 'Yours' : ''}</span>
      )}
      <button className="link" onClick={() => onBook(row.cache.id)}>
        Logbook ({row.cache.finds})
      </button>
      {!row.cache.gone && !row.cache.mine && !row.cache.found && (
        <button className="link" onClick={() => onSail(row.cache.site)}>
          Sail there
        </button>
      )}
    </div>
  </div>
);

/** The riddles finders gave the most stars this week, under the latest riddle of the day. */
const RiddleBoard = ({ onBook, onPlayer, onSail }: { onBook: (id: string) => void; onPlayer: (name: string) => void; onSail: (id: string) => void }) => {
  const [data, setData] = useState<RiddlesResponse | null>(null);
  useEffect(() => {
    call<RiddlesResponse>('riddles').then(setData, (e: Error) => showToast(e.message));
  }, []);
  if (!data) return <p className="soft">Counting stars…</p>;
  const rest = data.rows.filter((r) => r.cache.id !== data.laurel?.cache.id);
  return (
    <>
      {data.laurel && <RiddleCard row={data.laurel} crowned onBook={onBook} onPlayer={onPlayer} onSail={onSail} />}
      {rest.map((r) => (
        <RiddleCard key={r.cache.id} row={r} onBook={onBook} onPlayer={onPlayer} onSail={onSail} />
      ))}
      {!data.laurel && rest.length === 0 && <p>No stars yet. Solve a riddle a player wrote and give it yours.</p>}
      <p className="soft">One star a day, for a riddle you solved. The day’s most-starred riddle is the riddle of the day.</p>
    </>
  );
};

export const Ranks = ({ me, onPlayer, onBook, onSail, onClose }: { me: string | null; onPlayer: (name: string) => void; onBook: (id: string) => void; onSail: (id: string) => void; onClose: () => void }) => {
  const [board, setBoard] = useState<Board | 'riddles'>('today');
  const [loaded, setLoaded] = useState<{ board: string; data: RanksResponse } | null>(null);
  const data = loaded?.board === board ? loaded.data : null;
  useEffect(() => {
    if (board === 'riddles') return;
    let live = true;
    call<RanksResponse>(`ranks?board=${board}`).then(
      (d) => live && setLoaded({ board, data: d }),
      (e: Error) => showToast(e.message)
    );
    return () => {
      live = false;
    };
  }, [board]);
  return (
    <Sheet title="Ranks" onClose={onClose}>
      <div className="scroll">
        <div className="tabs" role="tablist">
          {BOARDS.map((b) => (
            <button key={b.id} role="tab" aria-selected={board === b.id} className={board === b.id ? 'on' : ''} onClick={() => setBoard(b.id)}>
              {b.name}
            </button>
          ))}
        </div>
        {board === 'riddles' && <RiddleBoard onBook={onBook} onPlayer={onPlayer} onSail={onSail} />}
        {board !== 'riddles' && !data && <p className="soft">{board === 'hiders' ? 'Counting royalties…' : 'Counting points…'}</p>}
        {data && data.rows.length === 0 && (
          <p>
            {board === 'hiders'
              ? 'No royalties yet. Hide a cache that somebody finds and this board is yours.'
              : board === 'today'
                ? 'No points on today’s island yet. Find a cache there and this board is yours.'
                : 'No points yet. Find a cache and this board is yours.'}
          </p>
        )}
        {data?.rows.map((r) => (
          <div key={r.username} className={`rank ${r.username === me ? 'you' : ''}`}>
            <span className="n">{r.rank}</span>
            <Face url={r.avatar} name={r.username} />
            <span className="who">
              <span className="line">
                <button className="name" onClick={() => onPlayer(r.username)}>
                  u/{r.username}
                </button>
                <Pill title={r.title} short />
              </span>
            </span>
            <span className="pts">{r.points}</span>
          </div>
        ))}
        {data?.you && !data.rows.some((r) => r.username === me) && (
          <div className="rank you">
            <span className="n">{data.you.rank}</span>
            <Face url={null} name={data.you.username} />
            <span className="who">
              <span className="line">
                <b>u/{data.you.username}</b>
                <Pill title={data.you.title} short />
              </span>
            </span>
            <span className="pts">{data.you.points}</span>
          </div>
        )}
        {board !== 'riddles' && (
          <p className="soft">
            {board === 'hiders'
              ? 'A royalty from each player who finds a cache of yours, and another if they give it their star. Once a week from each.'
              : `The Keeper’s riddles give ${POINTS.find} points for an easy one, ${POINTS.find * 2} for a tricky one, ${POINTS.find * 3} for a hard one, and ${POINTS.first / POINTS.find} times that to whoever is first. ${POINTS.find} for a player’s cache.`}
          </p>
        )}
      </div>
    </Sheet>
  );
};

// ---- an island's three digs are used: how it went, and where there is more to dig ----
export const DayDone = ({
  view,
  me,
  onShare,
  onFollow,
  onMap,
  onVisit,
  onHome,
  onMore,
  onClose,
}: {
  view: View;
  me: Me;
  onShare: () => void;
  onFollow: () => void;
  /** To the map of the Keeper's islands. */
  onMap: () => void;
  /** To another player's island, and to the player's own. */
  onVisit: () => void;
  onHome: () => void;
  /** To the player's own page. */
  onMore: () => void;
  onClose: () => void;
}) => {
  const keepers = view.caches.filter((c) => c.by === null);
  const foundHere = keepers.filter((c) => c.found).length;
  const points = earnedOn(view.caches, me.username);
  // Where there is more to dig. On the Keeper's side: islands never dug on have three digs each, and a spare dig
  // goes back to one that isn't cleared. On the players' side: their islands have digs of their own, and the
  // player's own island can take a cache. Both are always offered, so the way to what other players made is
  // never behind however many of the Keeper's islands there are.
  const spares = me.behind > 0 ? me.sparesLeft : 0;
  const visits = view.afloat > 0 ? me.visitsLeft : 0;
  const keeperSide = view.fresh > 0 || spares > 0;
  return (
    <Sheet title="That’s your three digs here" onClose={onClose}>
      <div className="scroll">
        <p>
          You found {foundHere} of {keepers.length} caches on {view.site.name} and earned {points} {points === 1 ? 'point' : 'points'}.
        </p>
        {view.chief && (
          <p className="soft">
            {view.chief.username === me.username
              ? `${view.site.name} carries your name because you charted ${view.chief.squares} squares of it first.`
              : `u/${view.chief.username} charted ${view.chief.squares} squares of it first, the most of anyone, so it carries their name.`}
          </p>
        )}
        {me.next && <NextUp goal={me.next} />}
        <p className="soft">
          {foundHere === keepers.length
            ? 'Every cache here is found. '
            : !view.back
              ? `Come back tomorrow with a spare dig. You get ${inWords(SPARES_PER_DAY)} a day. `
              : me.sparesLeft > 0
                ? 'You can dig on here with a spare dig. '
                : 'No spare digs left today. '}
          A new island in {fmtCountdown(view.nextIn)}.
        </p>
        {(keeperSide || visits > 0 || me.hidesLeft > 0) && (
          <div className="row">
            {view.fresh > 0 ? (
              <button className="btn teal" onClick={onMap}>
                {view.fresh === 1 ? '1 more island' : `${view.fresh} more islands`}
                <span className="sub">three digs on each</span>
              </button>
            ) : spares > 0 ? (
              <button className="btn teal" onClick={onMap}>
                {spares === 1 ? '1 spare dig' : `${spares} spare digs`}
                <span className="sub">to go back to an island</span>
              </button>
            ) : null}
            {visits > 0 ? (
              <button className={`btn ${keeperSide ? '' : 'teal'}`} onClick={onVisit}>
                {visits === 1 ? '1 more dig' : `${visits} more digs`}
                <span className="sub">on players’ islands</span>
              </button>
            ) : me.hidesLeft > 0 ? (
              <button className={`btn ${keeperSide ? '' : 'teal'}`} onClick={onHome}>
                {me.isle ? 'Bury a cache' : 'Settle your island'}
                {keeperSide && <span className="sub">{me.isle ? 'on your own island' : 'and bury caches on it'}</span>}
              </button>
            ) : null}
          </div>
        )}
        <div className="row">
          <button className="btn" onClick={onShare}>
            Comment my result
            <span className="sub">from your account</span>
          </button>
          {!view.following && view.subreddit && (
            <button className="btn" onClick={onFollow}>
              Follow r/{view.subreddit}
              <span className="sub">a new island every day</span>
            </button>
          )}
        </div>
        <button className="link" onClick={onMore}>
          Your titles, keepsakes and caches
        </button>
      </div>
    </Sheet>
  );
};

// ---- you: the title you wear, your ladders, your keepsakes, and the caches you hid ----
export const Profile = ({
  me,
  start = 'titles',
  onWear,
  onBook,
  onSail,
  onRanks,
  onClose,
}: {
  me: Me;
  start?: Tab;
  onWear: (choice: string) => void;
  onBook: (id: string) => void;
  /** To the island a solved riddle's cache is on. */
  onSail: (id: string) => void;
  /** To the leaderboards. */
  onRanks: () => void;
  onClose: () => void;
}) => {
  const [tab, setTab] = useState<Tab>(start);
  const [choosing, setChoosing] = useState(false);
  const [caches, setCaches] = useState<Kept[] | null>(null);
  // Under Caches: the riddles they solved, and the caches they hid.
  const [shelf, setShelf] = useState<'solved' | 'hidden'>('solved');
  const [found, setFound] = useState<Kept[] | null>(null);
  useEffect(() => {
    if (tab !== 'caches') return;
    call<PlayerResponse>(`player?u=${encodeURIComponent(me.username)}`).then(
      (p) => setCaches(p.caches),
      (e: Error) => showToast(e.message)
    );
    call<SolvedResponse>('solved').then(
      (r) => setFound(r.rows),
      (e: Error) => showToast(e.message)
    );
  }, [tab, me.username]);
  // Every title they could wear: the top of each ladder they are on, and each feat they hold.
  const choices = wearable(me, me.badges);
  // A page shows up once there is something on it: a new player has titles to earn and nothing else yet.
  const tabs: Tab[] = ['titles', ...(me.kinds > 0 ? (['keeps'] as const) : []), ...(me.seen > 0 ? (['guide'] as const) : []), ...(me.finds > 0 || me.hides > 0 ? (['caches'] as const) : [])];
  return (
    <Sheet title={`u/${me.username}`} onClose={onClose}>
      <div className="scroll">
        <div className="wearing">
          <Crest title={me.title} />
          <div className="worn">
            <span className="line">
              <Pill title={me.title} />
              {choices.length > 1 && (
                <button className="link" onClick={() => setChoosing(!choosing)}>
                  {choosing ? 'Done' : 'Change'}
                </button>
              )}
            </span>
            <span className="soft">{me.title ? tally(me) : 'Find a cache to earn your first title. It becomes your flair here.'}</span>
          </div>
        </div>
        {choosing && (
          <div className="choices">
            <p className="soft">The title you wear is shown beside your name, and it is your flair on Reddit.</p>
            {choices.map((t) => (
              <button key={t.id} className={t.id === me.title?.id ? 'on' : ''} onClick={() => onWear(t.kind === 'feat' ? t.id : t.kind)} aria-label={`Wear ${t.text}`}>
                <Pill title={t} />
              </button>
            ))}
          </div>
        )}
        <button className="btn" onClick={onRanks}>
          Leaderboards
          <span className="sub">{me.rank ? `You are number ${me.rank} among the finders` : 'Finders, hiders and the best riddles'}</span>
        </button>
        <Tabs tab={tab} only={tabs} onTab={setTab} />
        {tab === 'titles' && (
          <>
            {me.next && <NextUp goal={me.next} />}
            <Titles card={me} />
          </>
        )}
        {tab === 'keeps' && <Collection card={me} own />}
        {tab === 'guide' && <Guide card={me} own />}
        {tab === 'caches' && (
          <>
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={shelf === 'solved'} className={shelf === 'solved' ? 'on' : ''} onClick={() => setShelf('solved')}>
                Solved ({me.finds})
              </button>
              <button role="tab" aria-selected={shelf === 'hidden'} className={shelf === 'hidden' ? 'on' : ''} onClick={() => setShelf('hidden')}>
                Hidden ({me.hides})
              </button>
            </div>
            {shelf === 'solved' ? (
              <Shelf caches={found} own={false} none="No riddle solved yet. Every cache you find is listed here with its riddle." onBook={onBook} onSail={onSail} />
            ) : (
              <Shelf caches={caches} own onBook={onBook} />
            )}
          </>
        )}
      </div>
    </Sheet>
  );
};

// ---- another player: the title they wear, their ladders, their keepsakes, and the caches they hid ----
export const PlayerSheet = ({ name, onBook, onSail, onClose }: { name: string; onBook: (id: string) => void; onSail: (id: string) => void; onClose: () => void }) => {
  const [page, setPage] = useState<PlayerResponse | null>(null);
  const [tab, setTab] = useState<Tab>('caches');
  useEffect(() => {
    call<PlayerResponse>(`player?u=${encodeURIComponent(name)}`).then(setPage, (e: Error) => showToast(e.message));
  }, [name]);
  return (
    <Sheet title={`u/${name}`} onClose={onClose}>
      <div className="scroll">
        {!page && <p className="soft">Looking them up…</p>}
        {page && (
          <>
            <div className="wearing">
              <Crest title={page.player.title} />
              <div className="worn">
                <span className="line">
                  <Pill title={page.player.title} />
                </span>
                <span className="soft">{tally(page.player)}</span>
              </div>
            </div>
            {page.isle && (
              <button className="btn teal" onClick={() => onSail(page.isle?.id ?? '')}>
                Sail to their island
                <span className="sub">{page.isle.name}</span>
              </button>
            )}
            <Tabs tab={tab} onTab={setTab} />
            {tab === 'titles' && <Titles card={page.player} />}
            {tab === 'keeps' && <Collection card={page.player} own={false} />}
            {tab === 'guide' && <Guide card={page.player} own={false} />}
            {tab === 'caches' && <Shelf caches={page.caches} own={false} onBook={onBook} />}
          </>
        )}
      </div>
    </Sheet>
  );
};

// ---- you dug up a cache ----
/**
 * The moment of a find, and nothing else: the chest, the points, and what was inside.
 * A title is named if the find earned one, and the next title only if it is one step
 * away. Signing the logbook is a button here, and happens in the logbook.
 */
export const FoundCard = ({
  found,
  titles,
  next,
  starLeft,
  onStar,
  onSign,
  onClose,
}: {
  found: Found;
  /** Titles this dig earned, by id. */
  titles: string[];
  next: Goal | null;
  /** This player still has today's star, and how to give it to this riddle. */
  starLeft: boolean;
  onStar: (id: string) => Promise<boolean>;
  /** To the cache's logbook, to sign it. */
  onSign: () => void;
  onClose: () => void;
}) => {
  const [art] = useState(() => ({ chest: FX.chest.map((f) => spriteUrl(f)), coin: spriteUrl(FX.coin[0] ?? CHEST_OPEN), w: widthOf(FX.chest[0] ?? CHEST_OPEN), h: (FX.chest[0] ?? CHEST_OPEN).length }));
  const { cache, inside } = found;
  const rare = cache.rare;
  // The chest stands ajar for a moment, then throws its lid back. What was inside is shown after that.
  const [wide, setWide] = useState(CALM);
  useEffect(() => {
    sound.find(found.first, CALM ? 0 : 0.1);
    if (inside && isKeepsake(inside.id)) sound.keepsake(KEEPSAKES.find((k) => k.id === inside.id)?.rarity ?? 'common', CALM ? 0.5 : 1.05);
    if (titles.length > 0) sound.title(1.7);
    if (CALM) return;
    const id = setTimeout(() => setWide(true), 330);
    return () => clearTimeout(id);
    // Once, when the card comes up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // What else this find did, in as few words as it takes.
  const also = [found.extra ? 'No points this time. Only your first find of a player’s cache each day scores.' : ''].filter(Boolean);
  return (
    <div className="veil mid" onClick={onClose}>
      <div className={`found-card ${wide ? 'wide' : ''}`} role="dialog" aria-label="Cache found" onClick={(e) => e.stopPropagation()}>
        <div className={`trove ${rare ? 'rare' : ''}`}>
          <span className="rays" />
          <img className="px chest" src={art.chest[wide ? 2 : 1]} alt="" style={{ width: art.w * 3, height: art.h * 3 }} />
          {wide && !CALM && Array.from({ length: 8 }, (_, i) => <img key={i} className="px coin" src={art.coin} alt="" style={{ width: 14, height: 14 }} />)}
        </div>
        <h2>{found.first ? 'First to find!' : 'Cache found'}</h2>
        {found.points > 0 && <div className="gain">+{found.points} points</div>}
        {inside && isKeepsake(inside.id) && (
          <div className={`inside ${rare ? 'rare' : ''}`}>
            <Keepsake id={inside.id} scale={4} />
            <span>
              <b>Inside was {aThing(keepsakeName(inside.id))}</b>
              <span>
                {rare ? 'Rare. ' : ''}
                {inside.fresh ? `Your first one. That makes ${inside.kinds} of ${KEEPSAKES.length} keepsakes` : `You now have ${inside.count} of these`}
              </span>
            </span>
          </div>
        )}
        <p className="soft">
          No. {cache.no}, hidden by {hiderOf(cache)}. You are {found.first ? 'first' : nth(cache.finds)} in its logbook. {also.join(' ')}
        </p>
        <StarButton cache={cache} left={starLeft} onStar={onStar} />
        {titles.length > 0 && (
          <div className="earned">
            <span>{titles.length === 1 ? 'New title' : 'New titles'}</span>
            {titles.map((t) => (
              <Pill key={t} title={bareTitle(t)} />
            ))}
          </div>
        )}
        {next && next.need - next.have === 1 && (
          <p className="soft">
            One more to go for {next.name}: {next.how.toLowerCase()}.
          </p>
        )}
        <div className="row" style={{ width: '100%' }}>
          <button className="btn" onClick={onSign}>
            Sign the logbook
          </button>
          <button className="btn dig" onClick={onClose}>
            Keep going
          </button>
        </div>
      </div>
    </div>
  );
};
