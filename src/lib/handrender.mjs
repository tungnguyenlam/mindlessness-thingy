// A tiny z-buffer renderer for <HandLab>: shades a triangle mesh into a canvas, then lets the
// caller draw bones and labels on top with the same camera. No WebGL, no dependencies.

const CENTER = [0.9, 6.4, 0];

/** Orthographic camera orbiting the hand. Returns model point → [screen x, screen y, depth]. */
export function camera({ yaw, pitch, zoom = 1 }, w, h) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const scale = (Math.min(w / 17.5, h / 23.5) * zoom) || 1;
  const view = (x, y, z) => {
    const x1 = cy * x + sy * z;
    const z1 = -sy * x + cy * z;
    return [x1, cp * y - sp * z1, sp * y + cp * z1];
  };
  const project = (p) => {
    const [x, y, z] = view(p[0] - CENTER[0], p[1] - CENTER[1], p[2] - CENTER[2]);
    return [w / 2 + x * scale, h / 2 - y * scale, z];
  };
  return { project, view, scale };
}

const LIGHT = [0.38, 0.55, 0.74];
const buffers = new WeakMap();

/**
 * verts: Float32Array xyz, tris: Uint32Array, colors: (v) => [r, g, b].
 * alpha < 1 gives a see-through surface so the skeleton shows.
 */
export function drawMesh(ctx, cam, verts, tris, colors, alpha = 1) {
  const { width: w, height: h } = ctx.canvas;
  const n = verts.length / 3;
  const P = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) P.set(cam.project([verts[v * 3], verts[v * 3 + 1], verts[v * 3 + 2]]), v * 3);

  // vertex normals in view space (screen y points down, so flip it back)
  const N = new Float32Array(n * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[a + 1] - P[b + 1], uz = (P[b + 2] - P[a + 2]) * cam.scale;
    const vx = P[c] - P[a], vy = P[a + 1] - P[c + 1], vz = (P[c + 2] - P[a + 2]) * cam.scale;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) {
      N[i] += nx;
      N[i + 1] += ny;
      N[i + 2] += nz;
    }
  }
  const C = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const i = v * 3;
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    const nz = N[i + 2] / l;
    const d = Math.max(0, (N[i] * LIGHT[0] + N[i + 1] * LIGHT[1]) / l + nz * LIGHT[2]);
    const shade = 0.5 + 0.55 * d;
    const rim = (1 - Math.abs(nz)) ** 3 * 0.35; // darken the silhouette so fingers separate
    const base = colors(v);
    for (let k = 0; k < 3; k++) C[i + k] = Math.min(255, base[k] * shade * (1 - rim));
  }

  let buf = buffers.get(ctx);
  if (!buf || buf.img.width !== w || buf.img.height !== h) buffers.set(ctx, (buf = { img: ctx.createImageData(w, h), Z: new Float32Array(w * h) }));
  const { img, Z } = buf;
  const px = img.data;
  px.fill(0);
  Z.fill(-Infinity);
  const A = Math.round(255 * alpha);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const wa = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
        const wb = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
        const wc = 1 - wa - wb;
        if (wa < -0.001 || wb < -0.001 || wc < -0.001) continue;
        const z = wa * P[a + 2] + wb * P[b + 2] + wc * P[c + 2];
        const o = y * w + x;
        if (z <= Z[o]) continue;
        Z[o] = z;
        const q = o * 4;
        px[q] = wa * C[a] + wb * C[b] + wc * C[c];
        px[q + 1] = wa * C[a + 1] + wb * C[b + 1] + wc * C[c + 1];
        px[q + 2] = wa * C[a + 2] + wb * C[b + 2] + wc * C[c + 2];
        px[q + 3] = A;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}
