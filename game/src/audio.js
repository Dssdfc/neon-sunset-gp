// Tiny WebAudio synth: engine hum, item chimes, countdown beeps and fanfare.
// Everything is generated, so the game needs no audio files and works offline.
let ctx = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
}

export function setEngine(speedRatio, racing) {
  if (!ctx || !engineOsc) return;
  const target = muted || !racing ? 0 : 0.028 + speedRatio * 0.03;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, ctx.currentTime, 0.06);
}

function tone(freq, dur, type = 'square', vol = 0.08, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  countdown(final) { tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.09); },
  pickup() { tone(660, 0.1, 'square', 0.07); tone(990, 0.14, 'square', 0.07, 0.08); },
  turbo() { tone(220, 0.45, 'sawtooth', 0.08, 0, 880); },
  shield() { tone(520, 0.25, 'sine', 0.09, 0, 780); },
  banana() { tone(500, 0.2, 'square', 0.06, 0, 240); },
  star() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.07, i * 0.09)); },
  spin() { tone(700, 0.5, 'sawtooth', 0.08, 0, 120); },
  bump() { tone(140, 0.15, 'triangle', 0.12); },
  lap() { tone(784, 0.14, 'square', 0.08); tone(1046, 0.22, 'square', 0.08, 0.12); },
  finish() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.28, 'square', 0.08, i * 0.16)); },
  drift() { tone(300, 0.3, 'sawtooth', 0.04, 0, 520); },
};

export function toggleMute() {
  muted = !muted;
  if (engineGain && muted) engineGain.gain.value = 0;
  return muted;
}
export function isMuted() { return muted; }
