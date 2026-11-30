// Checks the hand-written riddles in data.mjs against their islands, and once all 32 are there
// writes scripts/bank-draft.mjs from them. Then run scripts/bank.mjs build.
//   node --experimental-strip-types --no-warnings scripts/riddles/check.mjs . [show]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WORD, island, load } from './rlib.mjs';
import { ALL } from './data.mjs';
const root = process.argv[2];
const lib = await load(root);
const bad = [];
const out = [];
const texts = new Set();
const ops = {};
for (const [key, riddles] of Object.entries(ALL)) {
  const I = island(lib, Number(key));
  const say = (m) => bad.push(`island ${key}: ${m}`);
  if (riddles.length !== 3) say(`${riddles.length} riddles`);
  const banked = lib.BANK.find((b) => b.seed === 4100 + Number(key));
  const rows = riddles.map(([how, text], i) => {
    const before = I.errors.length;
    const p = I.solve(how);
    for (const e of I.errors.slice(before)) say(e);
    // A riddle the bank already holds must still land on the square it is buried on.
    const buried = banked?.riddles[i];
    if (p && buried && buried.riddle === text && buried.cell !== p.y * I.W + p.x) say(`${how} now lands on ${I.ref(p)}, not where the bank has it buried`);
    const op = how.split(' ')[0];
    const args = how.slice(how.indexOf(' ') + 1).split(',');
    // The words have to go the way the relation does.
    const dir = ['sea', 'across', 'step', 'slide', 'near'].includes(op) ? args[1] : null;
    if (dir && !text.includes(WORD[dir])) say(`${how}: the riddle never says ${WORD[dir]}`);
    if (op === 'cross') { const a = I.thing(args[0]); const b = I.thing(args[1]); const way = b.y > a.y ? 'south' : 'north'; if (!text.includes(way)) say(`${how} goes ${way}, the riddle says otherwise`); }
    if (/[:;—–]/.test(text) || text.length > 100) say(`${text.length} letters, or a colon or dash: ${text}`);
    if (texts.has(text)) say(`said before: ${text}`);
    texts.add(text);
    if (i === 0) ops[op] = (ops[op] ?? 0) + 1;
    return { spot: p ? I.ref(p) : '??', text, how, op: op === 'step' && args[2].startsWith('#') ? 'count' : op };
  });
  if (new Set(rows.map((r) => r.spot)).size !== 3) say('two riddles share a square');
  if (new Set(rows.map((r) => r.op)).size !== 3) say(`two riddles work the same way (${rows.map((r) => r.op).join(', ')})`);
  out.push(`  ${key}: [\n${rows.map((r) => `    ['${r.spot}', '${r.text}'],`).join('\n')}\n  ],`);
  if (process.argv[3] === 'show') console.log(key, rows.map((r) => `${r.spot} (${r.how})`).join(' | '));
}
console.log('easy riddles by kind:', JSON.stringify(ops));
if (bad.length > 0) {
  console.error(bad.join('\n'));
  process.exit(1);
}
if (out.length < 32) {
  console.log(`${out.length} islands check out. Not written until all 32 are there.`);
} else {
  const path = resolve(root, 'scripts/bank-draft.mjs');
  const src = readFileSync(path, 'utf8');
  writeFileSync(path, src.slice(0, src.indexOf('export const DRAFT = {')) + 'export const DRAFT = {\n' + out.join('\n') + '\n};\n');
  console.log(`wrote ${out.length} islands`);
}
