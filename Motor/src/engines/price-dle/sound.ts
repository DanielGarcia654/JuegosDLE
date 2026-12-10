// Efectos retro sintetizados con Web Audio API (0 KB de archivos de audio)
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'square',
  gainValue = 0.06,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playRegisterBeep(enabled: boolean) {
  if (!enabled) return;
  playTone(980, 0.07, 'square', 0.045, 0);
}

export function playCashRegisterWin(enabled: boolean) {
  if (!enabled) return;
  playTone(784, 0.08, 'square', 0.05, 0);
  playTone(1046, 0.08, 'square', 0.05, 0.07);
  playTone(1318, 0.16, 'triangle', 0.07, 0.14);
}

export function playCloseBeep(enabled: boolean) {
  if (!enabled) return;
  playTone(587, 0.08, 'triangle', 0.05, 0);
  playTone(740, 0.09, 'triangle', 0.05, 0.07);
}

export function playMissBeep(enabled: boolean) {
  if (!enabled) return;
  playTone(280, 0.11, 'sawtooth', 0.035, 0);
  playTone(220, 0.14, 'sawtooth', 0.035, 0.09);
}
