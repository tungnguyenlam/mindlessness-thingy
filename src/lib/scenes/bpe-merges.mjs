// Learning BPE merges on a toy corpus: count every adjacent pair (weighted by how often the word
// occurs), merge the most frequent pair everywhere, record the rule, repeat. Encoding a new word
// replays the recorded rules in order.
import { text, rect, line, group, clamp } from './kit.mjs';

const CORPUS = [
  ['low', 5],
  ['lower', 2],
  ['newest', 6],
  ['widest', 3],
];
const ROUNDS = 4;

function applyMerge(sym, [a, b]) {
  const out = [];
  for (let i = 0; i < sym.length; i++) {
    if (i < sym.length - 1 && sym[i] === a && sym[i + 1] === b) {
      out.push(a + b);
      i++;
    } else out.push(sym[i]);
  }
  return out;
}
function pairCounts(words) {
  const c = new Map();
  for (const [sym, n] of words)
    for (let i = 0; i < sym.length - 1; i++) {
      const k = sym[i] + ' ' + sym[i + 1];
      c.set(k, (c.get(k) ?? 0) + n);
    }
  // Most frequent first; ties broken by first appearance in the corpus (stable sort).
  return [...c.entries()].sort((x, y) => y[1] - x[1]);
}

// Precompute every round: the segmented corpus, its pair counts, and the rule learned.
const STAGES = [];
{
  let words = CORPUS.map(([w, n]) => [w.split(''), n]);
  const rules = [];
  for (let r = 0; r <= ROUNDS; r++) {
    const counts = pairCounts(words);
    STAGES.push({ words: words.map(([s, n]) => [s.slice(), n]), counts, rules: rules.slice() });
    if (r < ROUNDS) {
      const pair = counts[0][0].split(' ');
      rules.push(pair);
      words = words.map(([s, n]) => [applyMerge(s, pair), n]);
    }
  }
}
const RULES = STAGES[ROUNDS].rules;
const NEW = 'lowest';
const ENC = [NEW.split('')];
for (const r of RULES) ENC.push(applyMerge(ENC[ENC.length - 1], r));

const CH = 7.4; // monospace advance at 12px, roughly
function chips(x, y, sym, hiPair, cls = 'act') {
  let out = '';
  let px = x;
  sym.forEach((s, i) => {
    const w = s.length * CH + 10;
    const hot = hiPair && ((s === hiPair[0] && sym[i + 1] === hiPair[1]) || (s === hiPair[1] && sym[i - 1] === hiPair[0]));
    out += rect(px, y, w, 22, hot ? `${cls} hot` : cls);
    out += text(px + w / 2, y + 15, s, 't tc tm');
    px += w + 3;
  });
  return out;
}

export default {
  viewBox: [460, 300],
  beats: [
    { say: 'Every word starts as single bytes. The numbers on the right say how often each word occurs.', state: { r: '0', count: 0, hi: 0, enc: 0 } },
    { say: 'Count each neighbouring pair, weighted by word frequency. e s and s t both occur 9 times.', state: { r: '0', count: 1, hi: 1, enc: 0 }, ms: 4400 },
    { say: 'Merge the top pair everywhere: e s becomes one symbol, es. Record the rule.', state: { r: '1', count: 1, hi: 0, enc: 0 }, tween: 600, ms: 4000 },
    { say: 'Count again on the new symbols. Now es t is on top, so est becomes a symbol.', state: { r: '2', count: 1, hi: 0, enc: 0 }, tween: 600, ms: 4000 },
    { say: 'Keep merging until the vocabulary is full: l o, then lo w.', state: { r: '4', count: 1, hi: 0, enc: 0 }, tween: 600, ms: 4200 },
    { say: 'To encode a new word, replay the rules in the order they were learned. lowest becomes low + est.', state: { r: '4', count: 0, hi: 0, enc: 1 }, ms: 5200 },
  ],
  draw({ r, count, hi, enc }) {
    const st = STAGES[Number(r)];
    const top = st.counts[0][0].split(' ');
    let out = '';
    // Corpus panel
    out += text(12, 16, 'corpus, split into symbols', 'ts');
    st.words.forEach(([sym, n], i) => {
      const y = 26 + i * 30;
      out += chips(12, y, sym, hi > 0.5 ? top : null);
      out += text(172, y + 15, `× ${n}`, 'ts tm');
    });
    // Pair counts panel
    const px = 284;
    out += group(
      text(px, 16, 'pair counts', 'ts') +
        st.counts
          .slice(0, 5)
          .map(([k, c], i) => {
            const y = 26 + i * 22;
            const first = i === 0;
            return text(px, y + 13, k, `t tm${first ? ' tb' : ''}`) + rect(px + 46, y + 3, c * 11, 13, first ? 'route solid' : 'route', { rx: 1 }) + text(px + 50 + c * 11, y + 14, String(c), 'ts tm');
          })
          .join(''),
      { opacity: clamp(count, 0, 1) },
    );
    // Rules learned
    const ry = 158;
    out += line(12, ry - 8, 448, ry - 8, 'wire', { opacity: 0.3 });
    out += text(12, ry + 8, 'merge rules, in order', 'ts');
    let rx = 140;
    st.rules.forEach(([a, b], i) => {
      const lab = `${i + 1}. ${a} + ${b}`;
      const w = lab.length * 6.6 + 12;
      out += rect(rx, ry - 6, w, 20, 'wt');
      out += text(rx + w / 2, ry + 8, lab, 'ts tc tm');
      rx += w + 6;
    });
    // Encoding a new word
    const ey = 196;
    out += group(
      text(12, ey + 14, `encode "${NEW}"`, 'ts') +
        [0, 2, 4]
          .map((step, j) => {
            const y = ey + j * 32;
            const label = step === 0 ? 'bytes' : `after rule ${step}`;
            return text(436, y + 15, label, 'ts te') + chips(140, y, ENC[step], null, step === 4 ? 'act' : 'op');
          })
          .join(''),
      { opacity: clamp(enc, 0, 1) },
    );
    return out;
  },
};
