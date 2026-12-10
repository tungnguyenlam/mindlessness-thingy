// One Engram lookup on numbers. The last two compressed ids form the suffix n-gram g; K = 3 hash heads
// map g to a slot in their own table (multiplicative-XOR shape, toy prime size M = 13) and read a short
// row; the rows concatenate into e_t. The gate compares the hidden state h_t with W_K e_t after RMSNorm:
// α_t = σ(h·k / √d). The last beat tweens h_t to a context the memory doesn't fit and α_t falls,
// computed live. Ids, multipliers, tables and vectors are toy values, not the trained tables.
import { text, rect, group, clamp, cells, meter, curve, brace, mean } from './kit.mjs';

const WORDS = ['in', 'New', 'York', 'City'];
const IDS = [17, 402, 913, 288];
const M = 13;
const MUL = [
  [31, 7],
  [11, 29],
  [5, 23],
];
const G = [IDS[2], IDS[3]];
const SLOTS = MUL.map(([a, b]) => ((G[0] * a) ^ (G[1] * b)) % M);
const ROWS = [
  [0.9, -0.4],
  [0.7, 0.5],
  [-0.6, 0.8],
];
const E = ROWS.flat();
const KEY = [0.8, -0.5, 0.9, 0.4, -0.7, 0.6]; // W_K e_t, toy
const H_FIT = [1.0, -0.4, 0.8, 0.5, -0.8, 0.7];
const H_OFF = [-0.7, 0.6, -0.5, -0.6, 0.9, -0.2];
const rms = (v) => {
  const r = Math.sqrt(mean(v.map((x) => x * x))) || 1;
  return v.map((x) => x / r);
};
const gate = (h) => {
  const a = rms(h);
  const b = rms(KEY);
  const s = a.reduce((t, x, i) => t + x * b[i], 0) / Math.sqrt(h.length);
  return { s, alpha: 1 / (1 + Math.exp(-s)) };
};

const tokX = (i) => 14 + i * 70;
const TX = (k) => 196 + k * 46; // table columns
const TY = 83;
const RH = 7;

export default {
  viewBox: [460, 312],
  beats: [
    { say: 'At “City” the last two compressed ids form the suffix n-gram g = (913, 288).', state: { hash: 0, gate: 0, h: H_FIT } },
    { say: 'Each of K = 3 hash heads maps g to one slot of its own table. The rows read there join into e_t.', state: { hash: 1, gate: 0, h: H_FIT }, tween: 1600, ms: 4800 },
    { say: 'The gate compares h_t, which has read the whole prompt, with W_K e_t. They agree, so α_t ≈ 0.9 and the memory is used.', state: { hash: 1, gate: 1, h: H_FIT }, tween: 1200, ms: 5200 },
    { say: 'In a context where the entry doesn’t fit, or a slot holds another n-gram, h_t disagrees and α_t drops near 0.', state: { hash: 1, gate: 1, h: H_OFF }, tween: 2200, ms: 5200 },
  ],
  draw({ hash, gate: gt, h }) {
    let o = '';
    // Tokens with their compressed ids; the suffix n-gram under the last two.
    WORDS.forEach((w, i) => {
      const suf = i >= 2;
      o += rect(tokX(i), 8, 62, 22, suf ? 'act hot' : 'act', { opacity: suf ? 1 : 0.55 }) + text(tokX(i) + 31, 23, w, 'ts tc');
      o += text(tokX(i) + 31, 43, String(IDS[i]), `ts tc tm${suf ? ' tb' : ''}`);
    });
    o += brace(tokX(2) + 4, tokX(3) + 58, 50, '', 'wire');
    o += text(tokX(2) + 62, 64, 'g = (913, 288)', 'ts tc tb tm');

    // Hash heads: the slot each one computes.
    let hh = '';
    MUL.forEach(([a, b], k) => {
      const y = 102 + k * 22;
      hh += text(14, y, `head ${k + 1}: a=${a}, b=${b} → slot`, 'ts tm') + text(180, y, String(SLOTS[k]), 'ts tm tb');
      hh += curve(192, y - 4, TX(k) - 3, TY + SLOTS[k] * RH + RH / 2, -0.12, 'wire arrow');
    });
    hh += text(14, 176, 'slot = (913·a ⊕ 288·b) mod M', 'ts');
    o += group(hh, { opacity: hash });

    // Tables: M slots each; the slot read is shaded and its numbers shown.
    o += text(TX(0), 77, 'static tables, M = 13 slots each', 'ts tb');
    for (let k = 0; k < 3; k++) {
      for (let s = 0; s < M; s++) {
        const hit = s === SLOTS[k];
        o += rect(TX(k), TY + s * RH, 34, RH - 1, hit && hash > 0.5 ? 'wt solid' : 'wt', { rx: 1, opacity: hit ? 1 : 0.45 });
      }
      o += text(TX(k) + 17, TY + M * RH + 12, `E${'₁₂₃'[k]}`, 'ts tc');
    }
    // e_t: the rows read, concatenated.
    o += group(text(342, 90, 'e_t: rows read,', 'ts tb') + text(342, 103, 'concatenated', 'ts') + cells(342, 110, E, { cell: 17, w: 32, gap: 2, role: 'wt', vertical: true, fmt: (x) => x.toFixed(1).replace('-', '−') }) + text(380, 132, '← E₁', 'ts') + text(380, 170, '← E₂', 'ts') + text(380, 208, '← E₃', 'ts'), { opacity: hash });

    // Gate.
    const { s, alpha } = gate(h);
    const GY = 244;
    let g = text(14, GY + 13, 'h_t', 'ts tb') + cells(62, GY, h, { cell: 22, w: 30, gap: 2, role: 'act', max: 1, fmt: (x) => x.toFixed(1).replace('-', '−') });
    g += text(14, GY + 41, 'W_K e_t', 'ts tb') + cells(62, GY + 28, KEY, { cell: 22, w: 30, gap: 2, role: 'wt', max: 1, fmt: (x) => x.toFixed(1).replace('-', '−') });
    g += text(262, GY + 13, `score h·k / √d = ${s.toFixed(2).replace('-', '−')}`, 'ts tm');
    g += text(262, GY + 38, 'α_t = σ(score)', 'ts tb') + meter(340, GY + 31, 76, alpha, 'act solid', { h: 9, label: alpha.toFixed(2), labelCls: 'ts tm tb' });
    g += text(262, GY + 60, alpha > 0.5 ? 'memory added to the stream' : 'memory switched off', `ts ${alpha > 0.5 ? 'act' : 'faint'}`);
    o += group(g, { opacity: clamp(gt, 0, 1) * 0.85 + 0.15 * hash });
    return o;
  },
};
