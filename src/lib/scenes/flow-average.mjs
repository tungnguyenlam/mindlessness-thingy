// Why flow matching can train on pairs: many noise–data pairs pass through the same point x_t at
// the same time t, each with its own straight-line velocity x1 − x0. The network sees only (x_t, t),
// so the answer with the least squared error is the average of those velocities: the marginal field.
import { text, circle, line, path, group, rng, clamp, lerp } from './kit.mjs';

const P = [232, 126]; // the shared point x_t, at t = 0.5
const X1 = [
  [372, 60],
  [390, 82],
  [378, 72],
  [386, 176],
  [370, 192],
  [392, 186],
];
const PAIRS = X1.map(([x, y]) => ({ x1: [x, y], x0: [2 * P[0] - x, 2 * P[1] - y] }));
const V = PAIRS.map(({ x0, x1 }) => [x1[0] - x0[0], x1[1] - x0[1]]);
const AVG = [V.reduce((s, v) => s + v[0], 0) / V.length, V.reduce((s, v) => s + v[1], 0) / V.length];
const SC = 0.32; // arrow length per unit velocity

export default {
  viewBox: [460, 250],
  setup() {
    const r = rng(7);
    const noise = Array.from({ length: 40 }, () => [86 + 20 * r.gauss(), 126 + 42 * r.gauss()]);
    const data = Array.from({ length: 36 }, (_, i) => (i % 2 ? [380 + 9 * r.gauss(), 72 + 9 * r.gauss()] : [382 + 9 * r.gauss(), 184 + 9 * r.gauss()]));
    return { noise, data };
  },
  beats: [
    { say: 'One training pair: a noise point x0 and a data point x1, joined by a straight line.', state: { k: 1, t: 0, avg: 0, res: 0 }, from: { k: 1, t: 0, avg: 0, res: 0 }, tween: 300 },
    { say: 'At every point x_t on that line, the target velocity is the same arrow, x1 − x0.', state: { k: 1, t: 0.75, avg: 0, res: 0 }, tween: 2400, linear: true, ms: 4000 },
    { say: 'Other pairs pass through the very same point at the same t, each with its own target arrow.', state: { k: 6, t: 0.5, avg: 0, res: 0 }, tween: 1600, ms: 4200 },
    { say: 'The network sees only x_t and t, not the pair. The answer with the least squared error is their average.', state: { k: 6, t: 0.5, avg: 1, res: 1 }, ms: 4600 },
    { say: 'Learned at every point, this average is the velocity field that moves noise to data.', state: { k: 6, t: 0.5, avg: 1, res: 0 }, ms: 4000 },
  ],
  draw({ k, t, avg, res }, { noise = [], data = [] }) {
    let out = '';
    noise.forEach(([x, y]) => (out += circle(x, y, 2.2, 'faint')));
    data.forEach(([x, y]) => (out += circle(x, y, 2.2, 'act solid', { opacity: 0.45 })));
    out += text(86, 236, 'noise x0', 'ts tc');
    out += text(384, 236, 'data x1', 'ts tc');

    PAIRS.forEach(({ x0, x1 }, i) => {
      const on = clamp(k - i, 0, 1);
      if (on <= 0) return;
      const first = i === 0;
      out += group(line(x0[0], x0[1], x1[0], x1[1], 'wire', { opacity: first ? 0.7 : 0.4 }) + circle(x0[0], x0[1], 3.4, 'ink solid') + circle(x1[0], x1[1], 3.4, 'act solid'), { opacity: on });
      // The point x_t on this pair's line, and its target arrow.
      const tt = first ? t : 0.5;
      const px = lerp(x0[0], x1[0], tt);
      const py = lerp(x0[1], x1[1], tt);
      const v = V[i];
      out += group(line(px, py, px + v[0] * SC, py + v[1] * SC, 'flow arrow', { opacity: 1 - 0.6 * avg, style: 'stroke-width: 1.6' }), { opacity: on });
      if (first && k < 1.5) out += circle(px, py, 4, 'ink solid');
      // Residual from this pair's target to the average.
      if (res > 0) out += line(P[0] + v[0] * SC, P[1] + v[1] * SC, P[0] + AVG[0] * SC, P[1] + AVG[1] * SC, 'dash', { opacity: res * on * 0.8 });
    });
    if (k > 1.5) out += circle(P[0], P[1], 4.5, 'ink solid') + text(P[0] - 8, P[1] + 22, 'x_t', 'ts te tb');
    out += group(line(P[0], P[1], P[0] + AVG[0] * SC, P[1] + AVG[1] * SC, 'flow arrow', { style: 'stroke-width: 3.2; stroke: var(--ink)' }) + text(P[0] + AVG[0] * SC + 6, P[1] + 4, 'v(x_t, t)', 'ts tb'), { opacity: avg });
    out += text(12, 18, k < 1.5 ? 'target u = x1 − x0' : 'one target arrow per pair', 'ts');
    return out;
  },
};
