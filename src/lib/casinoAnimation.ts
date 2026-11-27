import { ROULETTE_WHEEL_ORDER, WHEEL_SEGMENTS } from "./casinoEngine";

export function clamp01(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(1, t));
}

export function easeOutQuint(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 5);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export interface RouletteFrame {
  wheelDeg: number;
  ballDeg: number;
  ballRadiusFactor: number; // ~0.43 (track) -> ~0.325 (pocket) on SVG viewBox 340
  settled: boolean;
  tickStep: number;
}

/**
 * Pure frame calculator for European Roulette 60fps physics:
 * - Wheel spins clockwise 4 full rotations minus the pocket's angular offset
 *   so `winningNumber` lands cleanly at 12 o'clock at progress = 1.
 * - Ivory ball orbits counter-clockwise 8 full rotations and drops into the pocket
 *   with a realistic radial bounce between t=0.62 and t=0.86.
 */
export function computeRouletteFrame(
  progress01: number,
  winningNumber: number
): RouletteFrame {
  const t = clamp01(progress01);
  const idx = ROULETTE_WHEEL_ORDER.indexOf(
    winningNumber as (typeof ROULETTE_WHEEL_ORDER)[number]
  );
  const safeIdx = idx >= 0 ? idx : 0;
  const pocketAngle = safeIdx * (360 / 37);

  const finalWheelDeg = 360 * 4 - pocketAngle;
  const wheelEase = easeOutQuint(t);
  const wheelDeg = finalWheelDeg * wheelEase;

  // Counter-clockwise orbit converging on top slot (mod 360 == 0 at t == 1)
  const ballEase = easeOutCubic(Math.min(1, t / 0.94));
  const ballDeg = -360 * 8 * ballEase;

  // Track radius factor (~43.5% of component width on rim -> ~32.8% inside pocket)
  const trackR = 0.435;
  const pocketR = 0.328;
  let ballRadiusFactor = trackR;

  if (t >= 0.62) {
    const dropT = clamp01((t - 0.62) / 0.24);
    const dropEase = easeOutCubic(dropT);
    const baseR = trackR - (trackR - pocketR) * dropEase;
    // Slight damped metallic pocket bounce
    const bounce =
      t < 0.9 ? Math.abs(Math.sin(dropT * Math.PI * 3)) * 0.018 * (1 - dropT) : 0;
    ballRadiusFactor = baseR + bounce;
  }

  const relativeTravelDeg = Math.abs(wheelDeg - ballDeg);
  const tickStep = Math.floor(relativeTravelDeg / (360 / 37));

  return {
    wheelDeg,
    ballDeg,
    ballRadiusFactor,
    settled: t >= 0.96,
    tickStep,
  };
}

export interface WheelFrame {
  wheelDeg: number;
  flapperAngleDeg: number;
  settled: boolean;
  pegIndex: number;
}

/**
 * Pure frame calculator for the 36-wedge Festive New Year Wheel:
 * - Rotates 6 full turns minus `winningIndex * 10deg` so wedge sits dead-center under top pointer.
 * - Top golden flapper physically flicks backward on every 10-degree peg crossing proportional to speed.
 */
export function computeWheelFrame(
  progress01: number,
  winningIndex: number
): WheelFrame {
  const t = clamp01(progress01);
  const safeIdx =
    ((Math.floor(winningIndex) % WHEEL_SEGMENTS.length) + WHEEL_SEGMENTS.length) %
    WHEEL_SEGMENTS.length;
  const wedgeSpan = 360 / WHEEL_SEGMENTS.length; // 10 deg
  const finalDeg = 360 * 6 - safeIdx * wedgeSpan;

  const eased = easeOutQuint(t);
  const wheelDeg = finalDeg * eased;

  const pegIndex = Math.floor(wheelDeg / wedgeSpan);
  const phaseInWedge = (wheelDeg % wedgeSpan) / wedgeSpan; // 0..1 between pegs
  const speedRatio = 1 - t;
  const flapperAngleDeg =
    t >= 0.98
      ? 0
      : -Math.sin(Math.min(1, phaseInWedge) * Math.PI) *
        (10 + 18 * speedRatio);

  return {
    wheelDeg,
    flapperAngleDeg,
    settled: t >= 0.96,
    pegIndex,
  };
}
