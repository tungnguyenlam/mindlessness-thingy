// Nemotron 3 Super's layer order, read from its config (hybrid_override_pattern): M = Mamba-2,
// E = MoE, * = attention (attention drawn filled). The scene counts each kind straight from the string, then shows that as
// the context grows only the attention layers add to the cache.
import { text, rect, group, clamp, lerp } from './kit.mjs';

const PATTERN = 'MEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEMEM*EMEMEMEMEM*EMEMEMEMEM*EMEMEMEMEM*EMEMEMEM*EMEMEMEME';
const PER_ROW = 22;
const CW = 18;
const X0 = 32;
const Y0 = 30;
const ROW_H = 30;
const KIND = {
  M: { cls: 'op', name: 'Mamba-2', key: 'm' },
  E: { cls: 'wt', name: 'MoE', key: 'e' },
  '*': { cls: 'op', name: 'attention', key: 'a', fill: 0.45 },
};
const COUNT = { M: 0, E: 0, '*': 0 };
for (const c of PATTERN) COUNT[c]++;

export default {
  viewBox: [460, 262],
  beats: [
    { say: "Nemotron 3 Super's layers, in order, as its config lists them. M is Mamba-2, E is MoE, * is attention.", state: { m: 0, e: 0, a: 0, grow: 0 }, ms: 4400 },
    { say: `${COUNT.M} Mamba-2 layers mix tokens through a state of fixed size.`, state: { m: 1, e: 0, a: 0, grow: 0 } },
    { say: `${COUNT.E} MoE layers work on each token alone, so they keep nothing between steps.`, state: { m: 0, e: 1, a: 0, grow: 0 } },
    { say: `Only ${COUNT['*']} layers are attention, spread through the stack as global anchors.`, state: { m: 0, e: 0, a: 1, grow: 0 } },
    { say: 'As the context grows, only those attention layers add entries to the cache. The Mamba-2 states stay the same size.', state: { m: 0, e: 0, a: 1, grow: 1 }, tween: 2600, ms: 5000 },
  ],
  draw(st) {
    const any = st.m + st.e + st.a;
    let out = '';
    [...PATTERN].forEach((c, i) => {
      const r = Math.floor(i / PER_ROW);
      const x = X0 + (i % PER_ROW) * CW;
      const y = Y0 + r * ROW_H;
      const k = KIND[c];
      const on = st[k.key];
      const op = lerp(1, 0.25 + 0.75 * on, clamp(any, 0, 1));
      out += group(rect(x + 1, y, CW - 2, 22, on > 0.5 || k.fill ? `${k.cls} solid${on > 0.5 ? ' hot' : ''}` : k.cls, { rx: 2, 'fill-opacity': k.fill ?? (on > 0.5 ? 0.4 : undefined) }) + text(x + CW / 2, y + 15, c, 'ts tc tm'), { opacity: op });
    });
    for (let r = 0; r < Math.ceil(PATTERN.length / PER_ROW); r++) out += text(X0 - 6, Y0 + r * ROW_H + 15, String(r * PER_ROW + 1), 'ts te tm');
    out += text(X0, 18, 'layer 1 → layer 88, left to right', 'ts');

    // Legend with counts
    const ly = 160;
    ['M', 'E', '*'].forEach((c, j) => {
      const k = KIND[c];
      const x = X0 + j * 132;
      out += group(rect(x, ly, 16, 16, k.fill || c === 'E' ? `${k.cls} solid` : k.cls, { rx: 2, 'fill-opacity': k.fill ?? 0.7 }) + text(x + 22, ly + 12, `${c} ${k.name}: ${COUNT[c]}`, st[k.key] > 0.5 ? 't tb' : 't'), { opacity: lerp(1, 0.4 + 0.6 * st[k.key], clamp(any, 0, 1)) });
    });

    // Cache as context grows
    const by = 196;
    const g = st.grow;
    out += group(
      text(X0, by + 12, 'Mamba-2 states', 'ts') +
        rect(X0 + 96, by + 2, 90, 14, 'cache solid', { rx: 1, 'fill-opacity': 0.6 }) +
        text(X0 + 192, by + 13, 'fixed size', 'ts') +
        text(X0, by + 38, 'attention KV', 'ts') +
        rect(X0 + 96, by + 28, lerp(6, 220, g), 14, 'cache solid', { rx: 1, 'fill-opacity': 0.6 }) +
        text(X0 + 102 + lerp(6, 220, g), by + 39, g > 0.5 ? 'grows with T' : '', 'ts'),
      { opacity: clamp(g * 3, 0, 1) },
    );
    return out;
  },
};
