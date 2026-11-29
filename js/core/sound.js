/** Efek suara sintetis (Web Audio, tanpa berkas audio). */
let enabled = false;
let ac = null;

const SOUNDS = {
  klik: { type: 'sine', gain: 0.05, notes: [[660, 0.06]] },
  benar: { type: 'triangle', gain: 0.07, notes: [[523, 0.1], [784, 0.16]] },
  salah: { type: 'sawtooth', gain: 0.04, notes: [[220, 0.12], [175, 0.2]] },
  lencana: { type: 'triangle', gain: 0.07, notes: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.26]] }
};

export function setSoundEnabled(v) { enabled = Boolean(v); }
export function isSoundEnabled() { return enabled; }

/** Mainkan efek suara sintetis bila suara aktif. */
export function playSound(name) {
  if (!enabled) return;
  const def = SOUNDS[name];
  if (!def) return;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!ac) ac = new Ctor();
    if (ac.state === 'suspended') ac.resume();
    let t = ac.currentTime;
    for (const [freq, dur] of def.notes) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = def.type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(def.gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += dur * 0.9;
    }
  } catch {  }
}
