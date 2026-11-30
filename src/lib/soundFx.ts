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

  if (themeId === "gta6") {
    // Lush Vice City sunset synthwave triad progression
    playNote(349.23, 349.23, 0, 0.14, "sawtooth", 0.065);
    playNote(440.0, 440.0, 0.05, 0.16, "triangle", 0.09);
    playNote(523.25, 523.25, 0.1, 0.2, "triangle", 0.095);
    playNote(659.25, 659.25, 0.15, 0.26, "sine", 0.11);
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

/** Mechanical wheel peg tick */
export function playWheelTick() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1050, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.045);
}

/** Crisp playing card flick sound */
export function playCardFlip() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const duration = 0.09;
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = 1 - i / data.length;
    data[i] = (Math.random() * 2 - 1) * env * 0.25;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 1400;
  const gain = ctx.createGain();
  gain.gain.value = 0.22;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

/** Bright 3-note casino win chime */
export function playCasinoWin() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);
    gain.gain.setValueAtTime(0.001, now + idx * 0.08);
    gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.3);
  });
}

/** Crisp GTA Vice radio station static click + warm FM tone */
export function playGtaRadioClick() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.06;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.25;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g1 = ctx.createGain();
  g1.gain.value = 0.16;
  src.connect(g1);
  g1.connect(ctx.destination);
  src.start(now);

  const osc = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(520, now + 0.03);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.1);
  g2.gain.setValueAtTime(0.001, now + 0.03);
  g2.gain.linearRampToValueAtTime(0.14, now + 0.05);
  g2.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(g2);
  g2.connect(ctx.destination);
  osc.start(now + 0.03);
  osc.stop(now + 0.15);
}

/** Rising synth ping scaled to 1..5 Wanted Stars */
export function playGtaStarTick(stars: number) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const baseFreq = 440 + Math.max(0, Math.min(5, stars)) * 110;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = stars >= 4 ? "sawtooth" : "triangle";
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.09);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.14);
}

/** Iconic warm Vice / GTA Mission Passed 4-note fanfare */
export function playGtaMissionPassed() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chordNotes = [
    { f: 349.23, offset: 0, dur: 0.24 },
    { f: 440.0, offset: 0.09, dur: 0.26 },
    { f: 523.25, offset: 0.18, dur: 0.3 },
    { f: 698.46, offset: 0.28, dur: 0.45 },
  ];
  for (const n of chordNotes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(n.f, now + n.offset);
    gain.gain.setValueAtTime(0.001, now + n.offset);
    gain.gain.linearRampToValueAtTime(0.16, now + n.offset + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.offset + n.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + n.offset);
    osc.stop(now + n.offset + n.dur + 0.02);
  }
}
