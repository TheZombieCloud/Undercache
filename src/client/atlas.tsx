import { showToast } from '@devvit/web/client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent } from 'react';
import type { IslandInfo, IsleInfo, Me, WorldResponse } from '../shared/api';
import { FOUNDERS, VISITS_PER_DAY, isIsleId } from '../shared/rules';
import { H, W, hashText } from '../shared/site';
import { spotOf } from '../shared/world';
import { call } from './api';
import { bayer, hash, noiseAt, paintIsland } from './chart';
import { INKED, ROSE, SEAL, SERPENT, SHIP, SHOVEL, drawSprite, spriteUrl } from './sprites';

/*
 * The world map: one archipelago that grows by an island a day. Each island is drawn
 * small, with the same coast and colours as on its own sheet, as far as this player
 * has charted it. Islands sit on a spiral (see shared/world.ts) and are joined, in
 * the order they were found, by a dotted course. Tap one to sail there.
 *
 * Only the Keeper's islands are on that map, one for each day. Players' islands have a
 * map of their own, however many there are: the player's own island and a few of other
 * players' picked for them today.
 */

/** Art pixels per cell on the world map, and CSS pixels per art pixel. */
const P = 2;
const SCALE = 1.5;
const ISLE_W = W * P * SCALE;
const ISLE_H = H * P * SCALE;
const PAD = 90;

/** `spares` is how many spare digs the player has left today: an island one of them would work on is marked. */
const Isle = ({ island, here, spares, onPick }: { island: IslandInfo; here: boolean; spares: number; onPick: () => void }) => {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [seal] = useState(() => spriteUrl(SEAL));
  const [shovel] = useState(() => spriteUrl(SHOVEL));
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) ctx.putImageData(paintIsland(island.tiles, hashText(island.id), P, island.theme), 0, 0);
  }, [island]);
  const spot = spotOf(island.number);
  return (
    <button
      className={`isle ${here ? 'here' : ''}`}
      style={{ left: `calc(50% + ${spot.x}px)`, top: `calc(50% + ${spot.y}px)` }}
      onClick={onPick}
      aria-label={`${island.name}, island ${island.number}: ${island.found} of ${island.caches} caches found${island.digs > 0 ? `, ${island.digs === 1 ? '1 dig' : `${island.digs} digs`} left` : island.back && spares > 0 ? ', a spare dig works here today' : ''}${island.swept ? ', cleared of the Keeper’s caches' : ''}${island.rare ? ', something rare is buried here' : ''}${island.chief ? `, charted most by ${island.chief.username}` : ''}${island.today ? ', new today' : ''}`}
    >
      {island.today && <span className="new">New today</span>}
      <canvas ref={canvas} className="px" width={W * P} height={H * P} style={{ width: ISLE_W, height: ISLE_H }} />
      {island.swept && <img className="px seal" src={seal} alt="" />}
      <span className="tag">{island.name}</span>
      <span className="count">
        {island.found} of {island.caches} found
        {/* The island's own digs this player still has: a shovel each. With none left, a gold one if a spare dig would work here today. */}
        {island.digs > 0 && !island.swept ? (
          <span className="spades">
            {Array.from({ length: island.digs }, (_, i) => (
              <img key={i} className="px" src={shovel} alt="" />
            ))}
          </span>
        ) : (
          island.back &&
          spares > 0 && (
            <span className="spades spare">
              <img className="px" src={shovel} alt="" />
            </span>
          )
        )}
      </span>
      {island.chief && <span className="chief">charted by u/{island.chief.username}</span>}
      {island.rare && <span className="rare">Rare</span>}
    </button>
  );
};

/** One of the players' islands on the players' map, drawn as far as this player has charted it. */
const Shore = ({ isle, mine, here, onPick }: { isle: IsleInfo; mine: boolean; here: boolean; onPick: () => void }) => {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) ctx.putImageData(paintIsland(isle.tiles, hashText(isle.id), P, isle.theme), 0, 0);
  }, [isle]);
  const riddles = `${isle.caches} ${isle.caches === 1 ? 'riddle' : 'riddles'}`;
  return (
    <button
      className={`shore ${here ? 'here' : ''} ${mine ? 'mine' : ''}`}
      onClick={onPick}
      aria-label={mine ? `Your island, ${isle.name}, with ${riddles} and ${isle.diggers} visitors` : `${isle.name}, u/${isle.owner}’s island, with ${riddles}${isle.unsolved > 0 ? ', one nobody has solved' : ''}`}
    >
      {!mine && isle.unsolved > 0 && <span className="new">Unsolved</span>}
      <canvas ref={canvas} className="px" width={W * P} height={H * P} style={{ width: ISLE_W, height: ISLE_H }} />
      <span className="tag">{mine ? 'Your island' : isle.name}</span>
      <span className="count">{mine ? isle.name : `u/${isle.owner}`}</span>
      <span className="count">{mine ? `${riddles} · ${isle.diggers} ${isle.diggers === 1 ? 'visitor' : 'visitors'}` : isle.found > 0 ? `${isle.found} of ${isle.caches} found` : riddles}</span>
    </button>
  );
};

/** The open sea between the islands: paper, a few wave marks, the course, and the old chart's doodles. */
const drawSea = (ctx: CanvasRenderingContext2D, w: number, h: number, islands: IslandInfo[]) => {
  // The same washed paper as the sea on the island sheets: three close tones in soft patches, and a dotted grid.
  const tones = ['#bfdcd8', '#b6d6d3', '#add0ce'];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const grid = (x % 24 === 0 || y % 24 === 0) && (x + y) % 2 === 0;
      const tone = noiseAt(5, x, y, 30) * 3 + (bayer(x, y) - 0.5) * 0.9;
      ctx.fillStyle = grid ? '#b7c0a2' : tones[Math.max(0, Math.min(2, Math.floor(tone)))]!;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < (w * h) / 1400; i++) {
    const d = hash(11, i, 3);
    const x = d % w;
    const y = (d >>> 12) % h;
    ctx.fillStyle = '#aeb898';
    ctx.fillRect(x, y, 2, 1);
    ctx.fillRect(x + 2, y - 1, 2, 1);
    ctx.fillRect(x + 4, y, 2, 1);
  }
  // The course from each island to the next, in dashes of ink.
  ctx.fillStyle = '#8a6c46';
  for (let i = 1; i < islands.length; i++) {
    const from = spotOf(islands[i - 1]!.number);
    const to = spotOf(islands[i]!.number);
    const a = { x: from.x / SCALE, y: from.y / SCALE };
    const b = { x: to.x / SCALE, y: to.y / SCALE };
    const steps = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    for (let s = 0; s < steps; s++) {
      if (s % 3 === 2) continue;
      ctx.fillRect(Math.round(w / 2 + a.x + ((b.x - a.x) * s) / steps), Math.round(h / 2 + a.y + ((b.y - a.y) * s) / steps), 1, 1);
    }
  }
  drawSprite(ctx, ROSE, w - 24, h - 24, INKED);
  drawSprite(ctx, SHIP, 10, h - 22, INKED);
  drawSprite(ctx, SERPENT, w - 34, 12, INKED);
};

/** How far the mouse has to move before a press is a drag and not a click. */
const DRAG_AFTER = 5;

/**
 * Lets a map be dragged about with the mouse. A finger already scrolls it, so this is
 * for a desktop only. A press that turned into a drag is not also a click on the island
 * under it.
 */
const useDragScroll = () => {
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  return {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag.current = { x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d) return;
      // The button was let go outside the window.
      if (e.buttons === 0) return void (drag.current = null);
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < DRAG_AFTER) return;
      d.moved = true;
      e.currentTarget.classList.add('dragging');
      e.currentTarget.scrollTo(d.left - dx, d.top - dy);
    },
    onPointerLeave: (e: PointerEvent<HTMLDivElement>) => {
      if (drag.current?.moved) e.currentTarget.classList.remove('dragging');
      drag.current = null;
    },
    onClickCapture: (e: MouseEvent<HTMLDivElement>) => {
      const moved = drag.current?.moved ?? false;
      drag.current = null;
      e.currentTarget.classList.remove('dragging');
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
  };
};

export const Atlas = ({
  current,
  start,
  me,
  onPick,
  onHome,
  onClose,
}: {
  current: string;
  /** The map to open on. Left out, it is the one the island in view is on. */
  start?: 'players' | null;
  me: Me | null;
  onPick: (id: string) => void;
  /** To the player's own island: the first time, to pick it. */
  onHome: () => void;
  onClose: () => void;
}) => {
  const [world, setWorld] = useState<WorldResponse | null>(null);
  const [turn, setTurn] = useState(0);
  // Two maps. It opens on the one the player's island is on.
  const [map, setMap] = useState<'keeper' | 'players'>(start === 'players' || isIsleId(current) ? 'players' : 'keeper');
  const islands = world?.islands ?? null;
  const sea = useRef<HTMLDivElement | null>(null);
  const waves = useRef<HTMLCanvasElement | null>(null);
  const dragging = useDragScroll();

  useEffect(() => {
    call<WorldResponse>('world').then(setWorld, (e: Error) => showToast(e.message));
  }, []);

  /** A different few of the players' islands. The map itself is left as it is. */
  const others = () => {
    const next = turn + 1;
    setTurn(next);
    call<Pick<WorldResponse, 'picks'>>(`isles?turn=${next}`).then(
      (r) => setWorld((w) => (w ? { ...w, picks: r.picks } : w)),
      (e: Error) => showToast(e.message)
    );
  };

  // The sheet is big enough for every island, and never smaller than the screen.
  const size = useMemo(() => {
    if (!islands) return { w: 0, h: 0 };
    const spots = islands.map((i) => spotOf(i.number));
    const reach = (pick: (s: { x: number; y: number }) => number) => Math.max(...spots.map((s) => Math.abs(pick(s))), 0) * 2;
    return { w: reach((s) => s.x) + ISLE_W + PAD * 2, h: reach((s) => s.y) + ISLE_H + PAD * 2 };
  }, [islands]);

  useEffect(() => {
    const box = sea.current;
    const canvas = waves.current;
    if (!box || !canvas || !islands) return;
    const w = Math.max(size.w, box.clientWidth);
    const h = Math.max(size.h, box.clientHeight);
    canvas.width = Math.ceil(w / SCALE);
    canvas.height = Math.ceil(h / SCALE);
    canvas.style.width = `${canvas.width * SCALE}px`;
    canvas.style.height = `${canvas.height * SCALE}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) drawSea(ctx, canvas.width, canvas.height, islands);
    // Start with the island you are on in the middle of the screen.
    const at = islands.find((i) => i.id === current) ?? islands[islands.length - 1];
    const spot = at ? spotOf(at.number) : { x: 0, y: 0 };
    box.scrollTo(w / 2 + spot.x - box.clientWidth / 2, h / 2 + spot.y - box.clientHeight / 2);
  }, [islands, size, current, map]);

  return (
    <div className="atlas felt" role="dialog" aria-label="World map">
      <div className="top">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={map === 'keeper'} className={map === 'keeper' ? 'on' : ''} onClick={() => setMap('keeper')}>
            The Keeper’s islands
          </button>
          <button role="tab" aria-selected={map === 'players'} className={map === 'players' ? 'on' : ''} onClick={() => setMap('players')}>
            Players’ islands
          </button>
        </div>
        <button className="btn small narrow" onClick={onClose}>
          Back
        </button>
      </div>
      {map === 'keeper' ? (
        <>
          <div className="sea" ref={sea} {...dragging}>
            <div style={{ position: 'relative', width: size.w, minWidth: '100%', height: size.h, minHeight: '100%' }}>
              <canvas ref={waves} className="px waves" aria-hidden="true" />
              {islands?.map((i) => <Isle key={i.id} island={i} here={i.id === current} spares={me?.sparesLeft ?? 0} onPick={() => onPick(i.id)} />)}
            </div>
          </div>
          <div className="lede">
            {islands ? `${islands.length} ${islands.length === 1 ? 'island' : 'islands'}, one a day, with three digs on each. ` : 'Unrolling the chart… '}
            {me && (me.sparesLeft > 0 ? `${me.sparesLeft} spare ${me.sparesLeft === 1 ? 'dig' : 'digs'} left today for going back to one.` : 'No spare digs left today for going back to one.')}
          </div>
        </>
      ) : (
        <>
          <div className="sea shores" {...dragging}>
            {!world && <p className="none">Unrolling the chart…</p>}
            {world &&
              (world.yours ? (
                <Shore isle={world.yours} mine here={world.yours.id === current} onPick={() => onPick(world.yours?.id ?? current)} />
              ) : (
                <button className="shore claim" onClick={onHome}>
                  <span className="plus">+</span>
                  <span className="tag">Your island</span>
                  <span className="count">Pick one, build on it</span>
                  <span className="count">and bury caches there</span>
                </button>
              ))}
            {world?.picks.map((isle) => <Shore key={isle.id} isle={isle} mine={false} here={isle.id === current} onPick={() => onPick(isle.id)} />)}
            {world && world.picks.length === 0 && <p className="none">{world.afloat === 0 ? 'Nobody has buried a cache on their island yet. Yours could be the first.' : 'Nothing new on these. Sail further.'}</p>}
          </div>
          <div className="lede">
            {me ? `${me.visitsLeft} of ${VISITS_PER_DAY} digs left on players’ islands today. ` : `${VISITS_PER_DAY} digs a day on players’ islands. `}
            {world && world.founders > 0 && (!world.yours || world.yours.caches === 0) && `The first ${FOUNDERS} players to bury a cache earn the Founder title. ${world.founders} left. `}
            {world && world.afloat > world.picks.length + (world.yours && world.yours.caches > 0 ? 1 : 0) && (
              <button className="link" onClick={others}>
                Sail further
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
