import './fonts';
import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { CacheInfo, View } from '../shared/api';
import { levelName, pointsFor } from '../shared/rules';
import { call } from './api';
import { leave } from './handoff';
import { CALM, cardBounds, cardCell, drawChart } from './map';
import { INKED, SHIP, spriteUrl, widthOf } from './sprites';
import { installUiArt } from './uiart';
import { asIt, digsOn, fmtCountdown, hiderOf, leftToFind } from './words';

/*
 * The post as it shows in the feed, before anyone opens it. It has one job: make
 * somebody scrolling past want to dig. The whole card is the chart: open sea from
 * edge to edge, with the island as big as fits. Laid on the top of it is a slip with
 * the hardest riddle this player hasn't solved, what it is worth, and how few have
 * cracked it. The first move is made right here: a tap on the island marks the spot
 * with a red cross and opens the game with that square picked. On the bottom is one
 * button, for anyone who would sooner just open it.
 *
 * It is one fetch and one small canvas, and it doesn't load the game's sheets.
 */

/** The island is never drawn bigger than this many screen pixels to an art pixel. */
const MOST = 3;

/** Text that is written out a couple of letters at a time, once. The whole of it holds its place from the start, so nothing moves as it fills in. */
const Written = ({ text }: { text: string }) => {
  const [shown, setShown] = useState(CALM ? text.length : 0);
  useEffect(() => {
    if (CALM) return;
    const id = setInterval(() => setShown((n) => Math.min(text.length, n + 2)), 30);
    return () => clearInterval(id);
  }, [text]);
  return (
    <>
      {text.slice(0, shown)}
      <span className="unwritten">{text.slice(shown)}</span>
    </>
  );
};

/** The riddle the card leads with: this post's cache, or else the easiest of the Keeper's that this player hasn't solved. */
const lead = (view: View): CacheInfo | undefined => {
  const focus = view.caches.find((c) => c.id === view.focus);
  if (focus) return focus;
  const open = view.caches.filter((c) => !c.found && !c.mine);
  // The Keeper's easy one first, then tricky, then hard; a player's cache (level 0) only after those.
  const rank = (c: CacheInfo) => (c.level > 0 ? c.level : 9);
  return [...open].sort((a, b) => rank(a) - rank(b))[0] ?? view.caches[0];
};

/** The card's size, and how much of it the slip on top and the button on the bottom take up, in screen pixels. */
type Room = { w: number; h: number; top: number; bottom: number };

export const Splash = () => {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<HTMLDivElement | null>(null);
  const [slip, setSlip] = useState<HTMLDivElement | null>(null);
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  /** Where they tapped to dig. */
  const [spot, setSpot] = useState<number | null>(null);
  const [ship] = useState(() => {
    installUiArt();
    return spriteUrl(SHIP, INKED);
  });

  useEffect(() => {
    call<View>('init?from=card').then(setView, (e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!card || !button) return;
    const measure = () =>
      setRoom({
        w: card.clientWidth,
        h: card.clientHeight,
        top: slip ? slip.offsetTop + slip.offsetHeight : 0,
        bottom: card.clientHeight - button.offsetTop,
      });
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [card, slip, button]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [card, slip, button]);

  // The island is fitted between the slip and the button, at a whole number of the screen's own pixels to an art pixel.
  const fit = useMemo(() => {
    if (!view || !room || room.w === 0 || room.h === 0) return null;
    const land = cardBounds(view);
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const gap = 6;
    const free = { w: room.w - gap * 2, h: room.h - room.top - room.bottom - gap * 2 };
    const scale = Math.max(1, Math.floor(Math.min(MOST, free.w / land.w, free.h / land.h) * dpr)) / dpr;
    const w = Math.ceil(room.w / scale);
    const h = Math.ceil(room.h / scale);
    const ox = Math.round((w - land.w) / 2 - land.x);
    const oy = Math.round((room.top + gap) / scale + (free.h / scale - land.h) / 2 - land.y);
    return { scale, w, h, ox, oy };
  }, [view, room]);

  // On a player's island, the island is drawn as it was when the riddle the card leads with was written.
  const scene = useMemo(() => {
    if (!view) return null;
    const led = lead(view);
    return asIt(view, led && led.by !== null && !led.mine && !led.found ? led.at : null);
  }, [view]);

  // The island moves: its water, its birds, its weather, whatever turns or flickers. It is drawn again twelve
  // times a second while the card is on screen, and once only for a player who asks for less motion.
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || !scene || !fit) return;
    drawChart(ctx, scene, fit.w, fit.h, fit.ox, fit.oy, spot, 0);
    if (CALM) return;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!onScreen || document.hidden || now - last < 83) return;
      last = now;
      drawChart(ctx, scene, fit.w, fit.h, fit.ox, fit.oy, spot, now / 1000);
    };
    raf = requestAnimationFrame(loop);
    // Scrolled out of the feed, it stops.
    const watch = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
    });
    watch.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [scene, fit, spot]);

  if (error) return <div className="screen-msg felt">{error}</div>;
  if (!view) return <div className="screen-msg felt">Unrolling the map…</div>;

  const me = view.me;
  const shown = lead(view);
  // Each of the Keeper's islands has three digs of its own, then the day's spare digs. A player's island takes
  // the day's visits. On their own island a player doesn't dig at all.
  const yours = view.site.yours;
  const pool = digsOn(view);
  const digs = yours ? 0 : pool.left;
  // Something about this player, if there is anything to say: it brings them back better than a count of strangers.
  const news =
    view.news && view.news.finds > 0
      ? `your caches were found ${view.news.finds === 1 ? 'once' : `${view.news.finds} times`}`
      : me && me.streak >= 2 && !me.dugToday && digs > 0
        ? `dig to keep your ${me.streak}-day run`
        : null;
  // The digs the button is about, in a few words.
  const many = `${digs} ${pool.pool === 'spare' ? 'spare ' : ''}${digs === 1 ? 'dig' : 'digs'}`;
  const left = pool.pool === 'visit' ? `${many} left today on players’ islands` : pool.pool === 'spare' ? `${many} left today` : `${many} left on this island`;
  const none =
    pool.pool === 'visit'
      ? `No digs left for players’ islands · more in ${fmtCountdown(view.nextIn)}`
      : pool.pool === 'spare'
        ? `No spare digs left · more in ${fmtCountdown(view.nextIn)}`
        : leftToFind(view) > 0
          ? 'No digs left here · a spare dig tomorrow'
          : 'You found every cache here';
  // What is at stake: what the riddle is worth, and how few have cracked it.
  const stakes = !shown
    ? null
    : shown.found
      ? 'You found this one'
      : shown.level === 0
        ? shown.finds === 0
          ? 'Nobody has found it yet'
          : `Found by ${shown.finds}`
        : shown.finds === 0
          ? `Nobody has cracked it. ${pointsFor(shown.level, true)} pts to the first`
          : `${pointsFor(shown.level, false)} pts · cracked by ${shown.finds} of ${Math.max(view.diggers, shown.finds)}`;

  // A tap on land marks the spot and opens the game with it picked. A tap on the sea just opens the game.
  const tap = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!fit) return;
    const box = e.currentTarget.getBoundingClientRect();
    const cell = cardCell((e.clientX - box.left) / fit.scale - fit.ox, (e.clientY - box.top) / fit.scale - fit.oy);
    const land = cell !== null && view.site.tiles[cell] !== '~' && digs > 0 ? cell : null;
    if (land !== null) setSpot(land);
    if (shown) leave(view.site.id, shown.id, land);
    requestExpandedMode(e.nativeEvent, 'game');
  };
  // The button opens the game on the same riddle, with no spot picked.
  const open = (e: MouseEvent<HTMLButtonElement>) => {
    if (shown) leave(view.site.id, shown.id, null);
    requestExpandedMode(e.nativeEvent, 'game');
  };

  return (
    <div className="card-screen" ref={setCard}>
      {fit && (
        <canvas
          ref={canvas}
          className="px"
          width={fit.w}
          height={fit.h}
          style={{ width: fit.w * fit.scale, height: fit.h * fit.scale }}
          data-at={`${fit.ox},${fit.oy},${fit.scale}`}
          onClick={tap}
          aria-label="The island. Tap where you would dig"
        />
      )}
      {/* A ship from the old chart, crossing the open sea. */}
      {fit && room && <img className="px ship" src={ship} alt="" style={{ width: widthOf(SHIP) * fit.scale, height: SHIP.length * fit.scale, top: room.top + 2 }} />}
      {shown && (
        <div className="paper brief" ref={setSlip}>
          <div className="stakes">
            <span className={`tag l${shown.level}`}>{shown.level > 0 ? `${levelName(shown.level)} riddle` : `No. ${shown.no} · ${hiderOf(shown)}`}</span>
            <b>{stakes}</b>
          </div>
          <div className="say">
            “<Written key={shown.id} text={shown.riddle} />”
          </div>
        </div>
      )}
      <button className="btn dig" ref={setButton} onClick={open}>
        {yours ? 'Open your island' : digs > 0 ? 'Dig for it' : 'Open the map'}
        <span className="sub">
          {yours
            ? (news ?? 'See who came looking, and bury another')
            : digs > 0
              ? `${left} · ${news ?? 'or tap the spot on the map'}`
              : none}
        </span>
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
