// MoE gating on numbers: the router scores every expert, KeepTopK sends all but k scores to −∞,
// and the softmax over what is left gives k gates that sum to one and zeros everywhere else.
// Only experts with a non-zero gate are computed.
import { text, rect, line, group, clamp, lerp, f2, softmax } from './kit.mjs';

const S = [0.4, 1.6, -0.3, 0.9, 2.1, -0.8, 0.2, 1.1]; // toy router scores, one per expert
const K = 2;
const TOP = S.map((s, i) => [s, i])
  .sort((a, b) => b[0] - a[0])
  .slice(0, K)
  .map(([, i]) => i);
const DENSE = softmax(S);
const SPARSE = (() => {
  const z = softmax(TOP.map((i) => S[i]));
  return S.map((_, i) => (TOP.includes(i) ? z[TOP.indexOf(i)] : 0));
})();

const X0 = 114;
const DX = 44;
const cx = (i) => X0 + i * DX;
const SY = 78; // score baseline
const GY = 176; // gate baseline
const EY = 196; // expert boxes

export default {
  viewBox: [460, 262],
  beats: [
    {
      say: 'The router is one linear layer: it gives this token a score for each of the 8 experts.',
      state: { mask: 0, gate: 0, dense: 0, run: 0 },
    },
    {
      say: 'A plain softmax over all 8 scores gives every expert a non-zero gate, so all 8 would have to run.',
      state: { mask: 0, gate: 1, dense: 1, run: 1 },
      ms: 4200,
    },
    {
      say: 'KeepTopK keeps the k = 2 largest scores and sets the other six to minus infinity.',
      state: { mask: 1, gate: 0, dense: 1, run: 0 },
      ms: 4000,
    },
    {
      say: 'The softmax of what is left: two gates that add up to one, and exact zeros everywhere else.',
      state: { mask: 1, gate: 1, dense: 0, run: 0 },
      ms: 4200,
    },
    {
      say: 'Only experts with a non-zero gate are computed. The output is their gate-weighted sum.',
      state: { mask: 1, gate: 1, dense: 0, run: 1 },
      ms: 4600,
    },
  ],
  draw({ mask, gate, dense, run }) {
    let out = '';
    // Row labels
    out += text(10, SY - 26, 'router score', 'ts');
    out += text(10, SY - 13, 's = x W_g', 'ts tm');
    out += text(10, GY - 40, 'gate g', 'ts');
    out += text(10, GY - 27, dense > 0.5 ? 'softmax(s)' : 'softmax(top-k)', 'ts tm');
    out += text(10, EY + 17, 'expert', 'ts');
    out += line(X0 - 18, SY, cx(7) + 18, SY, 'wire', { opacity: 0.4 });
    out += line(X0 - 18, GY, cx(7) + 18, GY, 'wire', { opacity: 0.4 });

    S.forEach((s, i) => {
      const keep = TOP.includes(i);
      const fade = keep ? 1 : 1 - 0.75 * mask;
      // Score bar (route role: routing decisions)
      const h = s * 18;
      out += group(rect(cx(i) - 11, h > 0 ? SY - h : SY, 22, Math.max(0.8, Math.abs(h)), keep && mask > 0.5 ? 'route solid hot' : 'route solid', { rx: 1 }), { opacity: fade });
      const lab = !keep && mask > 0.5 ? '−∞' : f2(s);
      out += text(cx(i), SY + 30, lab, `ts tc tm${!keep && mask > 0.5 ? ' tb' : ''}`);
      // Gate bar
      const g = lerp(SPARSE[i], DENSE[i], dense) * gate;
      const gh = g * 70;
      out += rect(cx(i) - 11, GY - gh, 22, Math.max(0.6, gh), 'route solid', { rx: 1, opacity: gate > 0.02 ? 1 : 0 });
      if (gate > 0.5) out += text(cx(i), GY - gh - 4, g < 0.005 ? '0' : f2(g), 'ts tc tm');
      // Expert box: lit if it runs
      const on = run * (dense > 0.5 ? 1 : keep ? 1 : 0);
      out += rect(cx(i) - 18, EY, 36, 28, on > 0.5 ? 'wt hot' : 'faint', { opacity: clamp(0.35 + on, 0, 1) });
      out += text(cx(i), EY + 18, `E${i + 1}`, on > 0.5 ? 'ts tc tb' : 'ts tc');
    });

    // Result line
    const [a, b] = TOP;
    const sum = run > 0.5 && dense < 0.5 ? `y = ${f2(SPARSE[a])} · E${a + 1}(x) + ${f2(SPARSE[b])} · E${b + 1}(x)` : run > 0.5 ? 'y = sum over all 8 experts' : '';
    out += group(text(230, 250, sum, 't tc tm'), { opacity: run });
    return out;
  },
};
