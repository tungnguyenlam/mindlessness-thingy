// Multi-token prediction on numbers: one trunk state h_t feeds n heads, each a distribution over a toy
// vocabulary for t+1, t+2, t+3. Training grades each head with −log p(target) and sums the losses.
// At inference each head's top word is a draft; one more trunk pass checks the drafts together, keeps
// the ones that match and replaces the first that doesn't. All probabilities are toy numbers.
import { text, rect, line, group, clamp, lerp, cells, pill, meter } from './kit.mjs';

const CTX = ['The', 'cat', 'sat'];
const VOCAB = ['on', 'the', 'a', 'mat', 'rug'];
const HEADS = [
  { ahead: 1, target: 'on', p: [0.7, 0.1, 0.07, 0.08, 0.05] },
  { ahead: 2, target: 'the', p: [0.08, 0.5, 0.3, 0.07, 0.05] },
  { ahead: 3, target: 'mat', p: [0.08, 0.14, 0.1, 0.3, 0.38] },
];
const H = [0.8, -0.4, 1.1, 0.2, -0.9, 0.5]; // h_t, toy
const loss = (h) => -Math.log(h.p[VOCAB.indexOf(h.target)]);
const top = (h) => VOCAB[h.p.indexOf(Math.max(...h.p))];

const tokX = (i) => 14 + i * 50;
const colX = (k) => 14 + k * 150;

export default {
  viewBox: [460, 300],
  beats: [
    { say: 'Next-token training: one head reads h_t, scores every word for t+1 and is graded by −log p(on).', state: { n: 1, spec: 0, ver: 0 } },
    { say: 'MTP adds heads for t+2 and t+3 on the same h_t. Their losses are added, so each position teaches three answers.', state: { n: 3, spec: 0, ver: 0 }, tween: 1400, ms: 4800 },
    { say: 'At inference each head’s top word is a draft: one trunk pass proposes three tokens.', state: { n: 3, spec: 1, ver: 0 }, tween: 1300, ms: 4200 },
    { say: 'One more pass checks all drafts at once: on and the are kept, rug becomes mat. Three tokens in two passes.', state: { n: 3, spec: 1, ver: 1 }, tween: 1300, ms: 5200 },
  ],
  draw({ n, spec, ver }) {
    let o = '';
    // Context, then the drafted tokens after it.
    o += text(14, 10, 'context', 'ts');
    CTX.forEach((w, i) => (o += rect(tokX(i), 16, 44, 22, i === 2 ? 'act hot' : 'act') + text(tokX(i) + 22, 31, w, 'ts tc')));
    HEADS.forEach((h, k) => {
      const x = tokX(3 + k);
      const d = top(h);
      const bad = d !== h.target;
      const a = clamp(spec * 1.5 - k * 0.25, 0, 1);
      let g = rect(x, 16, 44, 22, bad && ver > 0.5 ? 'route' : 'act', { style: 'stroke-dasharray:3 2', 'fill-opacity': 0.5 }) + text(x + 22, 31, d, 'ts tc');
      g += text(x + 22, 10, `t+${h.ahead}`, 'ts tc faint');
      o += group(g, { opacity: a });
      // Verification marks under each draft.
      if (ver > 0.02) o += group(text(x + 22, 52, bad ? '✗' : '✓', `tb tc ${bad ? 'route' : 'cache'}`), { opacity: clamp(ver * 2 - k * 0.3, 0, 1) });
      if (bad && ver > 0.5) o += group(rect(x + 50, 16, 44, 22, 'act') + text(x + 72, 31, h.target, 'ts tc') + text(x + 72, 52, 'corrected', 'ts tc'), { opacity: clamp(ver * 2 - 1, 0, 1) });
    });

    // Trunk state.
    o += text(14, 74, 'shared trunk → h_t', 'ts');
    o += cells(118, 62, H, { cell: 18, role: 'act', numbers: false });
    const hx = 118 + 3 * 20;

    HEADS.forEach((h, k) => {
      const x = colX(k);
      const on = clamp(n - k, 0, 1);
      let g = line(hx, 82, x + 64, 96, 'wire', { opacity: 0.6 });
      g += pill(x + 22, 96, `head ${k + 1} → t+${h.ahead}`, 'wt', { h: 18, size: 10.5, tcls: 'ts' });
      const best = top(h);
      VOCAB.forEach((w, j) => {
        const y = 124 + j * 16;
        const isT = w === h.target;
        const mark = lerp(isT ? 1 : 0, w === best ? 1 : 0, spec);
        g += text(x + 30, y + 9, w, `ts te${mark > 0.5 ? ' tb' : ''}`);
        g += rect(x + 34, y, 80, 11, 'faint solid', { rx: 2, opacity: 0.5 });
        g += rect(x + 34, y, Math.max(1.5, 80 * h.p[j]), 11, 'act solid', { rx: 2, opacity: 0.3 + 0.7 * mark });
        g += text(x + 120, y + 9, h.p[j].toFixed(2), 'ts tm num');
        if (isT) g += rect(x + 2, y - 2, 146, 15, 'faint', { style: 'fill:none;stroke:var(--ink);stroke-width:1.2', rx: 3, opacity: 1 - spec });
      });
      g += group(text(x + 34, 220, `−log p(${h.target}) = ${loss(h).toFixed(2)}`, 'ts tm'), { opacity: 1 - spec });
      g += group(text(x + 34, 220, `draft: ${best}`, 'ts tb'), { opacity: spec });
      o += group(g, { opacity: 0.12 + 0.88 * on });
    });

    // Bottom: summed loss while training, passes per token at inference.
    let train = text(14, 252, 'summed loss', 'ts tb');
    let x0 = 110;
    HEADS.forEach((h, k) => {
      const w = loss(h) * 80 * clamp(n - k, 0, 1);
      train += rect(x0, 242, w, 14, `act solid`, { rx: 2, 'fill-opacity': 1 - k * 0.28 });
      if (w > 24) train += text(x0 + w / 2, 253, loss(h).toFixed(2), `ts tc tm${k === 0 ? ' on' : ''}`);
      x0 += w + (w > 0 ? 2 : 0);
    });
    const total = HEADS.reduce((s, h, k) => s + loss(h) * clamp(n - k, 0, 1), 0);
    train += text(x0 + 6, 253, `= ${total.toFixed(2)}`, 'ts tm tb');
    o += group(train, { opacity: 1 - spec });

    let inf = text(14, 252, 'trunk passes', 'ts tb') + text(14, 266, 'for 3 tokens', 'ts');
    inf += text(110, 256, 'one at a time', 'ts') + meter(190, 250, 150, 1, 'faint solid', { h: 8, label: '3' });
    inf += group(text(110, 280, 'draft + check', 'ts tb') + meter(190, 274, 150, 2 / 3, 'act solid', { h: 8, label: '2', labelCls: 'ts tm tb' }), { opacity: ver });
    o += group(inf, { opacity: spec });
    return o;
  },
};
