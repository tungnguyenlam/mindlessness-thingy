// The structure in a layer pattern, so a strip of 60 to 90 layers can be read without counting
// cells: a repeating block ("3 DeltaNet + 1 attention, 15 times"), or a few runs of one layer kind
// ("3 dense, then 58 MoE"). Used by <PatternStrip> (bands and a layer ruler) and <LayerStrip>.

const key = (l) => l.join('');

/**
 * { kind: 'period', p, times, groups } when the whole stack is one block of p ≥ 2 layers repeated
 * at least 3 times; { kind: 'runs', groups } when it is 2 to 6 runs of identical layers; else null.
 * groups are [from, to] layer indices, 0-based and inclusive.
 */
export function patternGroups(layers) {
  const n = layers.length;
  const k = layers.map(key);
  for (let p = 2; p <= Math.floor(n / 3); p++) {
    if (n % p) continue;
    if (k.every((x, i) => x === k[i % p]) && new Set(k.slice(0, p)).size > 1) {
      return { kind: 'period', p, times: n / p, groups: Array.from({ length: n / p }, (_, g) => [g * p, g * p + p - 1]) };
    }
  }
  const runs = [];
  for (let i = 0; i < n; i++) {
    if (i && k[i] === k[i - 1]) runs[runs.length - 1][1] = i;
    else runs.push([i, i]);
  }
  if (runs.length >= 2 && runs.length <= 6) return { kind: 'runs', groups: runs };
  return null;
}

/**
 * Layer numbers to print under a strip whose cells are `w` px wide: 1, then every `step` layers,
 * with step chosen from 1-2-5 steps (or multiples of the period) so labels sit ≥ 26 px apart.
 */
export function rulerTicks(n, w, period = 0) {
  const minGap = 26;
  let step;
  if (period > 1) step = period * Math.max(1, Math.ceil(minGap / (period * w)));
  else step = [1, 2, 5, 10, 20, 25, 50, 100].find((s) => s * w >= minGap) ?? 100;
  const ticks = [1];
  for (let t = step; t <= n; t += step) if ((t - 1) * w >= minGap) ticks.push(t);
  if (n - ticks[ticks.length - 1] > 0 && (n - ticks[ticks.length - 1]) * w >= minGap) ticks.push(n);
  return ticks;
}
