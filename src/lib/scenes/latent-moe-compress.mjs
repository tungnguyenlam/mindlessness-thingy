// LatentMoE as weight blocks. Each routed expert is drawn as its weight matrix: height = the width it
// reads (d), width = its hidden size m. W↓ maps the token to ℓ = d/α numbers, so every expert shrinks
// to ℓ × m and a quarter of each column is used; LatentMoE fills the freed room with α× more experts
// and routes to α× more of them. Meters show numbers sent per token and expert weights read, which
// return to the plain budget while the number of expert combinations explodes. Toy sizes: d = 8, α = 4,
// N = 8 experts with K = 2 active.
import { text, rect, line, group, clamp, lerp, cells, meter, pill, arrow } from './kit.mjs';

const D = 8;
const A = 4;
const L = D / A;
const N = 8;
const K = 2;
const U = 12; // px per number of width
const X_VEC = [0.9, -0.5, 1.1, 0.4, -0.8, 0.7, -0.3, 1.0];
const Z_VEC = [1.3, -0.6];
const Y_VEC = [1.1, -0.2, 0.9, 0.6, -0.5, 1.0, -0.6, 0.8];
const PLAIN_ON = [2, 5]; // active coarse experts (columns)
const FINE_ON = ['0,1', '1,2', '3,0', '2,4', '0,5', '3,5', '1,6', '2,7']; // row,column of the 8 active
const GX = 160; // expert grid
const GY = 30;
const CW = 32; // expert column width (hidden size m)
const CG = 4;

function choose(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

export default {
  viewBox: [460, 268],
  beats: [
    { say: 'Plain MoE: each expert is a d × m weight block. The token is sent at width d to K = 2 of 8 experts.', state: { comp: 0, split: 0, up: 0 } },
    { say: 'W↓ shrinks the token to ℓ = d/4 numbers. Each expert now reads ℓ, so its block and its traffic are 4× smaller.', state: { comp: 1, split: 0, up: 0 }, tween: 1400, ms: 4800 },
    { say: 'LatentMoE spends the savings on 4× more experts and routes to 4× more: the same budget, far more combinations.', state: { comp: 1, split: 1, up: 0 }, tween: 1600, ms: 5000 },
    { say: 'The expert outputs are summed at width ℓ, W↑ maps them back to d once, and the shared expert adds its part.', state: { comp: 1, split: 1, up: 1 }, tween: 1300, ms: 4800 },
  ],
  draw({ comp, split, up }) {
    let o = '';
    // Token x at width d, then z at width ℓ.
    o += text(14, 20, 'token x, d', 'ts tb');
    o += cells(14, 28, X_VEC, { cell: U - 1, gap: 1, vertical: true, numbers: false });
    o += group(pill(36, 56, 'W↓  d → ℓ', 'wt', { h: 20, size: 10.5, tcls: 'ts' }) + text(110, 20, 'z, ℓ', 'ts tb') + cells(112, 28, Z_VEC, { cell: U - 1, gap: 1, vertical: true, numbers: false }), { opacity: comp });
    const sendW = lerp(D, L, comp) * U;
    o += arrow(comp > 0.5 ? 128 : 28, GY + 2 + sendW / 2, GX - 4, GY + 2 + sendW / 2, 'wire');

    // Expert grid: N columns; each column a stack of A cells of height L·U.
    const nExp = split > 0.5 ? N * A : N;
    o += text(GX, 20, split > 0.5 ? `${N * A} experts, ${K * A} active` : `${N} experts, ${K} active`, 'ts tb');
    o += text(GX + N * (CW + CG) - CG, 20, 'block = width read × m', 'ts te faint');
    for (let c = 0; c < N; c++) {
      const x = GX + c * (CW + CG);
      // The plain expert: one block, its height shrinking from d to ℓ.
      const h = lerp(D, L, comp) * U;
      const plainOn = PLAIN_ON.includes(c);
      o += rect(x, GY, CW, D * U, 'faint', { rx: 2, opacity: 0.55, style: 'stroke-dasharray:3 2' });
      o += rect(x, GY, CW, h, plainOn && split < 0.5 ? 'wt hot' : 'wt', { rx: 2 });
      if (plainOn) o += rect(x + 1, GY + 1, CW - 2, h - 2, 'wt solid', { rx: 2, opacity: 0.7 * (1 - split) });
      // Extra experts that fill the freed room.
      for (let r = 1; r < A; r++) {
        const y = GY + r * L * U;
        const on = FINE_ON.includes(`${r},${c}`);
        o += group(rect(x, y + 1, CW, L * U - 2, 'wt', { rx: 2 }) + (on ? rect(x + 1, y + 2, CW - 2, L * U - 4, 'wt solid', { rx: 2, opacity: 0.7 }) : ''), { opacity: clamp(split * A - (r - 1) * 0.8, 0, 1) });
      }
      if (FINE_ON.includes(`0,${c}`)) o += rect(x + 1, GY + 1, CW - 2, L * U - 2, 'wt solid', { rx: 2, opacity: 0.7 * split });
    }
    if (comp > 0.5 && split < 0.5) o += text(GX + 2, GY + L * U + 30, 'freed: each expert reads only ℓ', 'ts halo', { opacity: clamp(comp * 2 - 1, 0, 1) * (1 - split * 2) });

    // Meters: the per-token budget.
    const MX = 252;
    const sent = K * lerp(D, L, comp) * lerp(1, A, split); // numbers shipped to experts
    const read = (K * lerp(1, 1 / A, comp) * lerp(1, A, split)); // in units of d·m
    const my = 148;
    o += text(GX, my + 9, 'numbers sent', 'ts') + meter(MX, my + 2, 130, sent / (K * D), 'act solid', { h: 9, label: `${Math.round(sent)}`, labelCls: 'ts tm tb' });
    o += text(GX, my + 31, 'weights read', 'ts') + meter(MX, my + 24, 130, read / K, 'wt solid', { h: 9, label: `${(Math.round(read * 10) / 10).toString()} × d·m`, labelCls: 'ts tm tb' });
    o += text(GX, my + 53, 'combinations', 'ts') + text(MX, my + 53, split > 0.5 ? `C(${N * A}, ${K * A}) = ${choose(N * A, K * A).toLocaleString('en-US')}` : `C(${N}, ${K}) = ${choose(N, K)}`, 'ts tm tb');

    // Back to width d.
    let b = line(14, 226, 450, 226, 'wire', { opacity: 0.3 });
    b += text(14, 242, 'Σ experts, ℓ', 'ts') + cells(14, 252, Z_VEC.map((v) => v * 0.8), { cell: 11, gap: 1, numbers: false });
    b += arrow(44, 258, 60, 258) + pill(62, 248, 'W↑  ℓ → d', 'wt', { h: 20, size: 10.5, tcls: 'ts' });
    b += arrow(140, 258, 154, 258) + text(160, 262, '+ shared(x)', 'ts tb wt');
    b += arrow(226, 258, 240, 258) + text(246, 242, 'y, d', 'ts tb') + cells(268, 252, Y_VEC, { cell: 11, gap: 1, numbers: false });
    o += group(b, { opacity: up });
    return o;
  },
};
