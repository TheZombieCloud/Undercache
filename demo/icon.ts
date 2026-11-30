// The community's icon, and the same scene painted wider for the app catalog: a treasure chest thrown open on a
// sandbank, seen from a corner and from above. Its lid is back, lined in red, and it is heaped with coins, a crown
// and three cut stones. Coins fly out of it, the red cross of the treasure map is painted on the sand under it, and
// a burst of blue goes out behind.
//
// Every surface is one flat colour and every edge is a hard one: nothing is shaded by a pattern or a formula. The
// box is built from its corners so its lines are true, and everything in and round it is a small drawing placed by hand.

type Pt = readonly [number, number];
type Sprite = readonly string[];
type Paint = string | ((x: number, y: number) => string | null);
/** A sheet of pixels, each a colour or nothing. */
type Layer = { w: number; h: number; px: (string | null)[] };

/** The icon is this many pixels square. The chest is drawn inside a frame of this size wherever it is put. */
export const ICON = 64;

const layer = (w: number, h: number): Layer => ({ w, h, px: Array.from({ length: w * h }, () => null) });
const put = (l: Layer, x: number, y: number, c: string | null) => {
  if (c && x >= 0 && y >= 0 && x < l.w && y < l.h) l.px[y * l.w + x] = c;
};
const got = (l: Layer, x: number, y: number): string | null => (x >= 0 && y >= 0 && x < l.w && y < l.h ? (l.px[y * l.w + x] ?? null) : null);
const ink = (p: Paint, x: number, y: number): string | null => (typeof p === 'string' ? p : p(x, y));

/** True if a point is inside a shape (its corners in order). Pixels are tested at their middles, so a 2 to 1 edge comes out as clean steps. */
const within = (pts: readonly Pt[], px: number, py: number): boolean => {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i] ?? [0, 0];
    const [xj, yj] = pts[j] ?? [0, 0];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const poly = (l: Layer, pts: readonly Pt[], paint: Paint) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) if (within(pts, x + 0.5, y + 0.5)) put(l, x, y, ink(paint, x, y));
  }
};
const oval = (l: Layer, cx: number, cy: number, rx: number, ry: number, paint: Paint) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) put(l, x, y, ink(paint, x, y));
  }
};
/** A small drawing, a letter to a pixel, in the colours given. */
const stamp = (l: Layer, rows: Sprite, x: number, y: number, colours: Record<string, string>) => {
  rows.forEach((row, r) => [...row].forEach((letter, c) => put(l, x + c, y + r, colours[letter] ?? null)));
};
/** One sheet laid on another, its corner at (x, y). */
const over = (base: Layer, top: Layer, x = 0, y = 0) => {
  top.px.forEach((c, i) => put(base, x + (i % top.w), y + Math.floor(i / top.w), c));
};
/** The line round a drawing: every empty pixel that touches it. */
const edged = (l: Layer, colour: string): Layer => {
  const out = layer(l.w, l.h);
  for (let y = 0; y < l.h; y++) {
    for (let x = 0; x < l.w; x++) if (!got(l, x, y) && (got(l, x - 1, y) || got(l, x + 1, y) || got(l, x, y - 1) || got(l, x, y + 1))) put(out, x, y, colour);
  }
  return out;
};
/** A small drawing with a line round it, so it stands off whatever it lies on. */
const stampEdged = (l: Layer, rows: Sprite, x: number, y: number, colours: Record<string, string>, line: string) => {
  const w = Math.max(...rows.map((row) => row.length));
  const one = layer(w + 2, rows.length + 2);
  stamp(one, rows, 1, 1, colours);
  over(l, edged(one, line), x - 1, y - 1);
  over(l, one, x - 1, y - 1);
};

// ---- the colours ----
const LINE = '#2e1c28';
const GOLD = { shine: '#fffbe6', rim: '#fff3b8', light: '#ffe98f', mid: '#ffc93c', dark: '#e09a2c', deep: '#b06f22' };
const WOOD = { light: '#eba55a', mid: '#cf7a3a', dark: '#9a5330' };
/** The same wood on the side turned from the light. */
const SHADE = { light: '#9a5330', mid: '#7d4229', dark: '#4f2a24' };
const LINING = { light: '#f2643f', mid: '#d83c30', dark: '#a82a30' };
const SAND = { top: '#ffe7a6', shade: '#e9c877', low: '#d1a85a', shadow: '#d9b46a' };
/** The burst behind the chest, in rings out from the gold: how far each reaches, and its two blues. */
const RINGS: readonly (readonly [number, string, string])[] = [
  [25, '#3a98e2', '#52b0f0'],
  [72, '#2473c6', '#2f88d8'],
  [Infinity, '#1c5fae', '#2168ba'],
];
const SKY: readonly string[] = RINGS.flatMap(([, a, b]) => [a, b]);
/** How wide each wedge of the burst is, in degrees. They are uneven, as drawn by hand. */
const WEDGES = [22, 24, 21, 25, 22, 23, 24, 21, 23, 22, 25, 21, 24, 22, 20, 21];
const wedgeAt = (degrees: number): number => {
  let left = degrees;
  for (let i = 0; i < WEDGES.length; i++) {
    const wide = WEDGES[i] ?? 0;
    if (left < wide) return i;
    left -= wide;
  }
  return 0;
};

// ---- the box ----
/** Where the chest's front corner stands in its frame, and its size: across, deep and high. Across and deep are in steps of two pixels along and one up. */
const [OX, OY] = [30, 57];
const [ACROSS, DEEP, HIGH] = [13, 9, 13];
/** The lid, thrown back past upright: how far it reaches up, and how far back it leans for each pixel up. */
const LID = 17;
const LEAN = 1 / 16;
/** A point of the chest: `a` along its long side, `b` along its short side, `z` pixels up. */
const P = (a: number, b: number, z = 0): Pt => [OX + 2 * a - 2 * b, OY - a - b - z];
/** A point of the inside of the lid: `a` along it, `s` pixels up it from the hinge. */
const Q = (a: number, s: number): Pt => P(a, DEEP + s * LEAN, HIGH + s);

/** The long side, facing the light: two planks between a brass lip and a brass foot, a strap at each end and a lock. */
const longSide = (x: number, y: number): string => {
  const a = (x + 0.5 - OX) / 2;
  const z = OY - a - (y + 0.5);
  if (z >= HIGH - 1) return GOLD.light;
  if (z >= HIGH - 2) return GOLD.mid;
  if (z < 1) return GOLD.deep;
  if (z < 2) return GOLD.dark;
  if (a < 0.75) return GOLD.light;
  if (a < 1.5) return GOLD.mid;
  if (a > ACROSS - 1.5) return GOLD.dark;
  // The lip's shadow on the wood under it.
  if (z >= HIGH - 3) return WOOD.dark;
  const off = Math.abs(a - ACROSS / 2);
  if (off < 1.75 && z >= 4.5) {
    if (off < 0.5 && z >= 6 && z < 9) return LINE;
    if (off >= 1.25 || z < 5.5) return GOLD.dark;
    return a < ACROSS / 2 - 0.5 ? GOLD.light : GOLD.mid;
  }
  // The gap between the planks, and the lit top edge of each.
  if (z >= 5.5 && z < 6.5) return WOOD.dark;
  if ((z >= 9 && z < 10) || (z >= 4.5 && z < 5.5)) return WOOD.light;
  return WOOD.mid;
};

/** The short side, turned from the light. */
const shortSide = (x: number, y: number): string => {
  const b = (OX - (x + 0.5)) / 2;
  const z = OY - b - (y + 0.5);
  if (z >= HIGH - 1) return GOLD.mid;
  if (z >= HIGH - 2) return GOLD.dark;
  if (z < 2) return GOLD.deep;
  if (b < 1.5) return GOLD.dark;
  if (b > DEEP - 1.5) return GOLD.deep;
  if (z >= HIGH - 3) return SHADE.dark;
  if (z >= 5.5 && z < 6.5) return SHADE.dark;
  if ((z >= 9 && z < 10) || (z >= 4.5 && z < 5.5)) return SHADE.light;
  return SHADE.mid;
};

/** The inside of the lid: a brass frame round a red lining, darker under the frame. */
const lidInside = (x: number, y: number): string => {
  const s = (OY - (x + 0.5 - OX) / 2 - 2 * DEEP - HIGH - (y + 0.5)) / (1 + 2 * LEAN);
  const a = (x + 0.5 - OX) / 2 + DEEP + s * LEAN;
  if (s > LID - 1.2) return GOLD.light;
  if (s > LID - 2.6) return GOLD.mid;
  if (a > ACROSS - 0.9) return GOLD.mid;
  if (a < 0.9) return GOLD.dark;
  if (s > LID - 4.2 || a > ACROSS - 1.6 || a < 1.6) return LINING.dark;
  return LINING.mid;
};

// ---- the small drawings ----
const GOLDS = { Z: GOLD.light, w: GOLD.shine, Y: GOLD.mid, y: GOLD.dark };
type Drawing = { rows: Sprite; colours: Record<string, string>; line: string };
const gold = (rows: Sprite): Drawing => ({ rows, colours: GOLDS, line: GOLD.deep });
const THINGS = {
  /** A coin lying flat, with a glint and without, a small one, one tipped up and one on its edge. */
  flat: gold(['.ZZZZ.', 'ZwZZZZ', 'YZZZZY', '.yyyy.']),
  plain: gold(['.ZZZZ.', 'ZZZZZZ', 'YZZZZY', '.yyyy.']),
  small: gold(['.ZZZ.', 'ZwZZY', '.yyy.']),
  tilt: gold(['..ZZ.', '.ZwZY', 'ZZZYY', 'ZZYY.', '.yy..']),
  stand: gold(['.ZZZ.', 'ZwZZY', 'ZZYZY', 'ZZZYY', 'ZYYYy', '.yyy.']),
  crown: {
    rows: ['.Z....Z....Z.', 'ZwZ..ZwZ..ZwZ', '.Z....Z....Z.', '.ZZ..ZZZ..ZZ.', '.ZYZZYYYZZYZ.', '.ZYYYYYYYYYZ.', '.YRYYYEYYYRY.', '.yYYYYYYYYYy.', '..yyyyyyyyy..'],
    colours: { ...GOLDS, R: '#e0303a', E: '#36b85a' },
    line: GOLD.deep,
  },
  ruby: {
    rows: ['..lll..', '.lwlmm.', 'llmmmmd', 'lmmmmdd', 'mmmmddd', '.mddd..', '..dd...'],
    colours: { l: '#ff8f7d', w: '#ffe1da', m: '#e0303a', d: '#9a1f33' },
    line: '#5a1426',
  },
  emerald: {
    rows: ['.llll.', 'lwlmmd', 'llmmmd', 'lmmmdd', 'lmmddd', '.dddd.'],
    colours: { l: '#9ff0a0', w: '#e9ffe0', m: '#36b85a', d: '#1f7a45' },
    line: '#135232',
  },
  sapphire: {
    rows: ['..l..', '.lwm.', 'llmmd', 'lmmdd', '.mdd.', '..d..'],
    colours: { l: '#9fd0ff', w: '#eaf6ff', m: '#3f7be0', d: '#2a4aa8' },
    line: '#1b2f6e',
  },
} satisfies Record<string, Drawing>;
export type Thing = keyof typeof THINGS;
export type Placed = readonly [Thing, number, number];

/** What lies on the coins, back to front. */
const LOOT: readonly Placed[] = [
  ['crown', 19, 15],
  ['stand', 43, 21],
  ['sapphire', 38, 23],
  ['ruby', 24, 27],
  ['emerald', 34, 32],
];
/** Coins thrown clear of the chest, and one on the sand. */
const LOOSE: readonly Placed[] = [
  ['stand', 43, 6],
  ['flat', 51, 14],
  ['tilt', 56, 24],
  ['small', 15, 54],
];
/** The cross painted on the sand, seen flattened. The chest stands on one arm of it. */
const CROSS: Sprite = ['RRR...........RRRR', '.RRRRR......RRRR..', '....RRRR..RRRR....', '......RRRRRR......', '....RRRR..RRRR....', '..RRRR......RRRRR.', 'rRRR...........RRr'];
const STARS: readonly Sprite[] = [
  ['.w.', 'www', '.w.'],
  ['..w..', '.www.', 'wwwww', '.www.', '..w..'],
  ['...w...', '...w...', '..www..', 'wwwwwww', '..www..', '...w...', '...w...'],
];
/** A glint: how big it is (0 to 2), and where. */
export type Glint = readonly [number, number, number];
/** One in the air, one on the ruby, one by the sapphire, one off the lid. */
const GLINTS: readonly Glint[] = [
  [2, 45, 14],
  [1, 25, 24],
  [0, 36, 20],
  [1, 12, 8],
];
/** A little unevenness for where each coin of the heap lies. */
const STRAY = [0, 1, 0, -1, 0, 0, 1, 0, -1, 1];

/** The chest alone in its frame, with the dark line round it. */
const chest = (): Layer => {
  const c = layer(ICON, ICON);
  // The end of the lid: its arched back, seen from the side.
  const arch: readonly Pt[] = [[LID, 0.5], [LID - 2, 1.6], [LID - 5, 2.5], [LID - 9, 2.7], [LID - 12, 2.2], [LID - 15, 1.2], [0, 0.3]];
  poly(c, [Q(0, 0), Q(0, LID), ...arch.map(([s, e]): Pt => P(0, DEEP + s * LEAN + e, HIGH + s))], SHADE.mid);
  for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) if (got(c, x, y) && !got(c, x - 1, y)) put(c, x, y, GOLD.deep);
  poly(c, [Q(0, 0), Q(ACROSS, 0), Q(ACROSS, LID), Q(0, LID)], lidInside);
  // The box: its two sides, the brass lip round its mouth, and the dark just inside the lip.
  poly(c, [P(0, 0), P(0, 0, HIGH), P(0, DEEP, HIGH), P(0, DEEP)], shortSide);
  poly(c, [P(0, 0), P(ACROSS, 0), P(ACROSS, 0, HIGH), P(0, 0, HIGH)], longSide);
  poly(c, [P(0, 0, HIGH), P(ACROSS, 0, HIGH), P(ACROSS, DEEP, HIGH), P(0, DEEP, HIGH)], GOLD.rim);
  poly(c, [P(1, 1, HIGH), P(ACROSS - 1, 1, HIGH), P(ACROSS - 1, DEEP - 1, HIGH), P(1, DEEP - 1, HIGH)], SHADE.dark);

  // The gold: a mound in two flat tones, heaped over the lip, with the coins laid on it like scales, back to front.
  const [mx, my, mrx, mry] = [34, 31.5, 15.5, 8.5];
  const left = P(1, DEEP - 1, HIGH);
  const front = P(1, 1, HIGH);
  const right = P(ACROSS - 1, 1, HIGH);
  const behindLip: readonly Pt[] = [left, front, right, [right[0], 0], [left[0], 0]];
  const heap = layer(ICON, ICON);
  oval(heap, mx, my, mrx, mry, (x, y) => (within(behindLip, x + 0.5, y + 0.5) ? (y < my - 4 ? GOLD.light : GOLD.mid) : null));
  over(c, edged(heap, GOLD.deep));
  over(c, heap);
  const sits = (x: number, y: number): boolean => [1, 4].every((dx) => got(heap, x + dx, y + 2) && within(behindLip, x + dx + 0.5, y + 3.5));
  const place = ([kind, x, y]: Placed) => {
    const thing: Drawing = THINGS[kind];
    stampEdged(c, thing.rows, x, y, thing.colours, thing.line);
  };
  let count = 0;
  for (let row = 0; row < 7; row++) {
    for (let x = 16 + (row % 2) * 3; x < 50; x += 6) {
      const at = [x + (STRAY[count % STRAY.length] ?? 0), 21 + row * 3 + (STRAY[(count + 3) % STRAY.length] ?? 0)] as const;
      count++;
      if (!sits(at[0], at[1])) continue;
      place([count % 3 === 1 ? 'flat' : 'plain', at[0], at[1]]);
      // The heap takes in its coins, so the lining can tell where the gold is.
      stamp(heap, THINGS.plain.rows, at[0], at[1], GOLDS);
    }
  }
  for (const item of LOOT) place(item);
  // The lining is lit where it is nearest the gold.
  for (let y = 0; y < ICON; y++) {
    for (let x = 0; x < ICON; x++) {
      if (got(c, x, y) !== LINING.mid) continue;
      if (got(heap, x, y + 2) || got(heap, x, y + 3) || got(heap, x + 1, y + 2) || got(heap, x - 1, y + 2)) put(c, x, y, LINING.light);
    }
  }
  const lined = layer(ICON, ICON);
  over(lined, edged(c, LINE));
  over(lined, c);
  return lined;
};

/**
 * Where the chest goes in a wider picture, and what the picture adds round it. All places are in the picture's
 * own pixels.
 */
export type Setting = {
  /** The top left corner of the chest's frame. */
  at: Pt;
  /** How far the sandbank reaches to each side and up and down. */
  bank?: readonly [number, number];
  /** More coins and stones in the air. */
  loose?: readonly Placed[];
  /** More glints. */
  glints?: readonly Glint[];
  /** False for the sky alone, with no sandbank and no chest. */
  chest?: boolean;
};

/** Paints the scene, one pixel of the canvas to a pixel of the drawing. */
export const drawScene = (ctx: CanvasRenderingContext2D, w: number, h: number, setting: Setting): void => {
  const [ox, oy] = setting.at;
  const art = layer(w, h);
  // The gold is where the burst comes from.
  const [gx, gy] = [ox + 33, oy + 30];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [dx, dy] = [x + 0.5 - gx, y + 0.5 - gy];
      const far = Math.hypot(dx, dy);
      const ring = RINGS.find(([reach]) => far < reach) ?? RINGS[0];
      const odd = wedgeAt(((Math.atan2(dy, dx) * 180) / Math.PI + 367) % 360) % 2 === 1;
      put(art, x, y, ring ? (odd ? ring[2] : ring[1]) : null);
    }
  }

  // ---- the sandbank: shallows, surf, sand with its nearer edge in shade, the chest's shadow and the cross ----
  const [ix, iy] = [ox + 32, oy + 49];
  const [irx, iry] = setting.bank ?? [28, 13];
  if (setting.chest !== false) {
    oval(art, ix, iy, irx + 3.2, iry + 2.6, '#7fdcd8');
    oval(art, ix, iy, irx + 1.4, iry + 1.2, '#f4fffb');
    oval(art, ix, iy, irx, iry, (x, y) => {
      const d = ((x + 0.5 - ix) / irx) ** 2 + ((y + 0.5 - iy) / iry) ** 2;
      if (d > 0.78 && y > iy + 2) return d > 0.9 ? SAND.low : SAND.shade;
      return SAND.top;
    });
    const moved = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [x + ox, y + oy]);
    poly(art, moved([P(0, DEEP), P(0, 0), [OX - 10, OY + 4], [OX - 2 * DEEP - 11, OY - DEEP + 3]]), (x, y) => (got(art, x, y) === SAND.top ? SAND.shadow : null));
    stamp(art, CROSS, ox + 37, oy + 50, { R: '#de3a2e', r: '#9c2430' });

    // The chest, with a white line outside its dark one wherever it stands against the sky.
    const lined = chest();
    edged(lined, '#ffffff').px.forEach((white, i) => {
      const [x, y] = [ox + (i % ICON), oy + Math.floor(i / ICON)];
      if (white && SKY.includes(got(art, x, y) ?? '')) put(art, x, y, white);
    });
    over(art, lined, ox, oy);
  }

  // Coins thrown clear, each with a line round it, and the glints.
  const loose: readonly Placed[] = setting.chest === false ? [] : [...LOOSE.map(([kind, x, y]): Placed => [kind, x + ox, y + oy]), ...(setting.loose ?? [])];
  for (const [kind, x, y] of loose) {
    const thing: Drawing = THINGS[kind];
    stampEdged(art, thing.rows, x, y, thing.colours, LINE);
  }
  const glints: readonly Glint[] = setting.chest === false ? [] : [...GLINTS.map(([size, x, y]): Glint => [size, x + ox, y + oy]), ...(setting.glints ?? [])];
  for (const [size, x, y] of glints) stamp(art, STARS[size] ?? [], x, y, { w: '#ffffff' });

  art.px.forEach((colour, i) => {
    if (!colour) return;
    ctx.fillStyle = colour;
    ctx.fillRect(i % w, Math.floor(i / w), 1, 1);
  });
};

/** Paints the icon. */
export const drawIcon = (ctx: CanvasRenderingContext2D): void => drawScene(ctx, ICON, ICON, { at: [0, 0] });
