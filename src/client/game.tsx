import './fonts';
import './index.css';

import { navigateTo, showLoginPrompt, showToast } from '@devvit/web/client';
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { DigResponse, FollowResponse, Found, HideResponse, ShareResponse, SignResponse, StarResponse, View, WearResponse } from '../shared/api';
import { levelName, pointsFor, titleName } from '../shared/rules';
import { H, LANDMARK_KINDS, W, cellAt, footprint, inGrid, nameOf, spanOf, standing, steps, xOf, yOf } from '../shared/site';
import type { LandmarkKind, Tint } from '../shared/site';
import { call } from './api';
import { Atlas } from './atlas';
import { appReady, interact, journeyEnded, journeyHeaders, startJourney } from './journey';
import { THING_SPRITES } from './curios';
import { CALM, FIND_BEATS, FIND_MS, MAP_H, MAP_W, artPixels, cameraFromChart, cellAtPoint, clampCamera, dragged, drawMap, cameraOn, homeCamera } from './map';
import type { Camera, MapState } from './map';
import { take } from './handoff';
import { Chip, DayDone, FoundCard, HideSheet, Logbook, Pieces, PlayerSheet, Profile, Ranks, Riddles, Settle, ThingSheet } from './sheets';
import type { Nearby } from './sheets';
import { isQuiet, setQuiet, sound } from './sound';
import { INKED, PIN, ROSE, SHOVEL, halved, spriteUrl, widthOf } from './sprites';
import { installUiArt } from './uiart';
import { asIt, digsOn, fmtCountdown, hiderOf, hintFor, huntable, leftToFind, olderOn, placeOf, seenOf, usedUp } from './words';

type Open = null | 'riddles' | 'ranks' | 'me' | 'done' | 'write' | 'atlas' | 'settle' | 'pieces' | 'thing' | { book: string } | { player: string };

/** A finger has to move this far, in screen pixels, before a touch is a drag of the map and not a tap on it. */
const DRAG_AFTER = 8;

/** How long the map is left alone after a dig, so the colour can be seen spreading from the hole before a card covers it. */
const REVEAL_MS = 800;

/** How long the word of what else a dig did (new in the field guide, squares charted) stays up. */
const BULLETIN_MS = 4200;

/**
 * A thing the player holds over their own island until they put it down: a new one
 * (`from` is null), or one that stands at `from` and is being moved. `cell` is where
 * it would stand. `kept` is true if a riddle of theirs was written while it stood there.
 * `west` is the way it faces now, and `faced` the way it faced when it was picked up.
 */
type Carry = { kind: LandmarkKind; west: boolean; hidden: boolean; tint?: Tint; from: number | null; kept: boolean; cell: number; faced: boolean };

/** What a dig did besides finding or not finding: the kinds of thing it added to the field guide, how many kinds that makes, and the squares it charted first. */
type Bulletin = { fresh: LandmarkKind[]; total: number; charted: number };

/** How far round a spot the hide sheet looks for things to write a riddle about, and how many it shows. */
const NEAR_STEPS = 7;
const NEAR_SHOWN = 4;

/** What happened to this player's caches while they were away, in one sentence. */
const whileAway = (news: NonNullable<View['news']>): string => {
  const stars = news.stars === 1 ? 'a star' : `${news.stars} stars`;
  if (news.finds === 0) return news.stars === 0 ? '' : news.stars === 1 ? 'A star for your riddle.' : `${news.stars} stars for your riddles.`;
  if (news.stars > 0) return `${news.finds === 1 ? '1 find' : `${news.finds} finds`} and ${stars} for your caches.`;
  return news.finds === 1 ? `u/${news.lastBy} found your cache.` : `Your caches were found ${news.finds} times.`;
};

/** The riddles in the order worth reading: this post's cache, then unsolved, then the rest. */
const ordered = (view: View) => {
  const weight = (id: string, found: boolean, mine: boolean) => (id === view.focus ? 0 : mine ? 3 : found ? 2 : 1);
  return [...view.caches].sort((a, b) => weight(a.id, a.found, a.mine) - weight(b.id, b.found, b.mine) || a.no - b.no);
};

/**
 * How big to draw the map. One art pixel is a whole number of the screen's own
 * pixels (not of CSS pixels), so the hatching and dither stay even on any phone.
 */
const useScale = () => {
  const [el, wrap] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(2);
  useEffect(() => {
    if (!el) return;
    const fit = () => {
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const most = Math.min((el.clientWidth - 12) / MAP_W, (el.clientHeight - 14) / MAP_H);
      const even = Math.max(1, Math.floor(most * dpr)) / dpr;
      // Unless that would shrink the map by more than a sixth: then fill the space instead.
      setScale(even >= most * 0.84 ? even : most);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return { wrap, scale };
};

export const Game = () => {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  /** On the player's own island: the thing they are holding over the map, until they put it down. */
  const [carry, setCarry] = useState<Carry | null>(null);
  const [busy, setBusy] = useState(false);
  /** The thing (by its square) whose Remove button has been pressed once: the second press takes it away. */
  const [sure, setSure] = useState<number | null>(null);
  /** Which of the two maps the world map opens on, when it isn't the one the island in view is on. */
  const [mapTab, setMapTab] = useState<'players' | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [found, setFound] = useState<Found[]>([]);
  /** Titles the last dig earned, shown on the card for what it found. */
  const [earned, setEarned] = useState<string[]>([]);
  /** The riddle showing above the map, by cache id. With none picked, the first one worth reading shows. */
  const [pick, setPick] = useState<string | null>(null);
  const [news, setNews] = useState<View['news']>(null);
  const [bulletin, setBulletin] = useState<Bulletin | null>(null);
  /** Which page of the player's own sheet to open on. */
  const [page, setPage] = useState<'titles' | 'guide'>('titles');
  const [quiet, setQuietNow] = useState(isQuiet);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const state = useRef<MapState | null>(null);
  /** Which part of the island is in view. Kept out of React's state so dragging doesn't re-render the screen. */
  const cam = useRef<{ site: string; at: Camera } | null>(null);
  /** `held` is a thing the press landed on (the one in hand, or one standing there), and how far from its own square. */
  const drag = useRef<{ id: number; x: number; y: number; from: Camera; moved: boolean; chart: boolean; held: { lift: Carry | null; dx: number; dy: number } | null } | null>(null);
  /** Set when the map has to be drawn again before its next tick. */
  const redraw = useRef(false);
  const started = useRef(false);
  /** Set by the dig that used the last of an island's own three and found something: the island is summed up once the find has been shown. */
  const summing = useRef(false);
  const { wrap, scale } = useScale();
  const [art] = useState(() => {
    installUiArt();
    return { shovel: spriteUrl(SHOVEL), rose: spriteUrl(ROSE, { ...INKED, k: '#fff3d6' }) };
  });

  useEffect(() => {
    call<View>('init').then(
      (v) => {
        // Opened from the post's preview in the feed: the game shows the riddle the preview showed. If a
        // spot was tapped there, it opens looking at that spot, with it picked.
        const from = take(v.site.id);
        if (from && v.caches.some((c) => c.id === from.riddle)) setPick(from.riddle);
        const spot = from?.cell ?? null;
        if (spot !== null && v.site.tiles[spot] !== undefined && v.site.tiles[spot] !== '~' && !v.site.yours && digsOn(v).left > 0) {
          cam.current = { site: v.site.id, at: cameraOn(spot) };
          setSel(spot);
        }
        setView(v);
        setNews(v.news);
        appReady();
      },
      (e: Error) => setError(e.message)
    );
  }, []);

  // ---- the riddle showing above the map ----
  // A player's island shows a few riddles at a time. The older ones are in the list of riddles, and one picked there shows here too.
  const riddles = useMemo(() => {
    if (!view) return [];
    const older = olderOn(view);
    return ordered(view).filter((r) => !older.has(r.id) || r.id === pick);
  }, [view, pick]);
  const riddle = riddles.find((r) => r.id === pick) ?? riddles[0];
  const shown = riddle ? riddles.indexOf(riddle) : 0;
  // A cache hidden by a player only turns up for a dig that looks for it: the one whose riddle is showing.
  const hunting = riddle && huntable(riddle) ? riddle : null;
  const target = hunting?.id ?? null;
  // On a player's island, a visitor hunting a riddle is shown the island as it was when that riddle was written.
  const asOf = view && hunting && view.site.owner !== null ? hunting.at : null;
  const scene = useMemo(() => (view ? asIt(view, asOf) : null), [view, asOf]);
  // A thing being moved is in the player's hand, not on the ground where it stood.
  const lifted = carry?.from ?? null;
  const stage = useMemo(() => (scene && lifted !== null ? { ...scene, site: { ...scene.site, landmarks: scene.site.landmarks.filter((l) => l.cell !== lifted) } } : scene), [scene, lifted]);
  /** True if the thing in hand fits where it is held: land under all of it, and nothing else standing there. */
  const carryFits = useMemo(() => {
    if (!stage || !carry) return false;
    const taken = standing(stage.site.landmarks);
    return spanOf(carry.kind).on.every(([dx, dy]) => {
      const x = xOf(carry.cell) + dx;
      const y = yOf(carry.cell) + dy;
      return inGrid(x, y) && stage.site.tiles[cellAt(x, y)] !== '~' && !taken.has(cellAt(x, y));
    });
  }, [stage, carry]);

  // ---- the map ----
  useEffect(() => {
    if (!view || !stage) return;
    // A new island starts looking at where the player left off there; the same island keeps its place.
    if (cam.current?.site !== view.site.id) cam.current = { site: view.site.id, at: homeCamera(view) };
    const prev = state.current;
    const held = carry ? { kind: carry.kind, west: carry.west, ...(carry.tint ? { tint: carry.tint } : {}), cell: carry.cell, ok: carryFits } : null;
    state.current = { view: stage, cam: cam.current.at, sel: carry ? null : sel, hiding: view.site.yours, target, carry: held, frame: prev?.frame ?? 0, puff: prev?.puff ?? null };
    redraw.current = true;
    canvas.current?.setAttribute('data-cam', `${cam.current.at.x},${cam.current.at.y}`);
    // The scene follows from the island and the riddle being hunted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, sel, target, carry, carryFits]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const s = state.current;
      if (!s) return;
      // Things on the map move 20 times a second. A drag is drawn as soon as the screen can show it.
      const tick = now - last >= 50;
      if (!tick && !redraw.current) return;
      if (tick) {
        last = now;
        s.frame++;
      }
      redraw.current = false;
      drawMap(ctx, s);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // Runs once the map is on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view === null]);

  // What else the last dig did is shown once nothing covers the map, and then put away.
  const told = bulletin !== null && found.length === 0 && open === null;
  useEffect(() => {
    if (!told) return;
    if (bulletin && bulletin.fresh.length > 0) sound.chime();
    const id = setTimeout(() => setBulletin(null), BULLETIN_MS);
    return () => clearTimeout(id);
    // Only when it comes up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [told]);

  if (error) return <div className="screen-msg felt">{error}</div>;
  if (!view) return <div className="screen-msg felt">Unrolling the map…</div>;

  const me = view.me;
  // On their own island a player buries and doesn't dig. Everywhere else it is the other way round.
  const yours = view.site.yours;
  const digs = digsOn(view);
  const seen = seenOf(view);
  const land = (cell: number) => view.site.tiles[cell] !== '~';
  const dugHere = sel === null ? undefined : view.dug.find((d) => d.cell === sel);
  const lookedHere = sel !== null && target !== null && view.tried.some((t) => t.id === target && t.cell === sel);
  const mineHere = sel !== null && view.caches.some((c) => c.mine && c.cell === sel);
  // An old hole can be dug again, but only to look for a cache that hasn't been looked for there.
  const canDig = sel !== null && land(sel) && (target !== null ? !lookedHere : !dugHere && !mineHere);
  const canBury = yours && sel !== null && land(sel) && !mineHere;
  const hint = carry
    ? { text: carryFits ? 'Drag it where you want it, or tap a spot. Then put it down' : 'It doesn’t fit there. It needs free land under all of it' }
    : hintFor(scene ?? view, sel, hunting);
  // On their own island: the thing standing on the picked square, and their own cache buried in it.
  const thingHere = sel === null ? undefined : view.site.landmarks.find((l) => footprint(l).includes(sel));
  /** True if a riddle of the player's was written while this thing stood here: that riddle goes on showing it. */
  const inRiddle = (thing: { at?: number }) => view.caches.some((c) => c.mine && !c.gone && (thing.at ?? 0) <= c.at);
  /** Puts down the thing in hand where it is held. One put back where it stood is just let go. */
  const putDown = async () => {
    if (!carry || busy) return;
    if (carry.from === null) return void rebuild('isle/build', { op: 'place', cell: carry.cell, kind: carry.kind, west: carry.west, hidden: carry.hidden }, `${nameOf({ kind: carry.kind })} placed`);
    const moved = carry.cell !== carry.from;
    const turned = carry.west !== carry.faced;
    if (!moved && !turned) return setCarry(null);
    // Moved, turned round, or both: one after the other.
    setBusy(true);
    interact('build');
    try {
      let next: View | null = null;
      if (moved) next = await call<View>('isle/build', { op: 'move', from: carry.from, to: carry.cell });
      if (turned) next = await call<View>('isle/build', { op: 'turn', cell: carry.cell });
      if (next) setView(next);
      setSel(null);
      setCarry(null);
      const done = moved ? 'Moved' : 'Turned round';
      showToast({ text: carry.kept ? `${done}. Your older riddles still show it as it was` : done, appearance: 'success' });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'That didn’t work. Try again');
    }
    setBusy(false);
  };
  /** A thing that stands on the island, picked up to be moved. */
  const inHand = (thing: NonNullable<typeof thingHere>): Carry => ({
    kind: thing.kind,
    west: thing.west === true,
    hidden: thing.hidden === true,
    ...(thing.tint ? { tint: thing.tint } : {}),
    from: thing.cell,
    kept: inRiddle(thing),
    cell: thing.cell,
    faced: thing.west === true,
  });
  const cacheHere = sel === null ? undefined : view.caches.find((c) => c.mine && !c.gone && c.cell === sel);
  // What stands near the spot picked for a cache, nearest first: something to write its riddle about.
  const near: Nearby[] =
    sel === null
      ? []
      : view.site.landmarks
          .map((l) => ({
            ...l,
            name: nameOf(l),
            steps: steps(l.cell, sel),
            lit: Boolean(seen[l.cell]),
            // What a finder can't see from the start: a thing the chart leaves out, or which of several alike is this colour.
            unseen: l.hidden ? 'off the chart' : l.tint && view.site.landmarks.filter((o) => o.kind === l.kind).length > 1 ? 'colour hidden' : null,
          }))
          .filter((l) => l.steps > 0 && l.steps <= NEAR_STEPS)
          .sort((a, b) => a.steps - b.steps)
          .slice(0, NEAR_SHOWN);

  // ---- touching the map: a drag moves it, a tap picks a spot, and the small chart jumps to a place ----
  const lookAt = (at: Camera) => {
    if (!cam.current) return;
    cam.current.at = at;
    if (state.current) state.current.cam = at;
    redraw.current = true;
    canvas.current?.setAttribute('data-cam', `${at.x},${at.y}`);
  };
  /**
   * Looks at a cache on the map and picks its square, if this player knows where it is: one of their own, or one they
   * found. False for any other: where it is buried is for its riddle to say.
   */
  const goTo = (id: string | undefined): boolean => {
    const cell = view.caches.find((c) => c.id === id && !c.gone)?.cell ?? null;
    if (cell === null) return false;
    lookAt(cameraOn(cell));
    setSel(cell);
    return true;
  };
  /** Shows another riddle above the map, and the cache it is for if the player knows where that is. */
  const turnTo = (id: string | undefined) => {
    setPick(id ?? null);
    if (!carry) goTo(id);
  };
  const press = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!cam.current) return;
    const chart = cameraFromChart(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    // A press on the thing in hand takes hold of it: a drag then moves the thing and not the map. A thing is in hand only once it was picked to place, or after "Move it".
    const cell = chart ? null : cellAtPoint(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY, cam.current.at);
    let held: { lift: Carry | null; dx: number; dy: number } | null = null;
    if (cell !== null && yours && !busy) {
      if (carry) {
        if (footprint(carry).includes(cell)) held = { lift: null, dx: xOf(cell) - xOf(carry.cell), dy: yOf(cell) - yOf(carry.cell) };
      } else if (thingHere && thingHere.kind !== 'bridge' && footprint(thingHere).includes(cell)) {
        // The thing that is picked (tapped once already) can be dragged straight off. One that isn't picked can't, so a drag across the island never moves anything by accident.
        held = { lift: inHand(thingHere), dx: xOf(cell) - xOf(thingHere.cell), dy: yOf(cell) - yOf(thingHere.cell) };
      }
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: cam.current.at, moved: false, chart: chart !== null, held };
    if (chart) lookAt(chart);
  };
  const slide = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (d.chart) {
      const chart = cameraFromChart(box, e.clientX, e.clientY, true);
      if (chart) lookAt(chart);
      return;
    }
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_AFTER) return;
    if (!d.moved) interact(d.held ? 'thing_drag' : 'map_drag');
    d.moved = true;
    if (d.held && cam.current) {
      // The thing follows the finger. Near an edge of the window the map moves along under it.
      const fx = (e.clientX - box.left) / box.width;
      const fy = (e.clientY - box.top) / box.height;
      const push = (f: number) => (f < 0.14 ? -5 : f > 0.86 ? 5 : 0);
      if (push(fx) !== 0 || push(fy) !== 0) lookAt(clampCamera(cam.current.at.x + push(fx), cam.current.at.y + push(fy)));
      const under = cellAtPoint(box, e.clientX, e.clientY, cam.current.at);
      if (under === null) return;
      const x = Math.max(0, Math.min(W - 1, xOf(under) - d.held.dx));
      const y = Math.max(0, Math.min(H - 1, yOf(under) - d.held.dy));
      const to = cellAt(x, y);
      const lift = d.held.lift;
      if (lift) setSel(null);
      setCarry((c) => {
        const now = c ?? lift;
        return now && now.cell !== to ? { ...now, cell: to } : now;
      });
      return;
    }
    lookAt(dragged(d.from, artPixels(box, dx), artPixels(box, dy)));
  };
  const release = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    drag.current = null;
    // A thing that was dragged is put down where it is let go, if it fits there. If it doesn't, it stays in hand.
    if (d && d.id === e.pointerId && d.held && d.moved) {
      if (carry && carryFits) void putDown();
      return;
    }
    if (!d || d.id !== e.pointerId || d.moved || d.chart || !cam.current) return;
    const cell = cellAtPoint(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY, cam.current.at);
    if (cell === null) return;
    // With a thing in hand, a tap on a spot holds it over that spot.
    if (carry) return setCarry({ ...carry, cell });
    setSel(cell === sel ? null : cell);
  };

  const announceTitles = (titles: string[]) => {
    if (titles.length === 0) return;
    sound.title();
    showToast({ text: `New ${titles.length === 1 ? 'title' : 'titles'}: ${titles.map(titleName).join(', ')}`, appearance: 'success' });
  };

  /** Any player's page. Your own name opens your own. */
  const showPlayer = (name: string) => {
    interact('player');
    setOpen(name === me?.username ? 'me' : { player: name });
  };

  /** A logbook was signed: the player's record has changed, and it may have earned a title. */
  const signed = (res: SignResponse) => {
    interact('sign');
    setView((v) => (v ? { ...v, me: res.me } : v));
    announceTitles(res.badges);
  };

  /** Gives a riddle today's star. True if it was given. */
  const giveStar = async (id: string): Promise<boolean> => {
    interact('star');
    try {
      const out = await call<StarResponse>('star', { id });
      setView((v) => (v ? { ...v, me: out.me, caches: v.caches.map((c) => (c.id === id ? out.cache : c)) } : v));
      showToast({ text: out.cache.by ? `Star given. u/${out.cache.by} earns a royalty` : 'Star given', appearance: 'success' });
      return true;
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'The star couldn’t be given. Try again');
      return false;
    }
  };

  const wearTitle = async (choice: string) => {
    interact('wear');
    try {
      const out = await call<WearResponse>('wear', { choice });
      setView((v) => (v ? { ...v, me: out.me } : v));
      if (out.me.title) showToast({ text: `You now wear ${out.me.title.name}`, appearance: 'success' });
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const dig = async () => {
    if (sel === null || busy) return;
    setBusy(true);
    // The first sound is made inside the tap itself, which is what lets the browser play the rest.
    sound.dig();
    setBulletin(null);
    try {
      // A journey is an island's own three digs. A spare dig, or a visit to another player's island, is beside it.
      const own = digs.pool === 'own';
      if (!started.current && own) {
        started.current = true;
        await startJourney();
      }
      const out = await call<DigResponse>('dig', { cell: sel, site: view.site.id, target }, journeyHeaders());
      const hit = out.found.length > 0;
      // The last of the island's own three: the island is summed up, once what the dig found has been shown.
      const last = own && usedUp(out.view);
      summing.current = last && hit;
      if (state.current) state.current.puff = { cell: sel, at: state.current.frame, from: scene ?? view, found: hit };
      setView(out.view);
      // The sounds land with what the map shows: the chest coming up and opening, or the marker dropping in.
      const wait = CALM ? 0 : 0.45;
      if (!hit) {
        if (out.near !== null) sound.near(out.near, wait);
        else sound.miss(wait);
      } else if (!CALM) {
        sound.rise(FIND_BEATS.rise);
        sound.rattle(FIND_BEATS.shake);
        sound.open(FIND_BEATS.open);
      }
      if (out.guide.fresh.length > 0 || out.charted > 0) setBulletin({ fresh: out.guide.fresh, total: out.guide.total, charted: out.charted });
      // What the dig turned up is shown once the map has shown the dig itself. A title earned
      // by a find is on the card for that find. Any other is a toast.
      const tell = () => {
        if (out.found.length > 0) {
          setEarned(out.badges);
          setFound(out.found);
        } else {
          announceTitles(out.badges);
          if (last) setOpen('done');
        }
      };
      if (CALM) tell();
      else setTimeout(tell, hit ? FIND_MS : REVEAL_MS);
      if (last) {
        journeyEnded();
        started.current = false;
      }
    } catch (e) {
      showToast((e as Error).message);
      // The island may have changed under the player (the cache they were digging for had its last finder): show it as it is now.
      call<View>(`init?site=${encodeURIComponent(view.site.id)}`).then(setView, () => undefined);
    }
    setBusy(false);
  };

  /** Loads another island and shows it. */
  const arrive = (next: View) => {
    setView(next);
    setSel(null);
    setPick(null);
    setOpen(null);
    setCarry(null);
    // What the last dig did was said about the island it was dug on.
    setBulletin(null);
    summing.current = false;
  };

  /** One change to the player's own island: a thing placed, moved or taken away, or a cache nobody found dug up. */
  const rebuild = async (path: string, body: Record<string, unknown>, done: string, keep = false) => {
    if (busy) return;
    setBusy(true);
    interact('build');
    try {
      setView(await call<View>(path, body));
      setSure(null);
      // `keep`: the thing stays picked, so one change can follow another.
      if (!keep) setSel(null);
      setCarry(null);
      setOpen(null);
      // A quick change (a turn, hiding or showing) shows on the map itself: no notice, so pressing it a few times never covers the view.
      if (done) showToast({ text: done, appearance: 'success' });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'That didn’t work. Try again');
    }
    setBusy(false);
  };

  /** Sail to another island: one of the Keeper's, a player's, or (`home`) the player's own. */
  const sail = async (id: string) => {
    if (id === view.site.id) return setOpen(null);
    interact('sail');
    try {
      arrive(await call<View>(`init?site=${encodeURIComponent(id)}`));
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t sail there. Try again');
    }
  };

  /** To the player's own island, where they bury. The first time, they pick it. */
  const goHome = () => {
    if (!me) return void showToast('Log in to have an island of your own');
    interact('home');
    if (yours) return setOpen(null);
    if (me.isle) return void sail(me.isle);
    setOpen('settle');
  };

  /** To the players' map, to pick one of their islands to visit. */
  const visit = () => {
    interact('visit');
    setMapTab('players');
    setOpen('atlas');
  };

  const bury = async (text: string) => {
    if (sel === null || busy) return;
    setBusy(true);
    try {
      const out = await call<HideResponse>('hide', { cell: sel, riddle: text });
      interact('hide_done');
      setView(out.view);
      setSel(null);
      setOpen(null);
      const buried = out.url ? `Cache No. ${out.cache.no} is buried and its riddle is posted` : `Cache No. ${out.cache.no} is buried`;
      showToast({ text: out.badges.length > 0 ? `${buried}. You earned a new title, ${out.badges.map(titleName).join(', ')}` : buried, appearance: 'success' });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t bury it. Try again');
    }
    setBusy(false);
  };

  /** Tells the moderators about something a player wrote in the game. */
  const report = async (what: 'island' | 'logbook', id: string) => {
    interact('report');
    try {
      await call<{ ok: true }>('report', { what, id });
      showToast({ text: 'Reported to the moderators', appearance: 'success' });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t report it. Try again');
    }
  };

  const share = async () => {
    interact('share');
    try {
      const out = await call<ShareResponse>('share', { site: view.site.id });
      showToast({ text: 'Your result is in the comments, from your account', appearance: 'success' });
      if (out.commentUrl) navigateTo(out.commentUrl);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const follow = async () => {
    interact('follow');
    try {
      const out = await call<FollowResponse>('follow', {});
      if (out.subscribed) setView({ ...view, following: true });
      if (out.subscribed) showToast({ text: `Following r/${view.subreddit}`, appearance: 'success' });
      else showToast('Use the Join button on the community page');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const show = (what: Open, name: string) => {
    interact(name);
    if (what === 'atlas') setMapTab(null);
    setOpen(what);
  };

  const closeFound = () => {
    setFound((f) => f.slice(1));
    setEarned([]);
    if (found.length <= 1 && summing.current) {
      summing.current = false;
      setOpen('done');
    }
  };

  return (
    <div className="app felt">
      <div className="top">
        <button className="where" onClick={() => show('atlas', 'atlas')} aria-label={`World map. You are on ${view.site.name}`}>
          <img className="px globe" src={art.rose} alt="" />
          <span>
            <b>{view.site.name}</b>
            <span>{placeOf(view.site)}</span>
          </span>
        </button>
        <div className="tally">
          {!yours && (
            <div
              className={`shovels ${digs.pool === 'own' ? '' : digs.pool}`}
              role="img"
              aria-label={`${digs.left} of ${digs.of} ${digs.pool === 'spare' ? 'spare digs left today' : digs.pool === 'visit' ? 'digs left today on players’ islands' : 'digs left on this island'}`}
            >
              {Array.from({ length: digs.of }, (_, i) => (
                <img key={i} className={`px ${i < digs.left ? '' : 'used'}`} src={art.shovel} alt="" />
              ))}
            </div>
          )}
          <span className="points" aria-label={`${me?.points ?? 0} points`}>
            {me?.points ?? 0} pts
          </span>
          <button
            className={`mute ${quiet ? 'off' : ''}`}
            aria-label={quiet ? 'Turn the sound on' : 'Turn the sound off'}
            aria-pressed={!quiet}
            onClick={() => {
              setQuiet(!quiet);
              setQuietNow(!quiet);
              if (quiet) sound.chime();
            }}
          >
            ♪
          </button>
        </div>
      </div>

      {news && (
        <div className="banner" role="status">
          <span>
            {whileAway(news)}
            {news.royalties > 0 ? ` +${news.royalties} ${news.royalties === 1 ? 'royalty' : 'royalties'}.` : ''}
            {news.titles.length > 0 ? ` New ${news.titles.length === 1 ? 'title' : 'titles'}: ${news.titles.map(titleName).join(', ')}.` : ''}
          </span>
          <button onClick={() => setNews(null)}>OK</button>
        </div>
      )}

      {riddle && (
        <div className="paper riddle">
          <button className="turn" aria-label="Previous riddle" disabled={shown === 0} onClick={() => turnTo(riddles[shown - 1]?.id)}>
            ‹
          </button>
          <button
            className="body"
            onClick={() => {
              // Your own cache, or one you found: the map goes to it. Any other riddle opens its logbook.
              if (carry || !goTo(riddle.id)) show({ book: riddle.id }, 'logbook');
              else interact('riddle_goto');
            }}
          >
            <span className="meta">
              <span>
                {hunting ? `Digging for No. ${riddle.no}` : `${shown + 1}/${riddles.length}`} ·{' '}
                {riddle.level > 0 ? <b className={`lvl l${riddle.level}`}>{`${levelName(riddle.level)} · ${pointsFor(riddle.level, false)} pts`}</b> : hiderOf(riddle)}
              </span>
              <span className="tags">
                {riddle.rare && !riddle.found && <span className="glint">Rare inside</span>}
                <Chip cache={riddle} />
              </span>
            </span>
            <span className={`text ${riddle.found ? 'done' : ''}`}>{riddle.riddle}</span>
            {scene !== view && <span className="asit">The island is shown as it was when this was written</span>}
          </button>
          <button className="turn" aria-label="Next riddle" disabled={shown >= riddles.length - 1} onClick={() => turnTo(riddles[shown + 1]?.id)}>
            ›
          </button>
        </div>
      )}

      <div className="map-wrap" ref={wrap}>
        {told && bulletin && (
          <button
            className="bulletin"
            onClick={() => {
              setBulletin(null);
              setPage('guide');
              show('me', 'guide');
            }}
          >
            <BulletinPic kind={bulletin.fresh[0] ?? null} />
            <span>
              {bulletin.fresh.length > 0 ? (
                <>
                  <b>New in your field guide</b>
                  <span>
                    {nameOf({ kind: bulletin.fresh[0]! })}
                    {bulletin.fresh.length > 1 ? ` and ${bulletin.fresh.length - 1} more` : ''} · {bulletin.total} of {LANDMARK_KINDS.length}
                    {bulletin.charted > 0 ? ` · ${bulletin.charted} squares charted` : ''}
                  </span>
                </>
              ) : (
                <>
                  <b>
                    {bulletin.charted} {bulletin.charted === 1 ? 'square' : 'squares'} charted
                  </b>
                  <span>You were the first to uncover {bulletin.charted === 1 ? 'it' : 'them'}</span>
                </>
              )}
            </span>
          </button>
        )}
        <div className="map-frame">
          <canvas
            ref={canvas}
            className="px"
            width={MAP_W}
            height={MAP_H}
            style={{ width: MAP_W * scale, height: MAP_H * scale }}
            onPointerDown={press}
            onPointerMove={slide}
            onPointerUp={release}
            onPointerCancel={() => (drag.current = null)}
            role="img"
            aria-label={`Map of ${view.site.name}. Drag to look around`}
          />
        </div>
      </div>

      <div className="hint" aria-live="polite">
        <span>
          {hint.text} {hint.strong && <b>{hint.strong}</b>}
        </span>
      </div>

      {!me ? (
        <button className="btn dig act" onClick={() => showLoginPrompt()}>
          Log in to dig
          <span className="sub">Your digs and finds are kept with your Reddit account</span>
        </button>
      ) : yours ? (
        carry !== null ? (
          <div className="row act2">
            <button className="btn narrow" onClick={() => setCarry(null)}>
              Cancel
            </button>
            <button className="btn teal" disabled={busy || !carryFits} onClick={() => void putDown()}>
              {carryFits ? 'Put it here' : 'It doesn’t fit here'}
            </button>
          </div>
        ) : sel === null ? (
          <button className="btn teal act" onClick={() => showToast('Tap a spot on your island first')}>
            Build on your island
            <span className="sub">Tap a spot to place a thing or bury a cache</span>
          </button>
        ) : cacheHere ? (
          <button className="btn act" disabled={busy || cacheHere.finds > 0} onClick={() => void rebuild('isle/unbury', { id: cacheHere.id }, me.hidesLeft === 0 ? `Cache No. ${cacheHere.no} is dug up. It is yours to bury again` : `Cache No. ${cacheHere.no} is dug up`)}>
            {cacheHere.finds > 0 ? `Cache No. ${cacheHere.no} stays for good` : `Dig up cache No. ${cacheHere.no}`}
            <span className="sub">{cacheHere.finds > 0 ? `Found by ${cacheHere.finds}. A found cache is never dug up` : 'Nobody has found it yet'}</span>
          </button>
        ) : thingHere ? (
          thingHere.kind === 'bridge' ? (
            <button className="btn act" disabled>
              The bridge stays here
              <span className="sub">It is part of the river it crosses</span>
            </button>
          ) : (
            // Everything that can be done with a thing, one tap each. It can also be dragged straight off.
            <div className="row tools">
              <button
                className="btn"
                onClick={() => {
                  setCarry(inHand(thingHere));
                  setSel(null);
                }}
              >
                Move
              </button>
              <button className="btn" disabled={busy} onClick={() => void rebuild('isle/build', { op: 'turn', cell: thingHere.cell }, '', true)}>
                Turn
              </button>
              <button className="btn" onClick={() => show('thing', 'thing')}>
                Write
              </button>
              <button
                className="btn"
                disabled={busy}
                aria-label={thingHere.hidden ? 'Show it on the chart' : 'Hide it from visitors until they dig next to it'}
                onClick={() => void rebuild('isle/build', { op: 'tuck', cell: thingHere.cell }, '', true)}
              >
                {thingHere.hidden ? 'Show' : 'Hide'}
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  if (sure !== thingHere.cell) return setSure(thingHere.cell);
                  void rebuild('isle/build', { op: 'remove', cell: thingHere.cell }, inRiddle(thingHere) ? `${nameOf(thingHere)} taken away. Your older riddles still show it` : `${nameOf(thingHere)} taken away`);
                }}
              >
                {sure === thingHere.cell ? 'Sure?' : 'Remove'}
              </button>
              <button className="btn teal" disabled={me.hidesLeft === 0 || !canBury} aria-label="Bury a cache under it" onClick={() => setOpen('write')}>
                Bury
              </button>
            </div>
          )
        ) : !land(sel) ? (
          <button className="btn act" disabled>
            Nothing goes in the water
          </button>
        ) : (
          <div className="row act2">
            <button className="btn" onClick={() => show('pieces', 'pieces')}>
              Place a thing
            </button>
            <button className="btn teal" disabled={me.hidesLeft === 0 || !canBury} onClick={() => setOpen('write')}>
              {me.hidesLeft === 0 ? `Bury in ${fmtCountdown(view.nextIn)}` : 'Bury a cache'}
            </button>
          </div>
        )
      ) : digs.left === 0 ? (
        digs.pool === 'visit' ? (
          <button className="btn act" onClick={() => show('atlas', 'atlas')}>
            No digs left for players’ islands · more in {fmtCountdown(view.nextIn)}
            <span className="sub">Open the world map</span>
          </button>
        ) : digs.pool === 'spare' ? (
          <button className="btn act" onClick={() => show('done', 'summary')}>
            No spare digs left · more in {fmtCountdown(view.nextIn)}
            <span className="sub">See how this island went</span>
          </button>
        ) : (
          // The island's own three were used today. A spare dig works here from tomorrow.
          <button className="btn act" onClick={() => show('done', 'summary')}>
            No digs left on this island
            <span className="sub">{leftToFind(view) > 0 ? 'Come back tomorrow with a spare dig' : 'You found every cache here'}</span>
          </button>
        )
      ) : (
        <button
          className="btn dig act"
          disabled={busy || (sel !== null && !canDig)}
          onClick={() => (sel === null ? showToast('Tap a spot on the map first') : void dig())}
        >
          {busy
            ? 'Digging…'
            : sel === null
              ? 'Dig'
              : canDig
                ? hunting
                  ? `Dig here for No. ${hunting.no}`
                  : 'Dig here'
                : !land(sel)
                  ? 'You can’t dig in the sea'
                  : hunting
                    ? `No. ${hunting.no} isn’t here. Pick another spot`
                    : dugHere
                      ? 'Dug. Pick another spot'
                      : 'Your cache is buried here'}
          {!busy && sel !== null && canDig && (
            <span className="sub">
              {digs.pool === 'visit'
                ? `${digs.left} of ${digs.of} digs left today on players’ islands`
                : digs.pool === 'spare'
                  ? digs.left === 1
                    ? 'Your last spare dig today'
                    : `A spare dig · ${digs.left} left today`
                  : digs.left === 1
                    ? 'Your last dig on this island'
                    : `${digs.left} digs left on this island`}
            </span>
          )}
        </button>
      )}

      <nav className="bar">
        <button onClick={() => show('atlas', 'atlas')}>Map</button>
        <button onClick={() => show('riddles', 'riddles')}>Riddles</button>
        <button className={yours ? 'here' : ''} onClick={goHome} aria-label="My island">
          Home
        </button>
        <button
          onClick={() => {
            setPage('titles');
            if (me) show('me', 'profile');
            else showToast('Log in to see your record');
          }}
        >
          Me
        </button>
      </nav>

      {open === 'atlas' && <Atlas current={view.site.id} start={mapTab} me={me} onPick={(id) => void sail(id)} onHome={goHome} onClose={() => setOpen(null)} />}
      {open === 'settle' && (
        <Settle
          onSettled={(home) => {
            interact('settle');
            arrive(home);
            showToast({ text: `${home.site.name} is yours. Tap a spot to bury your first cache`, appearance: 'success' });
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'riddles' && (
        <Riddles
          view={view}
          showing={riddle?.id ?? null}
          onShow={(id) => {
            interact('riddle_pick');
            setPick(id);
            setOpen(null);
            goTo(id);
          }}
          onBook={(id) => setOpen({ book: id })}
          onReport={() => void report('island', view.site.id)}
          onClose={() => setOpen(null)}
        />
      )}
      {typeof open === 'object' && open !== null && 'book' in open && (
        <Logbook id={open.book} onReport={() => void report('logbook', open.book)} me={me?.username ?? null} starLeft={me?.starLeft ?? false} onStar={giveStar} onPlayer={showPlayer} onSigned={signed} onClose={() => setOpen(null)} />
      )}
      {typeof open === 'object' && open !== null && 'player' in open && (
        <PlayerSheet name={open.player} onBook={(id) => setOpen({ book: id })} onSail={(id) => void sail(id)} onClose={() => setOpen(null)} />
      )}
      {open === 'ranks' && <Ranks me={me?.username ?? null} onPlayer={showPlayer} onBook={(id) => setOpen({ book: id })} onSail={(id) => void sail(id)} onClose={() => setOpen(null)} />}
      {open === 'done' && me && (
        <DayDone
          view={view}
          me={me}
          onShare={() => void share()}
          onFollow={() => void follow()}
          onMap={() => show('atlas', 'atlas')}
          onVisit={visit}
          onHome={goHome}
          onMore={() => {
            setPage('titles');
            show('me', 'profile');
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'me' && me && <Profile me={me} start={page} onWear={(choice) => void wearTitle(choice)} onBook={(id) => setOpen({ book: id })} onSail={(id) => void sail(id)} onRanks={() => show('ranks', 'ranks')} onClose={() => setOpen(null)} />}
      {open === 'write' && <HideSheet busy={busy} near={near} onBury={(t) => void bury(t)} onClose={() => setOpen(null)} />}
      {open === 'pieces' && me && sel !== null && (
        <Pieces
          me={me}
          site={view.site}
          busy={busy}
          onPlace={(kind) => {
            // The thing is in hand over the spot that was picked: drag it into place, then put it down.
            setCarry({ kind, west: false, hidden: false, from: null, kept: false, cell: sel, faced: false });
            setSel(null);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'thing' && thingHere && (
        <ThingSheet
          name={nameOf(thingHere)}
          says={thingHere.says ?? ''}
          sealed={thingHere.sealed === true}
          busy={busy}
          onWrite={(says, sealed) => void rebuild('isle/build', { op: 'write', cell: thingHere.cell, says, sealed }, says.trim() === '' ? 'Rubbed out' : 'Written', true)}
          onClose={() => setOpen(null)}
        />
      )}
      {found[0] && open === null && (
        <FoundCard
          key={found[0].cache.id}
          found={found[0]}
          titles={earned}
          next={me?.next ?? null}
          starLeft={me?.starLeft ?? false}
          onStar={giveStar}
          onSign={() => {
            const id = found[0]?.cache.id;
            summing.current = false;
            setFound([]);
            setEarned([]);
            if (id) show({ book: id }, 'logbook');
          }}
          onClose={closeFound}
        />
      )}
    </div>
  );
};

/** The drawing on the word of what a dig did: the thing that is new in the field guide, or a map pin for squares charted. */
const BulletinPic = ({ kind }: { kind: LandmarkKind | null }) => {
  const drawing = kind ? THING_SPRITES[kind] : PIN;
  // A big thing at half size, so that it sits in the same box as the rest.
  const sprite = widthOf(drawing) > 24 || drawing.length > 26 ? halved(drawing) : drawing;
  const url = useMemo(() => spriteUrl(sprite), [sprite]);
  return <img className="px" src={url} alt="" style={{ width: widthOf(sprite) * 2, height: sprite.length * 2 }} />;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>
);
