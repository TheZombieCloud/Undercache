/*
 * The game's sounds, made on the spot from a few oscillators and a burst of noise: no
 * files to load. Nothing plays until the player has tapped something (browsers insist),
 * and nothing at all if they have turned the sound off, which is remembered.
 */

const KEY = 'undercache:quiet';

const recall = (): boolean => {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

let quiet = typeof window !== 'undefined' && recall();
let audio: AudioContext | null = null;

export const isQuiet = (): boolean => quiet;

export const setQuiet = (on: boolean): void => {
  quiet = on;
  try {
    window.localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Storage is off: the choice lasts until the page is closed.
  }
};

/** The sound card, once the player has made a move. Null if the sound is off or the browser has none. */
const out = (): AudioContext | null => {
  if (quiet || typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null;
  try {
    audio ??= new window.AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    return audio;
  } catch {
    return null;
  }
};

type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth';

/** One note: a pitch (sliding to `to` if given), when it starts, how long it rings, and how loud. */
const note = (a: AudioContext, pitch: number, at: number, ring: number, loud: number, wave: Wave = 'triangle', to?: number): void => {
  const start = a.currentTime + at;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(pitch, start);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, start + ring);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(loud, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + ring);
  osc.connect(gain).connect(a.destination);
  osc.start(start);
  osc.stop(start + ring + 0.02);
};

/** A burst of noise through a filter: earth, a rattle, a puff. */
const hiss = (a: AudioContext, at: number, ring: number, loud: number, pitch: number, kind: 'lowpass' | 'bandpass' = 'bandpass'): void => {
  const start = a.currentTime + at;
  const frames = Math.max(1, Math.floor(a.sampleRate * ring));
  const buffer = a.createBuffer(1, frames, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = kind;
  filter.frequency.value = pitch;
  const gain = a.createGain();
  gain.gain.setValueAtTime(loud, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + ring);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(start);
};

/** Each sound of the game. `at` is how many seconds from now it should start, so a sound can be set to land with what the map shows. */
export const sound = {
  /** The shovel goes in: a thud of earth and a scrape. */
  dig: (at = 0): void => {
    const a = out();
    if (!a) return;
    note(a, 120, at, 0.13, 0.4, 'sine', 62);
    hiss(a, at, 0.1, 0.35, 420, 'lowpass');
    hiss(a, at + 0.08, 0.07, 0.12, 1900);
  },
  /** Nothing here: a dull knock. */
  miss: (at = 0): void => {
    const a = out();
    if (a) note(a, 196, at, 0.16, 0.22, 'triangle', 128);
  },
  /** A number on the hole: the nearer the cache, the more and the higher the blips. */
  near: (steps: number, at = 0): void => {
    const a = out();
    if (!a) return;
    const blips = steps <= 1 ? [784, 988, 1175] : steps === 2 ? [659, 784] : steps === 3 ? [587] : [440];
    blips.forEach((pitch, i) => note(a, pitch, at + i * 0.085, 0.11, 0.14, 'square'));
  },
  /** The chest comes up out of the ground. */
  rise: (at = 0): void => {
    const a = out();
    if (!a) return;
    note(a, 88, at, 0.16, 0.38, 'sine', 150);
    hiss(a, at, 0.12, 0.2, 520, 'lowpass');
  },
  /** It shakes, something loose inside it. */
  rattle: (at = 0): void => {
    const a = out();
    if (!a) return;
    for (let i = 0; i < 3; i++) hiss(a, at + i * 0.07, 0.04, 0.16, 2600);
  },
  /** The lid goes back and the gold spills: a creak, then coins. */
  open: (at = 0): void => {
    const a = out();
    if (!a) return;
    note(a, 210, at, 0.2, 0.07, 'sawtooth', 340);
    note(a, 660, at + 0.16, 0.07, 0.16, 'sine');
    const coins = [1568, 2093, 1760, 2637, 2349, 1976, 2793, 2093];
    coins.forEach((pitch, i) => note(a, pitch, at + 0.2 + i * 0.045, 0.14, 0.1, 'triangle'));
  },
  /** A cache found: a rising run of four. `first` adds two more on top, for the first to find it. */
  find: (first: boolean, at = 0): void => {
    const a = out();
    if (!a) return;
    const run = first ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    run.forEach((pitch, i) => {
      note(a, pitch, at + i * 0.09, 0.26, 0.17, 'triangle');
      note(a, pitch * 2, at + i * 0.09, 0.18, 0.04, 'sine');
    });
    note(a, run[run.length - 1]! * 2, at + run.length * 0.09, 0.5, 0.05, 'sine');
  },
  /** What was inside: one bright note, two for something uncommon, a climbing sparkle and a bell for something rare. */
  keepsake: (rarity: 'common' | 'uncommon' | 'rare', at = 0): void => {
    const a = out();
    if (!a) return;
    if (rarity === 'common') note(a, 1319, at, 0.3, 0.13, 'sine');
    else if (rarity === 'uncommon') [1319, 1760].forEach((pitch, i) => note(a, pitch, at + i * 0.1, 0.32, 0.13, 'sine'));
    else {
      [1047, 1319, 1568, 2093, 2637, 3136].forEach((pitch, i) => note(a, pitch, at + i * 0.055, 0.2, 0.1, 'triangle'));
      note(a, 2093, at + 0.36, 0.9, 0.12, 'sine');
      note(a, 3136, at + 0.36, 0.7, 0.05, 'sine');
    }
  },
  /** Something new in the field guide: two soft notes. */
  chime: (at = 0): void => {
    const a = out();
    if (!a) return;
    note(a, 880, at, 0.22, 0.09, 'sine');
    note(a, 1175, at + 0.11, 0.3, 0.09, 'sine');
  },
  /** A new title. */
  title: (at = 0): void => {
    const a = out();
    if (!a) return;
    [392, 523, 659, 784].forEach((pitch, i) => {
      note(a, pitch, at + i * 0.11, i === 3 ? 0.5 : 0.2, 0.13, 'triangle');
      note(a, pitch, at + i * 0.11, i === 3 ? 0.4 : 0.15, 0.03, 'square');
    });
  },
};
