// A toy hand with MANO's structure, for <HandLab>. It is NOT the MANO model: the released template,
// blend shapes, skin weights and PCA basis are licensed and not shipped here. What matches MANO is
// the layout (16 joints in its order, axis-angle θ of 48 numbers, 10 shape numbers β) and the recipe
// (template + shape offsets + pose corrections, then linear blend skinning).
//
// Model space, in centimetres, right hand seen from the palm side:
//   x towards the thumb, y towards the fingertips, z out of the palm.

export const FINGERS = ['index', 'middle', 'pinky', 'ring', 'thumb']; // MANO's joint order
export const JOINTS = ['wrist', ...FINGERS.flatMap((f) => [1, 2, 3].map((i) => `${f}${i}`))];
export const PARENTS = JOINTS.map((_, j) => (j === 0 ? -1 : (j - 1) % 3 === 0 ? 0 : j - 1));
export const BETA_NAMES = ['overall size', 'finger length', 'finger thickness', 'palm width', 'palm length', 'thumb length', 'palm thickness', 'little finger length', 'index vs ring length', 'fingertip thickness'];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---- rest skeleton ----
const fan = (base, deg, lengths) => {
  const d = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180), 0];
  const pts = [base];
  for (const l of lengths) pts.push(add(pts[pts.length - 1], mul(d, l)));
  return pts;
};
// Per finger: the three joints and the tip.
const REST = {
  index: fan([2.25, 8.5, 0], 8, [3.7, 2.4, 2.35]),
  middle: fan([0.4, 8.9, 0], 0.5, [4.2, 2.7, 2.45]),
  pinky: fan([-3.0, 7.5, 0], -16, [3.0, 1.95, 2.15]),
  ring: fan([-1.38, 8.5, 0], -7.5, [3.85, 2.5, 2.4]),
  thumb: [
    [2.0, 1.6, 0.4],
    [4.35, 4.35, 0.9],
    [5.65, 6.6, 1.05],
    [6.75, 8.7, 1.15],
  ],
};
const RADII = {
  index: [0.88, 0.8, 0.72, 0.62],
  middle: [0.9, 0.82, 0.74, 0.64],
  pinky: [0.76, 0.69, 0.63, 0.55],
  ring: [0.85, 0.78, 0.71, 0.61],
  thumb: [1.35, 1.06, 0.92, 0.74],
};

/** The direction each joint turns when the finger curls (a unit axis in model space). */
export const FLEX_AXES = JOINTS.map((_, j) => {
  if (j === 0) return [1, 0, 0];
  const f = FINGERS[Math.floor((j - 1) / 3)];
  const i = (j - 1) % 3;
  const d = norm(sub(REST[f][i + 1], REST[f][i]));
  return norm(cross(d, f === 'thumb' ? norm([-0.85, 0, 0.55]) : [0, 0, 1]));
});

/** Each joint's own frame at rest, as three unit vectors: twist (along the bone, pointing back),
 * spread (out of the back of the hand) and bend (the curl axis). Defined by this toy hand. */
export const JOINT_FRAMES = JOINTS.map((_, j) => {
  let along = [0, 1, 0];
  if (j > 0) {
    const f = FINGERS[Math.floor((j - 1) / 3)];
    const i = (j - 1) % 3;
    along = norm(sub(REST[f][i + 1], REST[f][i]));
  }
  const bend = FLEX_AXES[j];
  const twist = mul(along, -1);
  return [twist, cross(bend, twist), bend];
});
/** [twist, spread, bend] angles of joint j, and back to the axis-angle vector θ stores. */
export const toFrame = (j, v) => JOINT_FRAMES[j].map((axis) => dot(axis, v));
export const fromFrame = (j, a) => [0, 1, 2].map((d) => a.reduce((s, x, i) => s + x * JOINT_FRAMES[j][i][d], 0));
/** A joint's three frame axes after posing (G from keypoints()). */
export const posedFrame = (G, j) => JOINT_FRAMES[j].map((axis) => rot(G[j].R, axis));

// ---- the template mesh: a smooth union of tapered capsules, meshed with surface nets ----
function capsule(p, a, b, ra, rb, zs = 1) {
  const px = p[0] - a[0], py = p[1] - a[1], pz = (p[2] - a[2]) * zs;
  const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) * zs;
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
}
const smin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};
function palmSdf(p) {
  let d = capsule(p, [1.05, -2.4, 0], [1.05, 1.4, 0], 1.75, 1.75, 1.3);
  d = smin(d, capsule(p, [-1.05, -2.4, 0], [-1.05, 1.4, 0], 1.75, 1.75, 1.3), 0.9);
  for (const f of ['index', 'middle', 'ring', 'pinky']) {
    const m = REST[f][0];
    d = smin(d, capsule(p, [m[0] * 0.45, 1.2, 0], [m[0], m[1] - 0.25, 0], 1.4, 0.92, 1.3), 0.9);
  }
  // heel of the thumb, and the web between thumb and index
  d = smin(d, capsule(p, [1.3, 1.0, 0.35], [3.9, 4.0, 0.8], 1.55, 1.05, 1.1), 0.9);
  d = smin(d, capsule(p, [3.55, 3.8, 0.6], [2.3, 6.4, 0.05], 0.55, 0.45, 1.4), 1.1);
  return d;
}
function fingerSdf(p, f) {
  const J = REST[f];
  const r = RADII[f];
  const tip = add(J[3], mul(norm(sub(J[2], J[3])), r[3]));
  const d = Math.min(capsule(p, J[0], J[1], r[0], r[1]), capsule(p, J[1], J[2], r[1], r[2]));
  return Math.min(d, capsule(p, J[2], tip, r[2], r[3]));
}
const handSdf = (p) => {
  const palm = palmSdf(p);
  let d = Infinity;
  for (const f of FINGERS) d = Math.min(d, smin(palm, fingerSdf(p, f), f === 'thumb' ? 0.7 : 0.4));
  return Math.max(d, -2.3 - p[1]); // the wrist is cut flat, like MANO's open end
};

function surfaceNets(sdf, lo, hi, h) {
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const val = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = sdf([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]);
  const cellVert = new Int32Array(val.length).fill(-1);
  const verts = [];
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let sx = 0, sy = 0, sz = 0, c = 0;
        for (let e = 0; e < 12; e++) {
          const axis = e >> 2;
          const a = [i, j, k];
          a[(axis + 1) % 3] += e & 1;
          a[(axis + 2) % 3] += (e >> 1) & 1;
          const b = a.slice();
          b[axis] += 1;
          const va = val[at(...a)], vb = val[at(...b)];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          sx += a[0] + (axis === 0 ? t : 0);
          sy += a[1] + (axis === 1 ? t : 0);
          sz += a[2] + (axis === 2 ? t : 0);
          c++;
        }
        if (!c) continue;
        cellVert[at(i, j, k)] = verts.length;
        verts.push([lo[0] + (sx / c) * h, lo[1] + (sy / c) * h, lo[2] + (sz / c) * h]);
      }
  const tris = [];
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const p = [0, 0, 0];
    for (p[axis] = 0; p[axis] < n[axis] - 1; p[axis]++)
      for (p[u] = 1; p[u] < n[u] - 1; p[u]++)
        for (p[v] = 1; p[v] < n[v] - 1; p[v]++) {
          const q = p.slice();
          q[axis] += 1;
          const inside = val[at(...p)] < 0;
          if (inside === val[at(...q)] < 0) continue;
          const cell = (du, dv) => {
            const c = p.slice();
            c[u] -= du;
            c[v] -= dv;
            return cellVert[at(...c)];
          };
          const quad = [cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)];
          if (!inside) quad.reverse();
          tris.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
        }
  }
  return { verts, tris };
}

// ---- fewer, bigger faces: collapse the edges that change the shape least (quadric error) ----
function decimate(verts, tris, target) {
  const pos = verts.slice();
  const faces = [];
  for (let t = 0; t < tris.length; t += 3) faces.push([tris[t], tris[t + 1], tris[t + 2]]);
  const of = pos.map(() => new Set());
  faces.forEach((f, i) => f.forEach((v) => of[v].add(i)));
  const Q = pos.map(() => new Float64Array(10));
  for (const [a, b, c] of faces) {
    const m = cross(sub(pos[b], pos[a]), sub(pos[c], pos[a]));
    const area = len(m);
    if (area < 1e-9) continue;
    const u = mul(m, 1 / area);
    const p = [u[0], u[1], u[2], -dot(u, pos[a])];
    let k = 0;
    for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++, k++) for (const v of [a, b, c]) Q[v][k] += area * p[i] * p[j];
  }
  const cost = (q, [x, y, z]) =>
    q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const neighbours = (v) => {
    const out = new Set();
    for (const i of of[v]) for (const u of faces[i]) if (u !== v) out.add(u);
    return out;
  };
  const gone = new Uint8Array(pos.length);
  const best = (a, b) => {
    const q = Q[a].map((x, i) => x + Q[b][i]);
    const mid = mul(add(pos[a], pos[b]), 0.5);
    const long = len(sub(pos[a], pos[b]));
    // a small pull towards short edges keeps the triangles evenly sized
    const [c, p] = [mid, pos[a], pos[b]].map((p) => [cost(q, p), p]).sort((x, y) => x[0] - y[0])[0];
    return { a, b, q, p, c: Math.max(0, c) + 0.012 * long ** 4 };
  };
  let alive = pos.length;
  while (alive > target) {
    const edges = [];
    pos.forEach((_, a) => {
      if (!gone[a]) for (const b of neighbours(a)) if (b > a) edges.push(best(a, b));
    });
    edges.sort((x, y) => x.c - y.c);
    const touched = new Uint8Array(pos.length);
    let done = 0;
    for (const { a, b, q, p } of edges) {
      if (alive <= target || done > edges.length * 0.04) break;
      if (touched[a] || touched[b]) continue;
      const na = neighbours(a), nb = neighbours(b);
      if ([...na].filter((v) => nb.has(v)).length !== 2) continue; // would pinch the surface
      // no triangle may flip over
      const flips = [...of[a], ...of[b]].some((i) => {
        const f = faces[i];
        if (f.includes(a) && f.includes(b)) return false;
        const old = f.map((v) => pos[v]);
        const now = f.map((v) => (v === a || v === b ? p : pos[v]));
        const m = (t) => cross(sub(t[1], t[0]), sub(t[2], t[0]));
        return dot(norm(m(old)), norm(m(now))) < 0.25;
      });
      if (flips) continue;
      pos[a] = p;
      Q[a] = q;
      for (const i of of[b]) {
        const f = faces[i];
        if (f.includes(a)) {
          f.forEach((v) => v !== b && of[v].delete(i));
          faces[i] = [];
        } else {
          f[f.indexOf(b)] = a;
          of[a].add(i);
        }
      }
      of[b].clear();
      gone[b] = 1;
      for (const v of [a, b, ...na, ...nb]) touched[v] = 1;
      alive--;
      done++;
    }
    if (!done) break;
  }
  const index = new Int32Array(pos.length).fill(-1);
  const out = [];
  pos.forEach((p, v) => {
    if (!gone[v] && of[v].size) index[v] = out.push(p) - 1;
  });
  return { verts: out, tris: faces.flatMap((f) => f.map((v) => index[v])) };
}

// ---- skin weights: smooth hand-over from one bone to the next along each finger ----
const BLEND = { finger: [0.85, 0.6, 0.5], thumb: [1.2, 0.8, 0.55] };

function chainCoord(p, chain) {
  let best = Infinity, s = 0, acc = 0;
  for (let i = 0; i < chain.length - 1; i++) {
    const ab = sub(chain[i + 1], chain[i]);
    const l = len(ab);
    const t = clamp(dot(sub(p, chain[i]), ab) / (l * l), 0, i === chain.length - 2 ? 1.4 : 1);
    const d = len(sub(p, add(chain[i], mul(ab, t))));
    if (d < best) {
      best = d;
      s = acc + t * l;
    }
    acc += l;
  }
  return s;
}

let cached = null;
/** Template mesh, skin weights and where each vertex sits along its finger. Built once per page. */
export function buildHand() {
  if (cached) return cached;
  const dense = surfaceNets(handSdf, [-6.4, -4.8, -2.5], [8.2, 18.2, 3.1], 0.34);
  // one round of neighbour averaging takes the grid steps out of the surface, then thin it to the
  // number of vertices MANO has
  const average = (list, faces, keep) => {
    const near = list.map(() => []);
    for (let t = 0; t < faces.length; t += 3)
      for (let k = 0; k < 3; k++) near[faces[t + k]].push(faces[t + ((k + 1) % 3)], faces[t + ((k + 2) % 3)]);
    return { near, moved: list.map((p, v) => (near[v].length && keep(p) ? add(mul(p, 0.4), mul(near[v].reduce((s, i) => add(s, list[i]), [0, 0, 0]), 0.6 / near[v].length)) : p)) };
  };
  const { verts, tris } = decimate(average(dense.verts, dense.tris, (p) => p[1] > -1.9).moved, dense.tris, 778);
  const { near } = average(verts, tris, () => false);
  const n = verts.length;
  const T = new Float32Array(n * 3);
  const chain = new Uint8Array(n); // which finger the vertex belongs to
  const W = new Float32Array(n * 4); // weights on [wrist, joint1, joint2, joint3] of that finger
  const S = new Float32Array(n); // distance along wrist → finger
  const at = {};
  for (const f of FINGERS) {
    const c = [[0, 0, 0], ...REST[f]];
    const s = [0];
    for (let i = 1; i < c.length; i++) s.push(s[i - 1] + len(sub(c[i], c[i - 1])));
    at[f] = { c, s };
  }
  verts.forEach((p, v) => {
    T.set(p, v * 3);
    let f = 0, best = Infinity;
    FINGERS.forEach((name, i) => {
      const d = fingerSdf(p, name);
      if (d < best) {
        best = d;
        f = i;
      }
    });
    const name = FINGERS[f];
    const { c, s } = at[name];
    const x = chainCoord(p, c);
    const b = BLEND[name === 'thumb' ? 'thumb' : 'finger'];
    const a = [1, 2, 3].map((i) => smooth(s[i] - b[i - 1], s[i] + b[i - 1], x));
    chain[v] = f;
    S[v] = x;
    W.set([1 - a[0], a[0] * (1 - a[1]), a[0] * a[1] * (1 - a[2]), a[0] * a[1] * a[2]], v * 4);
  });
  // Skinning weights over all 16 joints, averaged between neighbours so that no seam opens where
  // one finger's vertices meet another's. Each vertex keeps its four largest.
  let full = verts.map((_, v) => {
    const row = new Float32Array(16);
    for (let k = 0; k < 4; k++) row[k === 0 ? 0 : 1 + chain[v] * 3 + k - 1] += W[v * 4 + k];
    return row;
  });
  for (let pass = 0; pass < 2; pass++)
    full = full.map((row, v) => {
      const out = row.map((x) => x * 0.4);
      for (const i of near[v]) for (let j = 0; j < 16; j++) out[j] += (0.6 * full[i][j]) / near[v].length;
      return out;
    });
  const SJ = new Uint8Array(n * 4);
  const SW = new Float32Array(n * 4);
  full.forEach((row, v) => {
    const top = [...row.keys()].sort((a, b) => row[b] - row[a]).slice(0, 4);
    const sum = top.reduce((a, j) => a + row[j], 0);
    top.forEach((j, k) => {
      SJ[v * 4 + k] = j;
      SW[v * 4 + k] = row[j] / sum;
    });
  });
  cached = { n, T, tris: Uint32Array.from(tris), chain, W, S, jointS: at, SJ, SW };
  return cached;
}

// ---- shape: every offset is linear in β, like MANO's shape blend shapes ----
function shapeScales(beta) {
  const b = (i) => beta[i] || 0;
  const size = 0.055 * b(0);
  const palm = [1 + size + 0.075 * b(3), 1 + size + 0.06 * b(4), 1 + size + 0.13 * b(6)];
  const extra = { thumb: 0.09 * b(5), pinky: 0.1 * b(7), index: 0.06 * b(8), ring: -0.06 * b(8), middle: 0 };
  const length = {};
  for (const f of FINGERS) length[f] = 1 + size + (f === 'thumb' ? 0 : 0.075 * b(1)) + extra[f];
  const thick = (joint) => 1 + size + 0.09 * b(2) + 0.05 * joint * b(9);
  return { palm, length, thick };
}

/** Joint centres J(β): 16 joints and 5 fingertips (tips in the same finger order). */
export function restJoints(beta) {
  const { palm, length } = shapeScales(beta);
  const joints = [[0, 0, 0]];
  const tips = [];
  for (const f of FINGERS) {
    const R = REST[f];
    let p = [R[0][0] * palm[0], R[0][1] * palm[1], R[0][2] * palm[2]];
    joints.push(p);
    for (let i = 1; i < 4; i++) {
      p = add(p, mul(sub(R[i], R[i - 1]), length[f]));
      if (i < 3) joints.push(p);
    }
    tips.push(p);
  }
  return { joints, tips };
}

/** T̄ + B_S(β): the template with the shape offsets added. */
export function shapedTemplate(hand, beta) {
  const { palm, thick } = shapeScales(beta);
  const { joints, tips } = restJoints(beta);
  const out = new Float32Array(hand.n * 3);
  for (let v = 0; v < hand.n; v++) {
    const f = hand.chain[v];
    const name = FINGERS[f];
    const p = [hand.T[v * 3], hand.T[v * 3 + 1], hand.T[v * 3 + 2]];
    const w0 = hand.W[v * 4];
    let x = w0 * p[0] * palm[0], y = w0 * p[1] * palm[1], z = w0 * p[2] * palm[2];
    for (let k = 1; k < 4; k++) {
      const w = hand.W[v * 4 + k];
      if (w < 1e-4) continue;
      const a = REST[name][k - 1];
      const ab = sub(REST[name][k], a);
      const t = clamp(dot(sub(p, a), ab) / dot(ab, ab), 0, 1);
      const base = add(a, mul(ab, t));
      const na = joints[1 + f * 3 + k - 1];
      const nb = k < 3 ? joints[1 + f * 3 + k] : tips[f];
      const r = thick(k - 1 + t);
      x += w * (na[0] + (nb[0] - na[0]) * t + (p[0] - base[0]) * r);
      y += w * (na[1] + (nb[1] - na[1]) * t + (p[1] - base[1]) * r);
      z += w * (na[2] + (nb[2] - na[2]) * t + (p[2] - base[2]) * r);
    }
    out[v * 3] = x;
    out[v * 3 + 1] = y;
    out[v * 3 + 2] = z;
  }
  return out;
}

// ---- pose ----
/** Rotation matrix (row-major 3×3) for an axis-angle vector (Rodrigues' formula). */
export function rodrigues(x, y, z) {
  const a = Math.hypot(x, y, z);
  if (a < 1e-8) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const ux = x / a, uy = y / a, uz = z / a;
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [c + ux * ux * t, ux * uy * t - uz * s, ux * uz * t + uy * s, uy * ux * t + uz * s, c + uy * uy * t, uy * uz * t - ux * s, uz * ux * t - uy * s, uz * uy * t + ux * s, c + uz * uz * t];
}
const rot = (R, p) => [R[0] * p[0] + R[1] * p[1] + R[2] * p[2], R[3] * p[0] + R[4] * p[1] + R[5] * p[2], R[6] * p[0] + R[7] * p[1] + R[8] * p[2]];
const mm = (A, B) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));

/** One rigid transform per joint (x' = R x + t), chained from the wrist outwards. */
export function forwardKinematics(joints, theta) {
  const G = [];
  for (let j = 0; j < 16; j++) {
    const R = rodrigues(theta[j * 3], theta[j * 3 + 1], theta[j * 3 + 2]);
    const t = sub(joints[j], rot(R, joints[j]));
    const p = PARENTS[j];
    G.push(p < 0 ? { R, t } : { R: mm(G[p].R, R), t: add(rot(G[p].R, t), G[p].t) });
  }
  return G;
}
const apply = (G, p) => add(rot(G.R, p), G.t);

/** The 21 keypoints after posing: 16 joints, then the 5 fingertips. */
export function keypoints(theta, beta) {
  const { joints, tips } = restJoints(beta);
  const G = forwardKinematics(joints, theta);
  return {
    joints: joints.map((p, j) => apply(G[Math.max(0, PARENTS[j])], p)),
    tips: tips.map((p, f) => apply(G[1 + f * 3 + 2], p)),
    G,
  };
}

/** B_P(θ): small offsets around bent joints that put back the volume skinning loses. Hand-made here,
 * from the sine and cosine in each joint's rotation matrix and only for curling. MANO's are learned
 * from scans and are linear in all entries of R(θ) − I. */
export function correctives(hand, theta) {
  const out = new Float32Array(hand.n * 3);
  const bend = JOINTS.map((_, j) => {
    const R = rodrigues(theta[j * 3], theta[j * 3 + 1], theta[j * 3 + 2]);
    const u = FLEX_AXES[j];
    // sin and (1 − cos) of the curl, both read from the rotation matrix
    const sin = (u[0] * (R[7] - R[5]) + u[1] * (R[2] - R[6]) + u[2] * (R[3] - R[1])) / 2;
    const cos = clamp((R[0] + R[4] + R[8] - 1) / 2, -1, 1);
    return { amount: sin > 0 ? 1 - cos : 0, sin: Math.max(0, sin) };
  });
  for (let v = 0; v < hand.n; v++) {
    const f = hand.chain[v];
    const name = FINGERS[f];
    const { s } = hand.jointS[name];
    for (let k = 1; k <= 3; k++) {
      const b = bend[1 + f * 3 + k - 1];
      if (!b.amount) continue;
      const g = Math.exp(-(((hand.S[v] - s[k]) / (name === 'thumb' ? 0.8 : 0.6)) ** 2));
      if (g < 0.02) continue;
      const a = REST[name][k - 1];
      const axis = sub(REST[name][k], a);
      const p = [hand.T[v * 3], hand.T[v * 3 + 1], hand.T[v * 3 + 2]];
      const t = dot(sub(p, a), axis) / dot(axis, axis);
      const radial = sub(p, add(a, mul(axis, t)));
      const l = len(radial);
      if (l > 1.8 || l < 1e-3) continue;
      const back = radial[2] / l < 0; // knuckle side
      const gain = g * (back ? 0.42 * b.amount : 0.16 * b.amount);
      out[v * 3] += (radial[0] / l) * gain;
      out[v * 3 + 1] += (radial[1] / l) * gain;
      out[v * 3 + 2] += (radial[2] / l) * gain;
    }
  }
  return out;
}

/** Linear blend skinning: every vertex follows a weighted mix of its bones' transforms. */
export function skin(hand, verts, G) {
  const out = new Float32Array(hand.n * 3);
  for (let v = 0; v < hand.n; v++) {
    const x = verts[v * 3], y = verts[v * 3 + 1], z = verts[v * 3 + 2];
    let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < 4; k++) {
      const w = hand.SW[v * 4 + k];
      if (w < 1e-4) continue;
      const { R, t } = G[hand.SJ[v * 4 + k]];
      ox += w * (R[0] * x + R[1] * y + R[2] * z + t[0]);
      oy += w * (R[3] * x + R[4] * y + R[5] * z + t[1]);
      oz += w * (R[6] * x + R[7] * y + R[8] * z + t[2]);
    }
    out[v * 3] = ox;
    out[v * 3 + 1] = oy;
    out[v * 3 + 2] = oz;
  }
  return out;
}

// ---- gestures, written as "how much each finger curls" and turned into θ ----
const CURL = [1.45, 1.7, 1.15]; // radians at a full curl, joint 1..3
/** curl: [thumb, index, middle, ring, pinky] in 0..1; spread: per-finger sideways angle (rad);
 * thumb: [across, twist] swing of the thumb's first joint (rad). */
export function pose({ curl = [0, 0, 0, 0, 0], spread = [0, 0, 0, 0, 0], thumb = [0, 0], extra = {} } = {}) {
  const th = new Array(48).fill(0);
  const names = ['thumb', 'index', 'middle', 'ring', 'pinky'];
  names.forEach((name, i) => {
    const f = FINGERS.indexOf(name);
    const full = name === 'thumb' ? [0.55, 0.85, 1.25] : CURL;
    for (let k = 0; k < 3; k++) {
      const j = 1 + f * 3 + k;
      for (let d = 0; d < 3; d++) th[j * 3 + d] = FLEX_AXES[j][d] * full[k] * curl[i];
    }
    th[(1 + f * 3) * 3 + 2] -= spread[i];
  });
  const t1 = (1 + FINGERS.indexOf('thumb') * 3) * 3;
  th[t1 + 1] -= thumb[0];
  th[t1 + 2] += thumb[1];
  for (const [joint, add3] of Object.entries(extra)) {
    const j = JOINTS.indexOf(joint);
    for (let d = 0; d < 3; d++) th[j * 3 + d] += add3[d];
  }
  return th.map((x) => Math.round(x * 1000) / 1000);
}

export const GESTURES = {
  flat: { label: 'Flat (θ = 0)', theta: pose() },
  relaxed: { label: 'Relaxed', theta: pose({ curl: [0.18, 0.22, 0.28, 0.33, 0.38], thumb: [0.15, 0] }) },
  fist: { label: 'Fist', theta: pose({ curl: [0.62, 0.98, 1, 1, 1], thumb: [0.55, 0.25] }) },
  point: { label: 'Point', theta: pose({ curl: [0.65, 0, 0.98, 1, 1], thumb: [0.6, 0.2] }) },
  pinch: { label: 'Pinch', theta: pose({ curl: [0.63, 0.72, 0.15, 0.12, 0.1], thumb: [0.33, -0.42], spread: [0, 0.03, 0, -0.05, -0.1] }) },
  peace: { label: 'Peace', theta: pose({ curl: [0.7, 0, 0, 1, 1], spread: [0, 0.14, -0.14, 0, 0], thumb: [0.65, 0.2] }) },
  thumbsUp: { label: 'Thumbs up', theta: pose({ curl: [0, 1, 1, 1, 1], thumb: [-0.25, -0.2] }) },
  vulcan: { label: 'Vulcan', theta: pose({ spread: [0, 0.14, 0.2, -0.22, -0.12], thumb: [-0.2, -0.15] }) },
};

// ---- a small PCA of everyday grasps, to show what "pose in a few numbers" means ----
function jacobi(A, sweeps = 12) {
  const n = A.length;
  const V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let s = 0; s < sweeps; s++)
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-10) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), sn = t * c;
        for (let k = 0; k < n; k++) {
          const a = A[k][p], b = A[k][q];
          A[k][p] = c * a - sn * b;
          A[k][q] = sn * a + c * b;
        }
        for (let k = 0; k < n; k++) {
          const a = A[p][k], b = A[q][k];
          A[p][k] = c * a - sn * b;
          A[q][k] = sn * a + c * b;
          const u = V[k][p], w = V[k][q];
          V[k][p] = c * u - sn * w;
          V[k][q] = sn * u + c * w;
        }
      }
  return A.map((row, i) => ({ value: row[i], vector: V.map((r) => r[i]) })).sort((a, b) => b.value - a.value);
}

let pcaCache = null;
/** Mean and principal directions of the 45 finger numbers over made-up everyday grasps. */
export function toyPCA() {
  if (pcaCache) return pcaCache;
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const data = [];
  for (let i = 0; i < 600; i++) {
    const grip = r(); // fingers tend to curl together
    const c = (own) => clamp(0.7 * grip + own * r() - 0.1, 0, 1);
    const open = (r() - 0.4) * 0.16;
    const th = pose({
      curl: [c(0.5) * 0.8, c(0.65), c(0.5), c(0.45), c(0.55)],
      spread: [0, open + (r() - 0.5) * 0.08, (r() - 0.5) * 0.05, -open * 0.7, -open * 1.3],
      thumb: [r() * 0.55, (r() - 0.6) * 0.5],
    });
    // knuckles do not all bend by exactly the same share
    for (let j = 1; j < 16; j++) {
      const wobble = (r() - 0.5) * 0.3;
      for (let d = 0; d < 3; d++) th[j * 3 + d] += FLEX_AXES[j][d] * wobble;
    }
    data.push(th.slice(3));
  }
  const mean = data[0].map((_, d) => data.reduce((a, x) => a + x[d], 0) / data.length);
  const C = mean.map((_, i) => mean.map((__, j) => data.reduce((a, x) => a + (x[i] - mean[i]) * (x[j] - mean[j]), 0) / data.length));
  const eig = jacobi(C);
  const total = eig.reduce((a, e) => a + Math.max(0, e.value), 0);
  pcaCache = {
    mean,
    components: eig.slice(0, 15).map((e) => e.vector),
    sd: eig.slice(0, 15).map((e) => Math.sqrt(Math.max(0, e.value))),
    explained: (k) => eig.slice(0, k).reduce((a, e) => a + Math.max(0, e.value), 0) / total,
  };
  return pcaCache;
}
export function pcaProject(theta, k) {
  const { mean, components } = toyPCA();
  const x = theta.slice(3).map((v, d) => v - mean[d]);
  return components.slice(0, k).map((c) => c.reduce((a, u, d) => a + u * x[d], 0));
}
export function pcaPose(coeffs, global = [0, 0, 0]) {
  const { mean, components } = toyPCA();
  return [...global, ...mean.map((m, d) => m + coeffs.reduce((a, c, i) => a + c * components[i][d], 0))];
}
/** Mean distance between the 21 keypoints of two poses, in millimetres. */
export function keypointError(a, b, beta) {
  const p = keypoints(a, beta), q = keypoints(b, beta);
  const A = [...p.joints, ...p.tips], B = [...q.joints, ...q.tips];
  return (10 * A.reduce((s, x, i) => s + len(sub(x, B[i])), 0)) / A.length;
}
