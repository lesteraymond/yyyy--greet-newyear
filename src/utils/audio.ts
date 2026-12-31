let audioCtx: AudioContext | null = null;
let melodyTimer: ReturnType<typeof setTimeout> | null = null;
let melodyIndex = 0;

export function unlockAudio(): AudioContext | null {
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  freq: number,
  duration = 0.28,
  volume = 0.06,
  delay = 0,
  type: OscillatorType = 'sine'
): void {
  const ctx = unlockAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playOpenChime(): void {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    playTone(f, 0.36, 0.055, i * 0.075, 'triangle');
  });
}

export function playCloseChime(): void {
  [783.99, 659.25, 523.25].forEach((f, i) => {
    playTone(f, 0.26, 0.04, i * 0.065, 'sine');
  });
}

export function playFireworkPop(): void {
  const ctx = unlockAudio();
  if (!ctx) return;
  const duration = 0.22;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(980, ctx.currentTime);
  filter.Q.setValueAtTime(0.9, ctx.currentTime);

  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);

  playTone(1046.5, 0.18, 0.04, 0.02, 'triangle');
  playTone(1318.5, 0.22, 0.035, 0.06, 'sine');
}

const MELODY: ReadonlyArray<readonly [number, number]> = [
  [293.66, 1], [392.0, 1.5], [392.0, 0.5], [392.0, 1], [493.88, 1],
  [440.0, 1.5], [392.0, 0.5], [440.0, 1], [493.88, 1],
  [392.0, 1.5], [392.0, 0.5], [493.88, 1], [587.33, 1], [659.25, 2],
  [659.25, 1], [587.33, 1.5], [493.88, 0.5], [493.88, 1], [392.0, 1],
  [440.0, 1.5], [392.0, 0.5], [440.0, 1], [493.88, 1],
  [392.0, 1.5], [329.63, 0.5], [329.63, 1], [293.66, 1], [392.0, 2],
];

export function startMelody(isStillOpen: () => boolean): void {
  stopMelody();
  melodyIndex = 0;
  const step = () => {
    if (!isStillOpen()) return;
    const note = MELODY[melodyIndex];
    if (!note) return;
    const [freq, beats] = note;
    const ms = beats * 420;
    playTone(freq, (ms / 1000) * 1.15, 0.04, 0, 'sine');
    melodyIndex = (melodyIndex + 1) % MELODY.length;
    melodyTimer = setTimeout(step, ms);
  };
  melodyTimer = setTimeout(step, 450);
}

export function stopMelody(): void {
  if (melodyTimer !== null) {
    clearTimeout(melodyTimer);
    melodyTimer = null;
  }
}
