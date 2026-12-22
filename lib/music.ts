let context: AudioContext | null = null;
let timer: number | null = null;
let step = 0;
let muted = false;

const MELODY = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 880, 784, 659, 587];
const BASS = [131, 131, 165, 165, 147, 147, 196, 196];

function beep(freq: number, when: number, duration: number, type: OscillatorType, gainValue: number) {
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(gainValue, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}

function tick() {
  if (!context || muted) return;
  const now = context.currentTime;
  beep(MELODY[step % MELODY.length], now, 0.16, "square", 0.045);
  if (step % 2 === 0) beep(BASS[Math.floor(step / 2) % BASS.length], now, 0.22, "triangle", 0.05);
  step += 1;
}

export function musicMuted() {
  return muted;
}

export function startMusic() {
  if (typeof window === "undefined") return;
  context ??= new AudioContext();
  void context.resume();
  if (timer !== null || muted) return;
  tick();
  timer = window.setInterval(tick, 180);
}

export function stopMusic() {
  if (timer !== null) window.clearInterval(timer);
  timer = null;
}

export function setMusicMuted(next: boolean) {
  muted = next;
  if (muted) stopMusic();
  else startMusic();
}
