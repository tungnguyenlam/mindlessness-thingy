// One finger from the side: a joint's three numbers are an axis and an angle, and a turn carries
// every bone further out. Angles are examples.
import { arrow, circle, f2, line, path, text } from './kit.mjs';

const L = [96, 70, 56];

function finger(a1, a2) {
  const pts = [[70, 178]];
  let angle = 0;
  pts.push([pts[0][0] + L[0], pts[0][1]]);
  for (const [i, turn] of [a1, a2].entries()) {
    angle += turn;
    const p = pts[pts.length - 1];
    pts.push([p[0] + L[i + 1] * Math.cos(angle), p[1] - L[i + 1] * Math.sin(angle)]);
  }
  return pts;
}

const vector = (x, y, label, v, hot) =>
  text(x, y, label, 'ts') + text(x, y + 17, `[${f2(v)}, 0.00, 0.00]`, hot ? 'tm tb act' : 'tm');

export default {
  viewBox: [440, 232],
  beats: [
    { say: 'A straight finger: every joint has the numbers [0, 0, 0].', state: { a1: 0, a2: 0, who: 0 } },
    { say: 'Turn the first joint. Its first number is the angle, in radians. The bones beyond it come along.', state: { a1: 0.9, a2: 0, who: 1 }, tween: 1600 },
    { say: 'The second joint turns relative to the bone before it. The first joint’s numbers stay as they were.', state: { a1: 0.9, a2: 0.9, who: 2 }, tween: 1600 },
    { say: 'Straighten the first joint: the second keeps its bend, because its numbers did not change.', state: { a1: 0, a2: 0.9, who: 1 }, tween: 1600, ms: 4200 },
  ],
  draw({ a1, a2, who }) {
    const p = finger(a1, a2);
    const bone = (i) => line(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], 'wire', { style: 'stroke-width:13;stroke-linecap:round;opacity:.45' });
    const turned = (j, angle) => {
      if (angle < 0.05) return '';
      const [x, y] = p[j];
      const base = j === 1 ? 0 : a1;
      const r = 30;
      const at = (a) => `${(x + r * Math.cos(a)).toFixed(1)},${(y - r * Math.sin(a)).toFixed(1)}`;
      return (
        line(x, y, x + 44 * Math.cos(base), y - 44 * Math.sin(base), 'wire dash') +
        path(`M${at(base)} A${r},${r} 0 0 0 ${at(base + angle)}`, 'wire arrow', { style: 'stroke:var(--role-activation);stroke-width:1.8;color:var(--role-activation)' })
      );
    };
    return [
      text(12, 18, 'the numbers of each joint', 'tb'),
      vector(12, 38, 'joint 1', a1, who === 1),
      vector(176, 38, 'joint 2', a2, who === 2),
      arrow(20, 178, 56, 178),
      text(14, 200, 'palm', 'ts'),
      bone(0), bone(1), bone(2),
      turned(1, a1), turned(2, a2),
      circle(p[1][0], p[1][1], 7, who === 1 ? 'act solid' : 'ink'),
      circle(p[2][0], p[2][1], 7, who === 2 ? 'act solid' : 'ink'),
      text(p[1][0], p[1][1] + 26, '1', 'ts tc'),
      text(p[2][0] + 4, p[2][1] + 26, '2', 'ts tc'),
      text(428, 214, 'seen from the side: the axis points at you', 'ts te'),
    ].join('');
  },
};
