// Multi-token prediction as a grid of loss terms: row t is the position that predicts, column j is
// the token it is graded on, and head i fills the cells with j = t + i. Every token is a target n
// times, but the terms that start before a choice point and reach it or later number n(n+1)/2.
import { text, rect, group, clamp } from './kit.mjs';

const ROWS = 7; // positions t = 1..7
const COLS = 7; // targets x_2..x_8
const C = 5; // the choice point: token x_5
const X0 = 96;
const Y0 = 44;
const CELL = 26;
const SHADE = [1, 0.62, 0.34]; // head 1, 2, 3

const cellX = (j) => X0 + (j - 2) * CELL; // column of target x_j
const cellY = (t) => Y0 + (t - 1) * CELL;

export default {
  viewBox: [460, 248],
  beats: [
    { say: 'Next-token training: from each position t, one loss term, for the token x_{t+1}.', state: { n: 1, col: 0, cross: 0 } },
    { say: 'A second head adds a term for x_{t+2} from the same position.', state: { n: 2, col: 0, cross: 0 }, tween: 1100 },
    { say: 'With n = 3 heads, every position now carries three loss terms.', state: { n: 3, col: 0, cross: 0 }, tween: 1100 },
    { say: 'Take x5, a hard choice. Like every token, it is the direct target of n = 3 terms.', state: { n: 3, col: 1, cross: 0 }, ms: 4200 },
    { say: 'But every term that starts before x5 and reaches x5 or later depends on that choice: 1 + 2 + 3 = 6 terms, n(n+1)/2.', state: { n: 3, col: 0, cross: 1 }, ms: 5200 },
  ],
  draw({ n, col, cross }) {
    let out = '';
    out += text(X0 + (COLS * CELL) / 2, 16, 'target token x_j', 'ts tc');
    out += text(10, 22, 'position t', 'ts');
    out += text(10, 35, 'that predicts', 'ts');
    for (let j = 2; j <= COLS + 1; j++) out += text(cellX(j) + CELL / 2, Y0 - 8, `x${j}`, `ts tc tm${j === C ? ' tb' : ''}`);
    for (let t = 1; t <= ROWS; t++) {
      out += text(X0 - 8, cellY(t) + 17, `t = ${t}`, 'ts te tm');
      for (let j = 2; j <= COLS + 1; j++) {
        const i = j - t;
        const x = cellX(j);
        const y = cellY(t);
        out += rect(x + 1, y + 1, CELL - 2, CELL - 2, 'faint', { rx: 2, opacity: 0.5 });
        if (i < 1 || i > 3) continue;
        const on = clamp(n - (i - 1), 0, 1);
        if (on <= 0) continue;
        const inCol = j === C;
        const crosses = t < C && j >= C;
        const dim = 1 - 0.7 * Math.max(col * (inCol ? 0 : 1), cross * (crosses ? 0 : 1));
        const hot = (col > 0.5 && inCol) || (cross > 0.5 && crosses);
        out += group(rect(x + 2, y + 2, CELL - 4, CELL - 4, hot ? 'route solid hot' : 'act solid', { rx: 2, 'fill-opacity': hot ? 0.85 : SHADE[i - 1] }), { opacity: on * dim });
      }
    }
    // Legend and counts
    const lx = 300;
    out += text(lx, 50, 'head i grades x_{t+i}', 'ts');
    ['i = 1', 'i = 2', 'i = 3'].forEach((s, k) => {
      const y = 60 + k * 20;
      out += group(rect(lx, y, 14, 14, 'act solid', { rx: 2, 'fill-opacity': SHADE[k] }) + text(lx + 20, y + 11, s, 'ts tm'), { opacity: clamp(n - k, 0, 1) });
    });
    out += text(lx, 142, `loss terms per position: ${Math.round(n)}`, 't');
    out += group(text(lx, 170, 'terms that target x5: 3', 't tb'), { opacity: col });
    out += group(text(lx, 170, 'terms that cross x5: 6', 't tb') + text(lx, 186, 'n(n+1)/2 against n', 'ts'), { opacity: cross });
    return out;
  },
};
