// Sub- and superscripts in diagram text. Labels are written the way the notes' math is
// ("W^DKV", "c^KV_t", "d_h^R", "o_{t+h}"), and drawn with real scripts instead of the raw ^ and _.
// Only a one-letter base takes scripts, so identifiers like `max_len` or `first_k_dense_replace`
// stay as they are. Plain JS, shared by <ArchDiagram> (SVG tspans) and HTML symbol lists.
import { METRICS } from './metrics.mjs';

// A base letter (with any combining marks, e.g. ŝ written as s + ◌̂) that doesn't continue a word,
// followed by one or more _x / ^x scripts, where x is a run of letters/digits or a {group}.
const RUN = /(?<![\p{L}\p{N}_^])(\p{L}\p{M}*)((?:[_^](?:\{[^{}]+\}|[\p{L}\p{N}]+))+)/gu;
const SCRIPT = /([_^])(?:\{([^{}]+)\}|([\p{L}\p{N}]+))/gu;

/** Split text into runs: [{ t, k: 'base' | 'sub' | 'sup' }]. Text without scripts is one run. */
export function scriptRuns(s) {
  const text = String(s ?? '');
  const out = [];
  const push = (t, k) => {
    if (!t) return;
    const last = out[out.length - 1];
    if (last && last.k === k) last.t += t;
    else out.push({ t, k });
  };
  let at = 0;
  for (const m of text.matchAll(RUN)) {
    push(text.slice(at, m.index), 'base');
    push(m[1], 'base');
    for (const s of m[2].matchAll(SCRIPT)) push(s[2] ?? s[3], s[1] === '_' ? 'sub' : 'sup');
    at = m.index + m[0].length;
  }
  push(text.slice(at), 'base');
  return out;
}

/** True when the text has any script to draw. */
export const hasScripts = (s) => scriptRuns(s).some((r) => r.k !== 'base');

/** The text as a reader would say it, without markup: "W^DKV" -> "WDKV" (for titles and aria). */
export const plainText = (s) => scriptRuns(s).map((r) => r.t).join('');

// Shift of the baseline in em of the surrounding text (positive is down) and the script size.
export const SCRIPT_SHIFT = { base: 0, sub: 0.2, sup: -0.34 };
export const SCRIPT_SCALE = 0.78;

const FACE = { sans: 'sans500', mono: 'mono' };
const em = (t, face) => {
  const table = METRICS[FACE[face] ?? 'sans500'];
  let w = 0;
  for (const ch of t) w += table[ch] ?? 0.62;
  return w;
};
const fmt = (x) => `${+x.toFixed(3)}em`;

/**
 * Runs with the SVG `dy`/`dx` each needs. dy is relative to the previous glyph and measured in
 * the run's own font size, so moving into or out of a smaller script is scaled accordingly. A
 * subscript right after a superscript (or the reverse) is stacked under it, as in typeset math
 * (c^KV_t): it steps back by the first script's width, and the text after them starts past the
 * wider of the two. Widths come from the same glyph metrics the diagram lint uses.
 */
export function svgRuns(s, face = 'sans') {
  const runs = scriptRuns(s);
  // Mark stacked pairs first, so both scripts of a pair can sit a little further apart.
  const pair = runs.map(() => 0); // 1: first of a pair, 2: second
  for (let i = 1; i < runs.length; i++) {
    const a = runs[i - 1], b = runs[i];
    if (a.k !== 'base' && b.k !== 'base' && a.k !== b.k && !pair[i - 1]) (pair[i - 1] = 1), (pair[i] = 2);
  }
  let cur = 0;
  let pending = 0; // em of base text still to skip after a stacked pair
  return runs.map((r, i) => {
    const scale = r.k === 'base' ? 1 : SCRIPT_SCALE;
    const want = SCRIPT_SHIFT[r.k] * (pair[i] ? 1.12 : 1);
    const dy = want === cur ? null : fmt((want - cur) / scale);
    cur = want;
    let dx = null;
    if (pair[i] === 2) {
      const back = em(runs[i - 1].t, face);
      dx = fmt(-back);
      pending = Math.max(0, back - em(r.t, face)) * SCRIPT_SCALE;
    } else if (pending) {
      dx = fmt(pending / scale);
      pending = 0;
    }
    return { ...r, dy, dx };
  });
}
