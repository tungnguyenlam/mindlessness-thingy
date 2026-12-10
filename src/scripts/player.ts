// A beat player for live animations (<Scene>, <NormLab>, <DecodeGrid>): plays beats in a loop while at
// least half of the picture is on screen. The button, a click on the picture or the space bar pauses;
// a segment of the scrubber jumps to that beat and pauses; the step buttons and arrow keys step.
// The current segment fills over the beat's length while playing, so a reader sees how long a line
// stays. Reduced motion never autoplays and never tweens.
// Restorable through its host (src/scripts/trail.ts): snapshot() is the beat and whether it was
// started; restore() shows that beat, paused, because restoring never starts motion.
//
// Markup inside `root`: .say × n, .beat-dot × n, .play, .controls (hidden until the script runs).
// The step buttons and the "2 / 5" count are added here, so every host gets the same bar.

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface PlayerOptions {
  /** How long beat i stays before the next one, in ms. */
  length: (i: number) => number;
  /** Show beat i; animate is false on restore and under reduced motion. */
  show: (i: number, animate: boolean) => void;
  /** The element whose visibility starts and stops the loop. */
  watch: Element;
}

export interface Player {
  readonly i: number;
  readonly paused: boolean;
  snapshot(): { f: number } | null;
  restore(state: unknown): void;
}

export function mountPlayer(root: HTMLElement, opts: PlayerOptions): Player {
  const says = [...root.querySelectorAll<HTMLElement>('.say')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('.beat-dot')];
  const play = root.querySelector<HTMLButtonElement>('.play')!;
  const controls = root.querySelector<HTMLElement>('.controls')!;
  const n = says.length;
  // Step buttons either side of the scrubber, and a count after it.
  const stepButton = (dir: -1 | 1) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = dir < 0 ? 'step-prev' : 'step-next';
    b.setAttribute('aria-label', dir < 0 ? 'Previous step' : 'Next step');
    b.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${dir < 0 ? 'M7.5,2.5 L4,6 L7.5,9.5' : 'M4.5,2.5 L8,6 L4.5,9.5'}"/></svg>`;
    b.addEventListener('click', () => step(dir));
    return b;
  };
  const beatsEl = root.querySelector<HTMLElement>('.beats');
  const count = document.createElement('span');
  count.className = 'count';
  if (beatsEl && !controls.querySelector('.step-prev')) {
    beatsEl.before(stepButton(-1));
    beatsEl.after(stepButton(1), count);
  }
  let i = 0;
  let started = false;
  let paused = false;
  let visible = false;
  let timer = 0;

  const go = (k: number, animate: boolean) => {
    i = (k + n) % n;
    says.forEach((s, j) => (s.hidden = j !== i));
    dots.forEach((d, j) => {
      j === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current');
      d.classList.toggle('done', j < i);
      d.classList.remove('running');
    });
    count.textContent = `${i + 1} / ${n}`;
    opts.show(i, animate && !reduced());
  };
  // The current segment fills over exactly the time the timer waits.
  const fill = (ms: number) => {
    const d = dots[i];
    if (!d) return;
    d.classList.remove('running');
    if (ms <= 0) return;
    d.style.setProperty('--beat-ms', `${ms}ms`);
    void d.offsetWidth; // restart the fill animation
    d.classList.add('running');
  };
  const tick = () => {
    clearTimeout(timer);
    if (paused || !visible) return fill(0);
    const ms = opts.length(i) + (i === n - 1 ? 1500 : 0);
    fill(ms);
    timer = window.setTimeout(() => {
      go(i + 1, true);
      tick();
    }, ms);
  };
  const step = (dir: number) => {
    started = true;
    setPaused(true);
    go(i + dir, true);
  };
  const setPaused = (p: boolean) => {
    paused = p;
    root.classList.toggle('paused', p);
    play.setAttribute('aria-label', p ? 'Play' : 'Pause');
    tick();
  };

  controls.hidden = false;
  play.addEventListener('click', () => {
    started = true;
    if (paused) go(i + (i === n - 1 ? 1 : 0), true);
    setPaused(!paused);
  });
  opts.watch.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a, button, input')) return;
    play.click();
  });
  dots.forEach((d, k) =>
    d.addEventListener('click', () => {
      started = true;
      setPaused(true);
      go(k, true);
    }),
  );
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === ' ' || e.key === 'k') && !(e.target as Element).closest('button, a, input')) {
      e.preventDefault();
      play.click();
    }
  });
  if (reduced()) setPaused(true);
  document.addEventListener('trail:restore', () => {
    if (!started) setPaused(true);
  });
  go(0, false);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !started && !paused) {
        started = true;
        go(0, true);
      }
      tick();
    },
    { threshold: 0.5 },
  ).observe(opts.watch);

  return {
    get i() {
      return i;
    },
    get paused() {
      return paused;
    },
    snapshot: () => (started ? { f: i } : null),
    restore(state) {
      const s = state as { f?: number } | null;
      if (!s || typeof s.f !== 'number') return;
      started = true;
      setPaused(true);
      go(s.f, false);
    },
  };
}

type Num = number | Num[];
const lerp = (a: Num, b: Num, t: number): Num =>
  Array.isArray(a) ? a.map((x, k) => lerp(x, (b as Num[])[k] ?? x, t)) : (a as number) + ((b as number) - (a as number)) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Moves numeric state from `from` to `to` over `ms`, calling draw on every frame. Returns the
 * cancel function; calling a new tween on the same key cancels the old one.
 */
export function tweener<S extends Record<string, Num>>(draw: (s: S) => void) {
  let raf = 0;
  let cur: S | null = null;
  return {
    get state() {
      return cur;
    },
    to(target: S, ms: number, linear = false) {
      cancelAnimationFrame(raf);
      const from = cur ?? target;
      if (ms <= 0 || !cur) {
        cur = target;
        draw(cur);
        return;
      }
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        const e = linear ? t : ease(t);
        cur = Object.fromEntries(Object.keys(target).map((k) => [k, lerp(from[k] ?? target[k], target[k], e)])) as S;
        draw(cur);
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    },
  };
}
