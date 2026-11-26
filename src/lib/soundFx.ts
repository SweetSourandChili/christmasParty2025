const SOUND_KEY = "kiki26_sound";

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(SOUND_KEY) !== "off";
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
}

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined" || !isSoundEnabled()) return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    return AudioCtx ? new AudioCtx() : null;
  } catch {
    return null;
  }
}

/** Rubber ink stamp heavy thud */
export function playStampThud() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}

/** Short crisp thermal receipt tear sound */
export function playPaperRip() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const duration = 0.24;
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, sampleRate * duration, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = Math.sin((i / data.length) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * 0.35;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;

  const gain = ctx.createGain();
  gain.gain.value = 0.22;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

/** Crisp tactile tick for bets / pins */
export function playCoinTick() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

/** Synthesized universe-shift transition cue */
export function playThemeShift(themeId: string) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const playNote = (
    freqStart: number,
    freqEnd: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    peakGain: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now + startOffset);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freqEnd),
      now + startOffset + duration
    );
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.linearRampToValueAtTime(peakGain, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.01);
  };

  if (themeId === "pixel" || themeId === "arcade") {
    playNote(440, 440, 0, 0.065, "square", 0.08);
    playNote(587.33, 587.33, 0.06, 0.065, "square", 0.08);
    playNote(880, 880, 0.12, 0.1, "square", 0.09);
    return;
  }

  if (themeId === "matrix" || themeId === "cyberpunk") {
    playNote(920, 1280, 0, 0.07, "sawtooth", 0.06);
    playNote(1380, 1760, 0.06, 0.09, "sine", 0.08);
    return;
  }

  if (
    themeId === "doomsday" ||
    themeId === "dune" ||
    themeId === "lotr" ||
    themeId === "gotham" ||
    themeId === "stranger"
  ) {
    playNote(150, 240, 0, 0.16, "triangle", 0.18);
    playNote(240, 95, 0.12, 0.18, "sine", 0.14);
    return;
  }

  playNote(520, 780, 0, 0.14, "sine", 0.1);
}
