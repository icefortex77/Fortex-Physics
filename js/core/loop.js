/** Game loop dengan fixed timestep (1/120 s) dan accumulator. */
export const FIXED_DT = 1 / 120;
export const MAX_FRAME = 0.1;
const MAX_STEPS = 24;
const MANUAL_STEP = 1 / 30;

/** Inti tanpa DOM (bisa dites di Node): menjalankan update() dalam langkah tetap. */
export function createStepper(update, { step = FIXED_DT, maxFrame = MAX_FRAME } = {}) {
  let acc = 0;
  return {
    advance(frameDt) {
      acc += Math.min(Math.max(frameDt, 0), maxFrame);
      let n = 0;
      while (acc >= step - 1e-12 && n < MAX_STEPS) { update(step); acc -= step; n++; }
      if (n === MAX_STEPS) acc = 0;
      return n;
    },
    reset() { acc = 0; },
    get leftover() { return acc; }
  };
}

/** Loop animasi berbasis requestAnimationFrame. */
export function createLoop({ update, render }) {
  const stepper = createStepper(update);
  let raf = 0, last = 0, running = false, playing = true;

  function frame(ts) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const now = ts / 1000;
    const dt = last ? now - last : 0;
    last = now;
    if (playing) stepper.advance(dt);
    render();
  }
  const onVisible = () => { last = 0; stepper.reset(); };

  return {
    start() {
      if (running) return;
      running = true; last = 0;
      document.addEventListener('visibilitychange', onVisible);
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisible);
    },
    setPlaying(v) { playing = Boolean(v); last = 0; stepper.reset(); },
    isPlaying() { return playing; },
    /** Satu langkah manual (saat dijeda). */
    stepOnce() {
      for (let t = 0; t < MANUAL_STEP - 1e-9; t += FIXED_DT) update(FIXED_DT);
      render();
    },
    resetClock() { last = 0; stepper.reset(); }
  };
}
