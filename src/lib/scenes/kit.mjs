// Helpers for scene files (src/lib/scenes/<name>.mjs), drawn by <Scene name="...">.
//
// A scene file default-exports:
//   {
//     viewBox: [w, h],              // keep w ≤ 480 so labels stay readable on a phone
//     setup() { return ctx },       // optional: deterministic data (seeded rng), computed once
//     beats: [{ say, state, ms?, tween?, linear? }],
//                                   // say: the one short line for this beat (plain words, ≤ ~18 words)
//                                   // state: numbers or arrays of numbers, tweened from the last beat;
//                                   //        strings and booleans switch instantly
//                                   // ms: how long the beat stays (default 3600)
//                                   // tween: ms to move into this state (default 900); linear: no easing
//                                   // from: state to jump to before tweening (e.g. restart a sweep)
//     draw(state, ctx) { return '<svg markup>' },   // pure: called every frame and on the server
//   }
// draw returns SVG markup as a string. Use the classes below; colours carry the site's fixed roles.
//
// CSS classes available inside a scene (styled in Scene.astro):
//   roles (fill + stroke): act (activation), wt (weight), cache, route, op; add `solid` for a filled
//     shape (e.g. class="act solid"). ink (dark), faint (muted), hot (thick dark outline)
//   lines: wire (thin), flow (thick activation-coloured), dash (dashed), arrow (adds an arrowhead)
//   text: t (normal 12px), tl (large 13.5px), tb (bold), ts (small 10.5px, muted), tm (monospace),
//     num (tabular digits), tc (centred), te (end-anchored), on (light text on a solid fill),
//     halo (a paper-coloured outline so a label stays readable over lines); role names colour text
//   opacity: give a group opacity="..." from the tweened state to fade things in and out.
//
// Symbols: write them as the prose does (d_h, W^O, h_{t-1}, k^R_t) in `say` lines and labels; the
// host sets them as real subscripts and superscripts (mathHtml / mathSvg below). Set math: false on
// the scene to turn that off.
//
// Show the mechanism happening to numbers, not boxes appearing: cells() draws a vector as numbered,
// shaded cells, meter() a share, pill() a label-sized tag, curve() a bowed arrow, brace() a span,
// legend() a key. A beat's `say` is one short line (≤ ~18 words); the player shows a scrubber with
// one segment per beat, so the reader can step and see how long each line stays.

export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, gauss };
}

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Progress of a sub-animation that runs while `t` goes from a to b, clamped to 0..1. */
export const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const f1 = (x) => (Math.abs(x) < 0.05 ? '0.0' : x.toFixed(1)).replace('-', '−');
export const f2 = (x) => x.toFixed(2).replace('-', '−');
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const n = (x) => (Math.round(x * 10) / 10).toString();

export const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
export const std = (v) => {
  const m = mean(v);
  return Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
};
export const softmax = (z, temp = 1) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp((x - m) / temp));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const matvec = (v, W) => W[0].map((_, j) => v.reduce((a, x, i) => a + x * W[i][j], 0));
export const matrix = (r, rows, cols, scale = 1) => Array.from({ length: rows }, () => Array.from({ length: cols }, () => scale * r.gauss()));

// ---- drawing ----
const a = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}="${typeof v === 'number' ? n(v) : esc(v)}"`)
    .join(' ');

export const text = (x, y, s, cls = 't', extra = {}) => `<text ${a({ x, y, class: cls, ...extra })}>${esc(s)}</text>`;
export const rect = (x, y, w, h, cls = 'op', extra = {}) => `<rect ${a({ x, y, width: Math.max(0, w), height: Math.max(0, h), rx: 3, class: cls, ...extra })}/>`;
export const circle = (cx, cy, r, cls = 'ink solid', extra = {}) => `<circle ${a({ cx, cy, r, class: cls, ...extra })}/>`;
export const line = (x1, y1, x2, y2, cls = 'wire', extra = {}) => `<line ${a({ x1, y1, x2, y2, class: cls, ...extra })}/>`;
export const path = (d, cls = 'wire', extra = {}) => `<path ${a({ d, class: cls, ...extra })}/>`;
export const group = (inner, extra = {}) => `<g ${a(extra)}>${inner}</g>`;
/** A labelled box: label centred, optional sub line under it (a shape or one short fact). */
export function box(x, y, w, h, label, cls = 'op', sub) {
  const cy = y + h / 2;
  return rect(x, y, w, h, cls) + (sub ? text(x + w / 2, cy - 2, label, 't tc') + text(x + w / 2, cy + 11, sub, 'ts tc tm') : text(x + w / 2, cy + 4, label, 't tc'));
}
/** A straight arrow from (x1, y1) to (x2, y2). */
export const arrow = (x1, y1, x2, y2, cls = 'wire') => line(x1, y1, x2, y2, `${cls} arrow`);
/** A point `t` (0..1) of the way along a polyline [[x, y], ...]. */
export function along(pts, t) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = clamp(t, 0, 1) * seg.reduce((s, x) => s + x, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const u = seg[i] ? clamp(d / seg[i], 0, 1) : 0;
      return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
    }
    d -= seg[i];
  }
  return pts[0];
}
/** A row of vertical bars for a vector: values v drawn from a baseline at y, each bar w wide. */
export function bars(x, y, v, { w = 8, gap = 2, scale = 10, cls = 'act solid', max = 40 } = {}) {
  return v
    .map((u, i) => {
      const h = clamp(u * scale, -max, max);
      return rect(x + i * (w + gap), h > 0 ? y - h : y, w, Math.max(0.6, Math.abs(h)), cls, { rx: 1 });
    })
    .join('');
}
/** A smooth density curve (kernel estimate) of values v over [lo, hi], drawn up from baseline y. */
export function density(v, x, lo, hi, y, k = 100, cap = 60) {
  const s = std(v) || 1;
  const h = Math.max(0.12, 1.06 * s * Math.pow(v.length, -0.2));
  const pts = [];
  for (let g = 0; g <= 100; g++) {
    const u = lo + ((hi - lo) * g) / 100;
    let p = 0;
    for (const q of v) p += Math.exp(-0.5 * ((u - q) / h) ** 2);
    p /= v.length * h * Math.sqrt(2 * Math.PI);
    pts.push(`${n(x(u))},${n(y - Math.min(cap, p * k))}`);
  }
  return `M${n(x(lo))},${y} L${pts.join(' L')} L${n(x(hi))},${y} Z`;
}
/** A heat cell grid: m[i][j] in 0..1 shaded with the given role. */
export function heat(x, y, m, { cell = 14, role = 'act' } = {}) {
  return m
    .map((row, i) => row.map((u, j) => rect(x + j * cell + 0.5, y + i * cell + 0.5, cell - 1, cell - 1, `${role} solid`, { rx: 1.5, 'fill-opacity': clamp(u, 0.04, 1) })).join(''))
    .join('');
}

// ---- symbols: d_h, W^O, h_{t-1} ----
// <Scene> passes every `say` line and every SVG <text> through these, so a scene can write symbols
// the way the prose does and get real subscripts and superscripts. A script is `_` or `^` followed by
// {braced text} or 1-3 letters/digits that end the word, after a single-letter base that starts a
// word, so identifiers like ml_cache or conv_L_cache are left alone. A scene opts out with math: false.
const MATH = /(^|[^A-Za-z0-9_Ͱ-Ͽ\\])([A-Za-z0-9Ͱ-Ͽ])((?:[_^](?:\{[^{}<>]{1,24}\}|[A-Za-z0-9Ͱ-Ͽ+\-−'*]{1,3}(?![A-Za-z0-9Ͱ-Ͽ])))+)/g;
const SCRIPT = /([_^])(?:\{([^{}<>]{1,24})\}|([A-Za-z0-9Ͱ-Ͽ+\-−'*]{1,3}))/g;
const scripts = (tail) => [...tail.matchAll(SCRIPT)].map((m) => ({ up: m[1] === '^', s: m[2] ?? m[3] }));

/** HTML for a line of plain (already escaped) text, with symbols set as <sub>/<sup>. */
export function mathHtml(escaped) {
  return String(escaped).replace(MATH, (_, pre, base, tail) => pre + base + scripts(tail).map(({ up, s }) => (up ? `<sup>${s}</sup>` : `<sub>${s}</sub>`)).join(''));
}

// Baseline offsets in em of the surrounding text; a script is set at 75 % size.
const SUB = 0.26;
const SUP = -0.4;
const SMALL = 0.75;
const em = (x) => `${Math.round(x * 1000) / 1000}em`;
function mathSpan(s) {
  const segs = []; // [text, baseline offset]
  let last = 0;
  for (const m of s.matchAll(MATH)) {
    const [all, pre, base, tail] = m;
    segs.push([s.slice(last, m.index) + pre + base, 0]);
    for (const { up, s: sc } of scripts(tail)) segs.push([sc, up ? SUP : SUB]);
    last = m.index + all.length;
  }
  segs.push([s.slice(last), 0]);
  let off = 0;
  let out = '';
  for (const [t, lvl] of segs) {
    if (!t) continue;
    if (lvl === 0 && off === 0) {
      out += t;
      continue;
    }
    // dy is in em of the tspan's own size, so a script's shift is divided by its scale.
    const dy = lvl !== off ? ` dy="${em((lvl - off) / (lvl ? SMALL : 1))}"` : '';
    out += `<tspan${lvl ? ` font-size="${SMALL * 100}%"` : ''}${dy}>${t}</tspan>`;
    off = lvl;
  }
  return out;
}
/** SVG markup with symbols inside every <text> set as raised or lowered <tspan>s. */
export function mathSvg(markup) {
  return String(markup).replace(/(<text\b[^>]*>)([^<]*)(<\/text>)/g, (all, open, body, close) => (/[_^]/.test(body) ? open + mathSpan(body) + close : all));
}

// ---- more drawing helpers (show numbers changing, not boxes appearing) ----
/** Rough width in px of a label at a font size (IBM Plex Sans; mono a little wider). */
export const textWidth = (s, size = 12, mono = false) => String(s).length * size * (mono ? 0.6 : 0.56);
/** Ease in and out, for a sub-animation driven by a 0..1 state value. */
export const smooth = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
/**
 * A vector as a row (or column) of cells, each showing its number and shaded by its size.
 * values: numbers; opts: cell (px), w (cell width, default cell), gap, role (act, wt, cache, route, op), max (|value| that is
 * fully shaded, default the largest), fmt (number → string, default f1), vertical, hot (indices
 * outlined), labels (one short label per cell, drawn outside), dim (indices drawn faint).
 */
export function cells(x, y, values, { cell = 20, w, gap = 2, role = 'act', max, fmt = f1, vertical = false, hot = [], labels, dim = [], numbers = true } = {}) {
  const cw = w ?? cell; // a cell may be wider than tall, to fit longer numbers
  const m = max ?? Math.max(1e-9, ...values.map(Math.abs));
  return values
    .map((v, i) => {
      const cx = vertical ? x : x + i * (cw + gap);
      const cy = vertical ? y + i * (cell + gap) : y;
      const u = clamp(Math.abs(v) / m, 0, 1);
      const faint = dim.includes(i);
      let g = rect(cx, cy, cw, cell, `${role}${hot.includes(i) ? ' hot' : ''}`, { opacity: faint ? 0.4 : undefined });
      if (!faint) g += rect(cx + 0.7, cy + 0.7, cw - 1.4, cell - 1.4, `${role} solid`, { 'fill-opacity': 0.88 * u });
      if (numbers) g += text(cx + cw / 2, cy + cell / 2 + 3.5, fmt(v), `ts tc tm num${u > 0.62 && !faint ? ' on' : ''}`);
      if (labels?.[i] != null) g += vertical ? text(cx - 4, cy + cell / 2 + 3.5, labels[i], 'ts te') : text(cx + cw / 2, cy - 4, labels[i], 'ts tc');
      return g;
    })
    .join('');
}
/** A track with a filled share (0..1), optional label to its right. */
export function meter(x, y, w, frac, cls = 'act solid', { h = 6, label, labelCls = 'ts tm' } = {}) {
  return rect(x, y, w, h, 'faint solid', { rx: h / 2, opacity: 0.6 }) + rect(x, y, w * clamp(frac, 0, 1), h, cls, { rx: h / 2 }) + (label != null ? text(x + w + 6, y + h / 2 + 3.5, label, labelCls) : '');
}
/** A box sized to its label. Returns markup; the width is pill.width(label, size). */
export function pill(x, y, label, cls = 'op', { h = 20, pad = 7, size = 12, tcls = 't' } = {}) {
  const w = textWidth(label, size) + 2 * pad;
  return rect(x, y, w, h, cls, { rx: h / 2 }) + text(x + w / 2, y + h / 2 + size * 0.35, label, `${tcls} tc`);
}
pill.width = (label, size = 12, pad = 7) => textWidth(label, size) + 2 * pad;
/** A curved arrow from (x1, y1) to (x2, y2); bend is the sideways bow as a share of the length. */
export function curve(x1, y1, x2, y2, bend = 0.25, cls = 'wire arrow') {
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  return path(`M${n(x1)},${n(y1)} Q${n(mx)},${n(my)} ${n(x2)},${n(y2)}`, cls);
}
/** A bracket under the span x1..x2 at height y, with a short label under its middle. */
export function brace(x1, x2, y, label, cls = 'wire', tcls = 'ts tc') {
  return path(`M${n(x1)},${n(y - 4)} L${n(x1)},${n(y)} L${n(x2)},${n(y)} L${n(x2)},${n(y - 4)}`, cls) + (label ? text((x1 + x2) / 2, y + 13, label, tcls) : '');
}
/** A legend row: items [{ label, cls, kind: 'box' | 'line' | 'dot' }], laid out left to right. */
export function legend(x, y, items, { gap = 14 } = {}) {
  let cx = x;
  return items
    .map(({ label, cls = 'act solid', kind = 'box' }) => {
      const mark = kind === 'line' ? line(cx, y, cx + 14, y, cls) : kind === 'dot' ? circle(cx + 5, y, 4.5, cls) : rect(cx, y - 5, 12, 10, cls, { rx: 2 });
      const w = kind === 'line' ? 14 : kind === 'dot' ? 10 : 12;
      const g = mark + text(cx + w + 5, y + 3.5, label, 'ts');
      cx += w + 5 + textWidth(label, 10.5) + gap;
      return g;
    })
    .join('');
}
