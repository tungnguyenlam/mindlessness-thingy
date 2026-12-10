// A tiny renderer for <HandLab>: a faceted triangle mesh in a canvas, solid or see-through, plus
// the arrows, bones and axis gizmo drawn on top with the same camera. No WebGL, no dependencies.

const CENTER = [0.9, 7.9, 0];

/** Orthographic camera orbiting the hand. Returns model point → [screen x, screen y, depth]. */
export function camera({ yaw, pitch, zoom = 1 }, w, h) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const scale = (Math.min(w / 15.5, h / 22.2) * zoom) || 1;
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

function raster(w, h, P, a, b, c, plot) {
  const ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1];
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-6) return;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      // sample the pixel centre, so a shared edge is painted by one of its two triangles
      const px = x + 0.5, py = y + 0.5;
      const wa = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area;
      const wb = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area;
      const wc = 1 - wa - wb;
      if (wa < 0 || wb < 0 || wc < 0) continue;
      plot(y * w + x, wa * P[a + 2] + wb * P[b + 2] + wc * P[c + 2]);
    }
  }
}

/**
 * verts: Float32Array xyz, tris: Uint32Array, colors: (v) => [r, g, b].
 * glass: see-through, so that fingers behind other parts (and the joint frames) stay readable.
 */
export function drawMesh(ctx, cam, verts, tris, colors, glass = false) {
  const { width: w, height: h } = ctx.canvas;
  const n = verts.length / 3;
  const P = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) P.set(cam.project([verts[v * 3], verts[v * 3 + 1], verts[v * 3 + 2]]), v * 3);
  const base = Array.from({ length: n }, (_, v) => colors(v));

  const faces = [];
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    // face normal in view space (screen y points down, so flip it back)
    const ux = P[b] - P[a], uy = P[a + 1] - P[b + 1], uz = (P[b + 2] - P[a + 2]) * cam.scale;
    const vx = P[c] - P[a], vy = P[a + 1] - P[c + 1], vz = (P[c + 2] - P[a + 2]) * cam.scale;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    if (nz <= 0) continue; // facing away
    const d = Math.max(0, (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / l);
    const shade = glass ? 0.66 + 0.42 * d : 0.55 + 0.5 * d;
    const colour = [0, 1, 2].map((k) => Math.min(255, ((base[a / 3][k] + base[b / 3][k] + base[c / 3][k]) / 3) * shade));
    const edge = (1 - nz / l) ** 2; // faces seen side-on: denser glass, so the outline stays visible
    faces.push({ a, b, c, colour, alpha: glass ? 0.4 + 0.5 * edge : 1, z: P[a + 2] + P[b + 2] + P[c + 2] });
  }

  let buf = buffers.get(ctx);
  if (!buf || buf.img.width !== w || buf.img.height !== h) buffers.set(ctx, (buf = { img: ctx.createImageData(w, h), Z: new Float32Array(w * h) }));
  const { img, Z } = buf;
  const px = img.data;
  px.fill(0);
  Z.fill(-Infinity);

  if (glass) faces.sort((p, q) => p.z - q.z); // far to near, each blended over what is behind
  for (const f of faces) {
    const [r, g, b] = f.colour;
    raster(w, h, P, f.a, f.b, f.c, (o, z) => {
      const q = o * 4;
      if (!glass) {
        if (z <= Z[o]) return;
        Z[o] = z;
        px[q] = r;
        px[q + 1] = g;
        px[q + 2] = b;
        px[q + 3] = 255;
        return;
      }
      const under = (px[q + 3] / 255) * (1 - f.alpha);
      const out = f.alpha + under;
      px[q] = (r * f.alpha + px[q] * under) / out;
      px[q + 1] = (g * f.alpha + px[q + 1] * under) / out;
      px[q + 2] = (b * f.alpha + px[q + 2] * under) / out;
      px[q + 3] = out * 255;
    });
  }
  ctx.putImageData(img, 0, 0);
}

/** An arrow from `from` to `to` (screen points), `width` device pixels thick. */
export function drawArrow(ctx, from, to, colour, width) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const l = Math.hypot(dx, dy);
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineCap = 'round';
  if (l < width * 3) {
    // pointing at the viewer: a dot
    ctx.beginPath();
    ctx.arc(to[0], to[1], width * 1.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const ux = dx / l, uy = dy / l;
  const head = Math.min(l * 0.5, width * 4);
  const neck = [to[0] - ux * head, to[1] - uy * head];
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(from[0], from[1]);
  ctx.lineTo(neck[0], neck[1]);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to[0], to[1]);
  ctx.lineTo(neck[0] - uy * head * 0.45, neck[1] + ux * head * 0.45);
  ctx.lineTo(neck[0] + uy * head * 0.45, neck[1] - ux * head * 0.45);
  ctx.closePath();
  ctx.fill();
}

/** The model's own x, y, z axes in the top-right corner, turning with the camera. */
export function drawGizmo(ctx, cam, u) {
  const at = [ctx.canvas.width - 34 * u, 34 * u];
  ctx.font = `600 ${11 * u}px 'IBM Plex Sans', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    .map((axis, i) => ({ i, v: cam.view(...axis) }))
    .sort((a, b) => a.v[2] - b.v[2])
    .forEach(({ i, v }) => {
      drawArrow(ctx, at, [at[0] + v[0] * 20 * u, at[1] - v[1] * 20 * u], '#4a5670', 1.6 * u);
      ctx.fillStyle = '#14213d';
      ctx.fillText('xyz'[i], at[0] + v[0] * 28 * u, at[1] - v[1] * 28 * u);
    });
}
