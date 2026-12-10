// Three KV-cache strategies for a looped block, as caches filling while tokens decode. Each cell is one
// token's keys and values from one pass. Per-visit (Inkling 2 Mini, 3 passes) keeps a row per pass;
// last-loop overwrite (Dory 1.0-4B, 2 passes by default) keeps one row, rewritten by each pass; share +
// window (GLM-5.4, 2 passes) keeps pass 1 for every token and pass 2 only for the last W tokens, a
// window that slides. Counters show entries kept. T = 12 and W = 3 are toy sizes.
import { text, rect, group, clamp, meter } from './kit.mjs';

const T = 12;
const W = 3;
const CELL = 10;
const PANELS = [
  { x: 8, title: 'a cache per pass', model: 'Inkling 2 Mini · 3 passes', rows: 3, kind: 'per' },
  { x: 164, title: 'last pass overwrites', model: 'Dory 1.0-4B · 2 passes', rows: 1, kind: 'last' },
  { x: 320, title: 'share pass 1, add a window', model: 'GLM-5.4 · 2 passes', rows: 2, kind: 'win' },
];
const kept = (kind, t, loop) => (loop < 0.5 ? t : kind === 'per' ? 3 * t : kind === 'last' ? t : t + Math.min(t, W));
const formula = { per: '3 × T', last: 'T', win: 'T + W' };

export default {
  viewBox: [468, 204],
  beats: [
    { say: 'A plain model decodes 12 tokens: one key and value per token, one row of cache.', state: { t: T, loop: 0, cmp: 0 }, from: { t: 0 }, tween: 3000, linear: true, ms: 4600 },
    { say: 'Loop the block and each token passes through it again. Watch what each design keeps as tokens arrive.', state: { t: T, loop: 1, cmp: 0 }, from: { t: 0 }, tween: 4200, linear: true, ms: 6000 },
    { say: 'Per-visit caching grows with the passes. Overwriting keeps one row. The window adds a few entries, however long the text.', state: { t: T, loop: 1, cmp: 1 }, tween: 1000, ms: 5400 },
  ],
  draw({ t, loop, cmp }) {
    let o = '';
    const tn = clamp(t, 0, T);
    const done = Math.floor(tn + 1e-6); // tokens fully decoded
    PANELS.forEach((P) => {
      const gx = P.x + 26;
      o += text(P.x + 4, 14, P.title, 'ts tb') + text(P.x + 4, 27, P.model, 'ts faint');
      const rows = loop > 0.5 ? P.rows : 1;
      for (let r = 0; r < 3; r++) {
        const y = 40 + r * 15;
        const live = r < rows;
        if (!live) continue;
        const label = P.kind === 'last' ? (loop > 0.5 ? 'last' : 'p1') : `p${r + 1}`;
        o += text(gx - 4, y + 9, label, 'ts te tm');
        for (let j = 0; j < T; j++) {
          const x = gx + j * CELL;
          let on = j < done;
          // The window keeps pass 2 only for the last W tokens decoded so far.
          if (P.kind === 'win' && r === 1) on = on && j >= done - W;
          const shade = P.kind === 'last' && loop > 0.5 ? 0.95 : [0.55, 0.75, 0.95][r];
          o += rect(x + 0.5, y, CELL - 1, 12, on ? 'cache solid' : 'faint', { rx: 1.5, 'fill-opacity': on ? shade : undefined, opacity: on ? 1 : 0.5 });
        }
        if (P.kind === 'win' && r === 1 && done > 0) {
          const x0 = gx + Math.max(0, done - W) * CELL;
          o += rect(x0 - 1, y - 2, Math.min(done, W) * CELL + 2, 16, 'faint', { style: 'fill:none;stroke:var(--ink);stroke-width:1.3', rx: 3 });
          o += text(x0 + (Math.min(done, W) * CELL) / 2, y + 26, 'W', 'ts tc tb');
        }
      }
      if (P.kind === 'last' && loop > 0.5) o += text(gx, 72, 'each pass rewrites', 'ts') + text(gx, 85, 'the same row', 'ts');
      // Counter of entries kept.
      const n = kept(P.kind, done, loop);
      o += text(P.x + 4, 110, 'entries kept', 'ts');
      o += text(P.x + 4, 131, String(n), 'tl tb tm num') + text(P.x + 34, 131, loop > 0.5 ? `= ${formula[P.kind]}` : '= T', 'ts tm');
      o += meter(P.x + 4, 140, 130, n / (3 * T), 'cache solid', { h: 8 });
      // Comparison at T = 12.
      o += group(text(P.x + 4, 170, P.kind === 'per' ? '3× a plain model' : P.kind === 'last' ? 'same as a plain model' : `plain + ${W} entries`, 'ts tb'), { opacity: cmp });
    });
    o += text(8, 198, `T = ${done} tokens so far · window W = ${W} (toy sizes)`, 'ts faint');
    return o;
  },
};
