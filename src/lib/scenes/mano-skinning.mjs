// Why linear blend skinning thins a bent knuckle, and what the pose correction does about it.
// One knuckle from the side, one skin point with weight ½ on each bone; sizes are examples.
import { circle, line, path, rect, text, lerp, n } from './kit.mjs';

const J = [180, 150]; // the joint
const R = 46; // half the finger's thickness

const turn = ([x, y], a) => [J[0] + x * Math.cos(a) - y * Math.sin(a), J[1] + x * Math.sin(a) + y * Math.cos(a)];
const weight = (x) => Math.min(1, Math.max(0, (x + 55) / 110)); // share of the outer bone

/** The skinned top and bottom outline; `fix` pushes points outwards before skinning. */
function outline(a, fix, side) {
  const pts = [];
  for (let x = -130; x <= 130; x += 5) {
    const push = 1 + (side < 0 ? fix : 0) * Math.exp(-((x / 42) ** 2)) * (1 / Math.cos(a / 2) - 1);
    const rest = [x, side * R * push];
    const w = weight(x);
    const inner = [J[0] + rest[0], J[1] + rest[1]];
    const outer = turn(rest, a);
    pts.push([lerp(inner[0], outer[0], w), lerp(inner[1], outer[1], w)]);
  }
  return pts;
}
const trace = (pts) => 'M' + pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' L');

export default {
  viewBox: [440, 300],
  beats: [
    { say: 'A straight finger. The marked skin point on the knuckle listens half to each bone.', state: { a: 0, ghosts: 0, blend: 0, fix: 0 } },
    { say: 'Bend the second bone. Each bone alone would carry the point to a different place.', state: { a: 1.75, ghosts: 1, blend: 0, fix: 0 }, tween: 1500 },
    { say: 'Skinning averages the two places. The average falls inside the arc, so the knuckle gets thin.', state: { a: 1.75, ghosts: 1, blend: 1, fix: 0 }, tween: 1300, ms: 4200 },
    { say: 'B_P(θ) moves the point outwards before skinning, so after averaging it lands where skin should be.', state: { a: 1.75, ghosts: 0.35, blend: 1, fix: 1 }, tween: 1500, ms: 4600 },
  ],
  draw({ a, ghosts, blend, fix }) {
    const push = 1 + fix * (1 / Math.cos(a / 2) - 1);
    const rest = [0, -R * push];
    const A = [J[0] + rest[0], J[1] + rest[1]]; // carried by the first bone
    const B = turn(rest, a); // carried by the second bone
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const full = turn([0, -R], a / 2); // where an unthinned knuckle would be
    const top = outline(a, fix, -1);
    const bottom = outline(a, fix, 1);
    const tip = turn([130, 0], a);
    const bone = (p, q) => line(p[0], p[1], q[0], q[1], 'wire', { style: 'stroke-width:9;stroke-linecap:round;opacity:.35' });
    return [
      path(trace(top) + ' L' + trace([...bottom].reverse()).slice(1) + ' Z', 'act', { 'fill-opacity': 0.7 }),
      bone([J[0] - 130, J[1]], J),
      bone(J, tip),
      circle(J[0], J[1], 6, 'ink'),
      // the ideal round knuckle, for comparison
      path(`M${n(J[0])},${n(J[1] - R)} A${R},${R} 0 0 1 ${n(turn([0, -R], a)[0])},${n(turn([0, -R], a)[1])}`, 'wire dash', { opacity: a / 1.75 }),
      `<g opacity="${n(ghosts)}">${line(A[0], A[1], B[0], B[1], 'wire dash')}${circle(A[0], A[1], 5, 'ink')}${circle(B[0], B[1], 5, 'ink')}${text(A[0] - 8, A[1] - 10, 'first bone says', 'ts te')}${text(B[0] + 10, B[1] - 4, 'second bone says', 'ts')}</g>`,
      circle(lerp(A[0], M[0], blend), lerp(A[1], M[1], blend), 7, 'act solid hot'),
      `<g opacity="${n(blend * (1 - fix))}">${line(M[0], M[1], full[0], full[1], 'wire arrow')}${text(full[0] + 6, full[1] - 8, 'missing volume', 'ts')}</g>`,
      `<g opacity="${n(fix)}">${rect(12, 262, 14, 10, 'wt solid')}${text(32, 271, 'correction: a small learned offset near the bent joint', 'ts')}${line(J[0], J[1] - R, A[0], A[1], 'wire arrow', { style: 'stroke:var(--role-weight);stroke-width:3' })}</g>`,
      text(12, 18, 'one knuckle, seen from the side', 'tb'),
    ].join('');
  },
};
