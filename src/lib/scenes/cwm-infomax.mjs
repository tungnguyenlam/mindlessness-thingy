// Why a contrastive world model ignores a bright distractor, on numbers. A future frame o_{t+h} as a
// 4 × 4 grid of patches: the robot arm moves with the actions, a bright ball moves on its own. A pixel
// decoder's error is mostly the ball. Patch InfoNCE instead scores [s_t, a] against the same patch in
// the true future and in other frames of the batch; softmax gives the true frame's share p, the loss
// is −log p. Averaged over patches, only the arm beats chance. All numbers are toy values.
import { text, rect, circle, group, clamp, lerp, softmax, meter } from './kit.mjs';

const M = 4;
const C = 36;
const GX = 22;
const GY = 34;
const ARM = ['2,1', '2,2', '3,2'];
const BALL = ['0,2', '0,3'];
// Pixel reconstruction error per patch (toy): the bright ball dominates.
const ERR = { '0,2': 0.42, '0,3': 0.31, '2,1': 0.06, '2,2': 0.05, '3,2': 0.04 };
const errOf = (k) => ERR[k] ?? 0.01;
// InfoNCE at the picked arm patch: true future first, then three batch negatives.
const PICK = '2,2';
const SCORES = [2.1, 0.4, -0.2, 0.6];
const NAMES = ['true future', 'other frame 1', 'other frame 2', 'other frame 3'];
// p(true frame) per patch after training (toy): the arm beats chance 1/4, the ball does not.
const PPOS = { '2,1': 0.6, '2,2': 0.66, '3,2': 0.58, '0,2': 0.27, '0,3': 0.25 };
const pOf = (k) => PPOS[k] ?? 0.26;

const keys = [];
for (let r = 0; r < M; r++) for (let c = 0; c < M; c++) keys.push(`${r},${c}`);
const total = keys.reduce((s, k) => s + errOf(k), 0);
const ballShare = BALL.reduce((s, k) => s + errOf(k), 0) / total;
const armShare = ARM.reduce((s, k) => s + errOf(k), 0) / total;
const P = softmax(SCORES);
const meanP = keys.reduce((s, k) => s + pOf(k), 0) / keys.length;

export default {
  viewBox: [460, 262],
  beats: [
    { say: 'The future frame o_{t+h} as 4 × 4 patches. The arm moves with the actions; the bright ball moves on its own.', state: { bt: 1, err: 0, nce: 0, avg: 0 }, from: { bt: 0 }, tween: 2600, linear: true, ms: 4200 },
    { say: 'A pixel decoder is graded on every pixel. The bright ball makes most of the error, so capacity goes to the ball.', state: { bt: 1, err: 1, nce: 0, avg: 0 }, tween: 1100, ms: 4600 },
    { say: 'The contrastive model instead scores [s_t, a] against one patch from the true future and from other frames.', state: { bt: 1, err: 0, nce: 1, avg: 0 }, tween: 1300, ms: 4800 },
    { say: 'Averaged over all patches, only the arm beats chance: actions can’t predict the ball, so the state ignores it.', state: { bt: 1, err: 0, nce: 1, avg: 1 }, tween: 1300, ms: 5200 },
  ],
  draw({ bt, err, nce, avg }) {
    let o = '';
    o += text(GX, 18, 'future frame o_{t+h}', 'ts tb');
    // Patch grid; numbers inside show pixel error, then p(true frame).
    keys.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      const x = GX + c * C;
      const y = GY + r * C;
      const arm = ARM.includes(k);
      o += rect(x + 1, y + 1, C - 2, C - 2, arm ? 'act' : 'faint', { rx: 2 });
      if (err > 0.01) o += rect(x + 1, y + 1, C - 2, C - 2, 'route solid', { rx: 2, 'fill-opacity': err * clamp(errOf(k) / 0.42, 0.04, 1) * 0.85 });
      if (avg > 0.01) o += rect(x + 1, y + 1, C - 2, C - 2, 'act solid', { rx: 2, 'fill-opacity': avg * clamp((pOf(k) - 0.25) / 0.45, 0.03, 1) });
      if (err > 0.5) o += text(x + C / 2, y + C / 2 + 4, errOf(k).toFixed(2), `ts tc tm num${errOf(k) > 0.2 ? ' on' : ''}`, { opacity: err });
      if (avg > 0.5) o += text(x + C / 2, y + C / 2 + 4, pOf(k).toFixed(2), `ts tc tm num${pOf(k) > 0.5 ? ' on' : ''}`, { opacity: avg });
    });
    // Arm and ball drawn over the grid.
    o += group(rect(GX + 1 * C + 12, GY + 2 * C + 8, C * 2 - 20, 9, 'act solid', { rx: 4 }) + rect(GX + 2 * C + 22, GY + 2 * C + 8, 9, C + 10, 'act solid', { rx: 4 }), { opacity: 0.55 * (1 - Math.max(err, avg)) + 0.2 });
    const bx = GX + lerp(2.1, 3.5, bt) * C;
    o += circle(bx, GY + 0.5 * C, 9, 'route solid', { opacity: 0.85 * (1 - Math.max(err, avg)) + 0.15 });
    if (nce > 0.01 && avg < 0.99) {
      const [r, c] = PICK.split(',').map(Number);
      o += rect(GX + c * C - 1, GY + r * C - 1, C + 2, C + 2, 'faint', { style: 'fill:none;stroke:var(--ink);stroke-width:2.2', rx: 3, opacity: nce * (1 - avg) });
    }
    o += text(GX, GY + M * C + 16, 'arm: moves with the actions', 'ts act') + text(GX, GY + M * C + 30, 'ball: moves on its own', 'ts route');

    // Right: pixel loss shares.
    const RX = 196;
    let px = text(RX, 18, 'pixel loss, by where it comes from', 'ts tb');
    px += text(RX, 50, 'ball patches', 't') + meter(RX + 92, 42, 120, ballShare * err, 'route solid', { h: 10, label: `${Math.round(ballShare * 100)}%` });
    px += text(RX, 76, 'arm patches', 't') + meter(RX + 92, 68, 120, armShare * err, 'act solid', { h: 10, label: `${Math.round(armShare * 100)}%` });
    px += text(RX, 102, 'the rest', 't') + meter(RX + 92, 94, 120, (1 - ballShare - armShare) * err, 'faint solid', { h: 10, label: `${Math.round((1 - ballShare - armShare) * 100)}%` });
    px += text(RX, 132, 'the decoder spends its capacity on the ball', 'ts');
    o += group(px, { opacity: err });

    // Right: InfoNCE at one patch.
    let nc = text(RX, 18, 'score [s_t, a]ᵀ W_θ e at the outlined patch', 'ts tb');
    nc += text(RX + 104, 34, 'score', 'ts tc') + text(RX + 210, 34, 'softmax p', 'ts tc');
    SCORES.forEach((s, i) => {
      const y = 42 + i * 22;
      const pos = i === 0;
      nc += text(RX, y + 11, NAMES[i], `ts${pos ? ' tb' : ''}`);
      nc += rect(RX + 78, y + 2, Math.max(1.5, (s + 0.5) * 18), 12, 'wt solid', { rx: 2, opacity: pos ? 1 : 0.4 });
      nc += text(RX + 78 + Math.max(1.5, (s + 0.5) * 18) + 4, y + 12, s.toFixed(1), 'ts tm num');
      nc += rect(RX + 170, y + 2, 70 * P[i], 12, 'act solid', { rx: 2, opacity: pos ? 1 : 0.4 });
      nc += text(RX + 174 + 70 * P[i], y + 12, P[i].toFixed(2), `ts tm num${pos ? ' tb' : ''}`);
    });
    nc += text(RX, 150, `loss at this patch = −log p(true) = ${(-Math.log(P[0])).toFixed(2)}`, 'ts tm');
    o += group(nc, { opacity: nce });

    // Right, last beat: the average over patches against chance.
    let av = text(RX, 182, 'p(true) averaged over the 16 patches', 'ts tb');
    av += meter(RX, 192, 200, meanP * avg, 'act solid', { h: 10, label: meanP.toFixed(2), labelCls: 'ts tm tb' });
    av += rect(RX + 200 * 0.25 - 0.75, 188, 1.5, 18, 'ink solid') + text(RX + 50, 222, 'chance = 1/4', 'ts tc');
    av += text(RX, 252, 'only the arm patches lift it above chance', 'ts');
    o += group(av, { opacity: avg });
    return o;
  },
};
