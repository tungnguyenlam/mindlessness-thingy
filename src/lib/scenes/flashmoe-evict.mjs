// LRU vs FlashMoE on one cache miss, played on a toy routing trace. A playhead routes tokens step by
// step while each cached expert's counters (r: steps since last use, f: times used) tick; at step 7
// the cache is full and E7 misses. LRU evicts the largest r (E1, a staple that paused); FlashMoE turns
// [1/r, f/max f] into a predicted next-use distance and evicts E9 (used once). Step 8 needs E1 again.
// The distance is a hand-written stand-in for the trained ml_cache network, not its weights.
import { text, rect, line, group, clamp, span, lerp, meter, pill } from './kit.mjs';

const TRACE = { 1: ['E1', 'E4'], 2: ['E1', 'E4'], 3: ['E1', 'E4'], 4: ['E1'], 5: ['E4'], 6: ['E9'], 7: ['E7'], 8: ['E1'] };
const ROWS = ['E1', 'E4', 'E9', 'E7'];
const CACHED = ['E1', 'E4', 'E9'];

// Counters after step k (note: routed → r = 1, else r + 1; f counts uses; ∞ before first use).
function counters(e, k) {
  let last = 0;
  let f = 0;
  for (let s = 1; s <= k; s++) if (TRACE[s].includes(e)) (last = s), f++;
  return { r: last ? k - last + 1 : Infinity, f };
}
// Toy stand-in for ml_cache: recent and frequent → needed soon (small distance).
const dist = (r, f, fmax) => 1 - 0.35 / r - 0.65 * (f / fmax);

const gx = (s) => 46 + (s - 1) * 25;
const gy = (i) => 34 + i * 17;

export default {
  viewBox: [460, 286],
  beats: [
    { say: 'Tokens route to experts step by step. Each cached expert counts steps since use, r, and uses so far, f.', state: { tt: 6, lru: 0, ml: 0, out: 0 }, from: { tt: 0.6 }, tween: 4200, linear: true, ms: 5600 },
    { say: 'Step 7 routes to E7, but all three VRAM slots are full. One cached expert must go.', state: { tt: 7, lru: 0, ml: 0, out: 0 }, tween: 900 },
    { say: 'LRU evicts the largest r: E1, although it ran in four of the six steps.', state: { tt: 7, lru: 1, ml: 0, out: 0 }, tween: 1200, ms: 4200 },
    { say: 'FlashMoE feeds 1/r and f/max(f) to a small network that predicts the next use. E9 scores furthest, so E9 goes.', state: { tt: 7, lru: 1, ml: 1, out: 0 }, tween: 1600, ms: 5200 },
    { say: 'Step 8 needs E1 again. LRU must reload it from SSD; FlashMoE still holds it in VRAM.', state: { tt: 8, lru: 1, ml: 1, out: 1 }, tween: 1000, ms: 5000 },
  ],
  draw({ tt, lru, ml, out }) {
    let o = '';
    const k = clamp(Math.floor(tt + 1e-6), 0, 8); // last completed step
    const before = Math.min(k, 6); // counters as the cache saw them before the miss

    // ---- routing trace ----
    o += text(10, 14, 'routing trace', 'ts tb');
    for (let s = 1; s <= 8; s++) o += text(gx(s) + 10, 26, String(s), `ts tc tm${s === k ? ' tb' : ''}`);
    o += text(10, 26, 'step', 'ts');
    ROWS.forEach((e, i) => {
      o += text(10, gy(i) + 11, e, 'ts tm');
      for (let s = 1; s <= 8; s++) {
        const used = TRACE[s].includes(e) && s <= k;
        const fresh = s === k && used;
        o += rect(gx(s), gy(i), 20, 13, used ? `route solid` : 'faint', { rx: 2, opacity: used ? (fresh ? 1 : 0.7) : 0.6 });
      }
    });
    if (tt >= 0.6) {
      const px = gx(clamp(tt, 1, 8));
      o += rect(px - 3, 16, 26, ROWS.length * 17 + 18, 'faint', { style: 'fill:none;stroke:var(--ink);stroke-width:1.6', rx: 4 });
    }
    if (k === 7) o += text(gx(7) + 10, gy(4) + 12, 'miss', 'ts tc tb route');
    if (k === 8) o += text(gx(8) + 10, gy(4) + 12, 'E1?', 'ts tc tb route');

    // ---- counters of the cached experts ----
    const cx = 272;
    o += text(cx, 14, 'in VRAM, 3 slots', 'ts tb');
    o += text(cx + 64, 30, 'r', 'ts tc tb') + text(cx + 104, 30, 'f', 'ts tc tb');
    const fmax = Math.max(...CACHED.map((e) => counters(e, before).f), 1);
    CACHED.forEach((e, i) => {
      const { r, f } = counters(e, before);
      const y = 38 + i * 19;
      o += rect(cx, y, 34, 15, 'cache', { rx: 2 }) + text(cx + 17, y + 11, e, 'ts tc tm');
      o += text(cx + 64, y + 11.5, r === Infinity ? '∞' : String(r), 'tm tc num');
      o += text(cx + 104, y + 11.5, String(f), 'tm tc num');
    });
    o += text(cx, 106, 'r: steps since last use · f: uses', 'ts');

    // ---- two policies ----
    const lanes = [
      { x: 10, name: 'LRU', rule: 'evicts the largest r', t: lru, evict: 'E1', reload: true },
      { x: 236, name: 'FlashMoE', rule: 'evicts the furthest predicted next use', t: ml, evict: 'E9', reload: false },
    ];
    const live = span(tt, 6.4, 7);
    lanes.forEach((L, li) => {
      let g = rect(L.x, 118, 214, 162, 'op', { 'fill-opacity': 0.4, rx: 5 });
      g += text(L.x + 10, 136, L.name, 'tb') + text(L.x + 10, 150, L.rule, 'ts');
      const r6 = CACHED.map((e) => counters(e, 6));
      const fm = Math.max(...r6.map((c) => c.f));
      const d = r6.map((c) => dist(c.r, c.f, fm));
      CACHED.forEach((e, i) => {
        const y = 160 + i * 26;
        const gone = e === L.evict ? clamp(L.t * 2, 0, 1) : 0;
        const arrive = e === L.evict ? clamp(L.t * 2 - 1, 0, 1) : 0;
        let row = rect(L.x + 10, y, 30, 18, 'cache', { rx: 2 }) + text(L.x + 25, y + 13, e, 'ts tc tm');
        if (li === 0) {
          // LRU reads only r.
          const w = (r6[i].r / 3) * 110;
          row += rect(L.x + 48, y + 5, w, 8, 'act solid', { rx: 2, opacity: 0.85 }) + text(L.x + 52 + w, y + 13, `r = ${r6[i].r}`, 'ts tm');
        } else {
          // FlashMoE: two features in, one predicted distance out.
          row += meter(L.x + 48, y + 2, 34, 1 / r6[i].r, 'act solid', { h: 5 });
          row += meter(L.x + 48, y + 11, 34, r6[i].f / fm, 'route solid', { h: 5 });
          const w = d[i] * 120 * clamp(ml * 1.6, 0, 1);
          row += rect(L.x + 92, y + 4, w, 10, 'wt solid', { rx: 2 }) + text(L.x + 96 + w, y + 13, (d[i] * clamp(ml * 1.6, 0, 1)).toFixed(2), 'ts tm', { opacity: clamp(ml * 1.6, 0, 1) });
        }
        g += group(row, { opacity: 1 - 0.75 * gone });
        if (gone > 0) g += line(L.x + 8, y + 9, lerp(L.x + 8, L.x + 204, gone), y + 9, 'wire', { style: 'stroke:var(--role-route);stroke-width:2' });
        if (arrive > 0) g += group(pill(L.x + 120, y - 1, 'E7 loaded', 'route', { h: 20 }), { opacity: arrive });
      });
      if (li === 1) g += text(L.x + 48, 248, '1/r', 'ts act') + text(L.x + 66, 248, 'f/max f', 'ts route') + text(L.x + 92 + 40, 248, 'distance', 'ts wt', { opacity: clamp(ml * 1.6, 0, 1) });
      if (li === 0) g += text(L.x + 48, 248, 'larger r → evicted first', 'ts');
      // Step 8 asks for E1.
      g += group(text(L.x + 10, 270, L.reload ? 'step 8: E1 missing, reload from SSD' : 'step 8: E1 is a hit in VRAM', `ts tb ${L.reload ? 'route' : 'cache'}`), { opacity: out });
      o += group(g, { opacity: 0.3 + 0.7 * live });
    });
    return o;
  },
};
