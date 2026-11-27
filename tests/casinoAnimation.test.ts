import test from "node:test";
import assert from "node:assert/strict";
import {
  ROULETTE_WHEEL_ORDER,
  WHEEL_SEGMENTS,
} from "../src/lib/casinoEngine";
import {
  computeRouletteFrame,
  computeWheelFrame,
  easeOutQuint,
} from "../src/lib/casinoAnimation";

function normalizeMod360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

test("easeOutQuint starts at 0, increases monotonically, and lands at 1", () => {
  assert.equal(easeOutQuint(-0.5), 0);
  assert.equal(easeOutQuint(0), 0);
  assert.equal(easeOutQuint(1), 1);
  assert.equal(easeOutQuint(1.5), 1);

  let prev = 0;
  for (let p = 0.05; p <= 1; p += 0.05) {
    const val = easeOutQuint(p);
    assert.ok(val >= prev, `Expected monotonic ease at p=${p}`);
    prev = val;
  }
});

test("computeRouletteFrame aligns every pocket (0..36) cleanly under top slot at progress=1", () => {
  const step = 360 / 37;
  for (let num = 0; num <= 36; num++) {
    const fEnd = computeRouletteFrame(1, num);
    const pocketIdx = ROULETTE_WHEEL_ORDER.indexOf(
      num as (typeof ROULETTE_WHEEL_ORDER)[number]
    );
    const pocketAngleAfterRotate = normalizeMod360(
      pocketIdx * step + fEnd.wheelDeg
    );
    const distFromTop = Math.min(
      pocketAngleAfterRotate,
      360 - pocketAngleAfterRotate
    );
    assert.ok(
      distFromTop < 0.001,
      `Number ${num} misaligned by ${distFromTop}deg`
    );
    assert.equal(normalizeMod360(fEnd.ballDeg), 0);
    assert.equal(fEnd.settled, true);
  }

  const fStart = computeRouletteFrame(0, 17);
  const fMid = computeRouletteFrame(0.7, 17);
  assert.equal(fStart.settled, false);
  assert.ok(fStart.ballRadiusFactor > fMid.ballRadiusFactor);
  assert.ok(fMid.tickStep > fStart.tickStep);
});

test("computeWheelFrame aligns all 36 wedges under top flapper at progress=1 and resets flapper", () => {
  const wedgeSpan = 360 / WHEEL_SEGMENTS.length; // 10 deg
  for (let idx = 0; idx < WHEEL_SEGMENTS.length; idx++) {
    const end = computeWheelFrame(1, idx);
    const wedgeCenterAfterRotate = normalizeMod360(
      idx * wedgeSpan + end.wheelDeg
    );
    const distFromTop = Math.min(
      wedgeCenterAfterRotate,
      360 - wedgeCenterAfterRotate
    );
    assert.ok(distFromTop < 0.001, `Wedge ${idx} off by ${distFromTop}`);
    assert.equal(end.flapperAngleDeg, 0);
    assert.equal(end.settled, true);
  }

  const moving = computeWheelFrame(0.35, 12);
  assert.equal(moving.settled, false);
  assert.ok(moving.flapperAngleDeg <= 0);
  assert.ok(moving.pegIndex > 0);
});
