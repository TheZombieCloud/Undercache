// Writing aid: what each island of the bank has on its chart, and squares that relations between
// things land on, each already checked to be free land. The riddles themselves are written by hand.
//   node --experimental-strip-types --no-warnings scripts/riddles/cands.mjs . <from> <to>
import { DIRS, island, load } from './rlib.mjs';
const root = process.argv[2];
const lib = await load(root);
const { recipeOf } = lib;
const sample = (list, k, seed) => {
  if (list.length <= k) return list;
  const out = [];
  for (let i = 0; i < k; i++) out.push(list[Math.floor(((i + ((seed * 7) % 10) / 10) * list.length) / k) % list.length]);
  return [...new Set(out)];
};
for (let n = Number(process.argv[3]); n <= Number(process.argv[4]); n++) {
  const I = island(lib, n);
  const r = recipeOf(4100 + n);
  const { site, land, free, tile, ref, at, nameOf } = I;
  const shown = site.landmarks.filter((l) => !l.hidden);
  const counts = {};
  for (const l of shown) counts[nameOf(l)] = (counts[nameOf(l)] ?? 0) + 1;
  const one = shown.filter((l) => counts[nameOf(l)] === 1 && l.kind !== 'bridge');
  const ok = (how) => { const before = I.errors.length; const p = I.solve(how); const good = I.errors.length === before && p; I.errors.length = before; return good ? p : null; };
  const landCount = [...site.tiles].filter((t) => t !== '~').length;
  console.log(`\n=== ${n} === ${r.size} ${r.shape} ${r.theme}, land ${landCount}`);
  console.log('things: ' + one.filter((l) => !I.isBig(l.kind)).map((l) => `${nameOf(l)}${I.THINGS[l.kind].points ? (l.west ? '>W' : '>E') : ''} ${ref(at(l.cell))}`).join(', '));
  console.log('several: ' + Object.entries(counts).filter(([, c]) => c > 1).map(([k, c]) => `${k} x${c} (${shown.filter((l) => nameOf(l) === k).map((l) => ref(at(l.cell))).join(' ')})`).join(', ') + ' | hidden: ' + site.landmarks.filter((l) => l.hidden).map(nameOf).join(', '));
  for (const l of one.filter((l) => I.isBig(l.kind))) {
    const name = nameOf(l);
    const bits = [`own ${ref(at(l.cell))}`];
    for (const d of 'NSEW') {
      const e = I.end(l, d);
      const outs = [1, 2, 3].filter((k) => ok(`step ${name}@${d},${d},${k}`)).join('');
      const sea = ok(`sea ${name}@${d},${d}`);
      bits.push(`@${d} ${ref(e)}${outs ? ` +${outs}` : ''}${sea ? ` sea=${ref(sea)}` : ''}`);
    }
    const open = I.openIn(l);
    if (open.length) bits.push(`OPEN ${open.map((c) => ref(at(c))).join(' ')}`);
    console.log(`  BIG ${name} [${I.THINGS[l.kind].shape.join('/')}]: ${bits.join(', ')}`);
  }
  // Water inland: cells of water with land within three squares on two opposite sides.
  const fresh = [];
  for (let y = 0; y < I.H; y++) for (let x = 0; x < I.W; x++) {
    if (land(x, y)) continue;
    const span = (dx, dy) => { for (let k = 1; k <= 4; k++) if (land(x + dx * k, y + dy * k)) return true; return false; };
    if ((span(1, 0) && span(-1, 0)) || (span(0, 1) && span(0, -1))) fresh.push(ref({ x, y }));
  }
  console.log(`water inland or narrow: ${fresh.length} squares${fresh.length ? `, ${fresh[0]} to ${fresh[fresh.length - 1]}` : ''}; bridges: ${shown.filter((l) => l.kind === 'bridge').map((l) => ref(at(l.cell))).join(' ') || 'none'}`);
  const names = one.map(nameOf);
  const mid = [], ext = [], cross = [], sea = [], across = [], cnt = [], slide = [], near = [], knight = [];
  for (const a of names) {
    for (const b of names) {
      if (a === b) continue;
      const pa = I.thing(a), pb = I.thing(b);
      const d = Math.max(Math.abs(pa.x - pb.x), Math.abs(pa.y - pb.y));
      const line = pa.x === pb.x ? (pb.y < pa.y ? ' (b due N)' : ' (b due S)') : pa.y === pb.y ? (pb.x < pa.x ? ' (b due W)' : ' (b due E)') : '';
      if (a < b && d <= 12) { const p = ok(`mid ${a},${b}`); if (p) mid.push(`${a}+${b}=${ref(p)}${line}`); }
      if (d >= 2 && d <= 8) { const p = ok(`ext ${a},${b}`); if (p) ext.push(`${a}>${b}=${ref(p)}${line}`); }
      if (Math.abs(pa.y - pb.y) >= 3 && Math.abs(pa.x - pb.x) >= 3 && Math.abs(pa.y - pb.y) <= 10) { const p = ok(`cross ${a},${b}`); if (p) cross.push(`${a}|${b}=${ref(p)}${pb.y > pa.y ? 'S' : 'N'}`); }
    }
    const pa = I.thing(a);
    for (const d of 'NSEW') {
      const [dx, dy] = DIRS[d];
      const s = ok(`sea ${a},${d}`);
      if (s) { const k = Math.abs(s.x - pa.x) + Math.abs(s.y - pa.y); let w = 1; while (w < 9 && !land(s.x + dx * (w + 1), s.y + dy * (w + 1))) w++; if (k <= 8) sea.push(`${a} ${d}${k}=${ref(s)}${w < 9 ? `(water ${w} wide)` : ''}`); }
      const x = ok(`across ${a},${d}`);
      if (x) across.push(`${a} ${d}=${ref(x)}`);
      for (const [k, c] of Object.entries(counts)) if (c >= 2 && c <= 5 && ok(`step ${a},${d},#${k}`)) cnt.push(`${a} ${d} #${k}(${c})`);
      const sl = ok(`slide ${a},${d}`);
      if (sl) {
        const stop = { x: sl.x + dx, y: sl.y + dy };
        const by = site.landmarks.find((l) => I.footprint(l).some((c) => at(c).x === stop.x && at(c).y === stop.y));
        if (by && !by.hidden) slide.push(`${a} ${d}=${ref(sl)} stopped by ${nameOf(by)}`);
      }
      for (const t of 'chm') { const p = ok(`near ${a},${d},${t}`); if (p && Math.abs(p.x - pa.x) + Math.abs(p.y - pa.y) <= 7) near.push(`${a} ${d} ${t}=${ref(p)}`); }
    }
  }
  if (names.includes('chess knight')) for (const b of names) { if (b !== 'chess knight') { const p = ok(`knight chess knight,${b}`); if (p) knight.push(`${b}=${ref(p)}`); } }
  console.log('mid: ' + sample(mid, 9, n).join(', '));
  console.log('ext: ' + sample(ext, 8, n).join(', '));
  console.log('cross(col|row): ' + sample(cross, 6, n).join(', '));
  console.log('to water: ' + sample(sea, 8, n).join(', '));
  console.log('across water: ' + sample(across, 8, n).join(', '));
  console.log('count: ' + sample(cnt, 8, n).join(', '));
  console.log('slide: ' + sample(slide, 6, n).join(', '));
  console.log('ground (c field, h high, m marsh): ' + sample(near, 6, n).join(', '));
  if (knight.length) console.log('knight near: ' + sample(knight, 6, n).join(', '));
  const most = (d) => { const before = I.errors.length; const p = I.thing('@' + d); const tie = I.errors.length !== before; I.errors.length = before; const l = site.landmarks.find((o) => o.cell === p.y * I.W + p.x); return tie ? 'tie' : nameOf(l); };
  console.log(`furthest: N ${most('N')}, S ${most('S')}, E ${most('E')}, W ${most('W')}`);
}
