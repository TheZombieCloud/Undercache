// Every title there is, as the tag it is worn as in the game and as the flair it becomes on Reddit.
// For looking at the tiers side by side: npm run demo, then open flair.html (the recorder films it).
import '../src/client/fonts';
import '../src/client/index.css';
import './flair.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Pill } from '../src/client/sheets';
import { FEATS, LADDERS, titleLook, wornTitle } from '../src/shared/rules';
import type { Stats, Title } from '../src/shared/rules';

const NONE: Stats = { finds: 0, firsts: 0, hides: 0, royalties: 0, streak: 0, best: 0, sweeps: 0, signed: 0, kinds: 0, stars: 0 };

/** Each rung of a ladder, as it reads for a player who has just reached it. */
const rungs = LADDERS.map((l) => ({
  name: l.name,
  titles: l.rungs.flatMap((r) => {
    const stats: Stats = { ...NONE, [r.stat]: r.need, ...(r.stat === 'best' ? { streak: r.need } : {}), ...(l.id === 'hides' ? { hides: 1 } : {}) };
    const title = wornTitle(stats, [], l.id);
    return title ? [title] : [];
  }),
}));
const feats = FEATS.flatMap((f) => {
  const title = wornTitle({ ...NONE, signed: 10 }, [f.id], f.id);
  return title ? [title] : [];
});

/** How Reddit shows a flair beside a name: one flat colour, one line of text. */
const Flair = ({ title }: { title: Title }) => {
  const look = titleLook(title);
  return (
    <span className="reddit" style={{ background: look.bg, color: look.light ? '#ffffff' : '#1a1a1b' }}>
      {title.flair}
    </span>
  );
};

const Row = ({ name, titles }: { name: string; titles: Title[] }) => (
  <section>
    <h3>{name}</h3>
    <div className="pair">
      <div className="tags">
        {titles.map((t) => (
          <Pill key={t.id} title={t} />
        ))}
      </div>
      <div className="flairs">
        {titles.map((t) => (
          <span key={t.id} className="line">
            <b>u/player</b>
            <Flair title={t} />
          </span>
        ))}
      </div>
    </div>
  </section>
);

const Sheet = () => (
  <div className="flair-sheet">
    <header>
      <h2>Every title, by tier</h2>
      <p>Left: the tag in the game. Right: the same title as flair on Reddit, where a flair is one colour and one line of text.</p>
    </header>
    {rungs.map((r) => (
      <Row key={r.name} name={r.name} titles={r.titles} />
    ))}
    <Row name="Feats" titles={feats} />
  </div>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sheet />
  </StrictMode>
);
