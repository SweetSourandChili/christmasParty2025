import test from "node:test";
import assert from "node:assert/strict";
import { buildShoe } from "../src/lib/casinoDeck";
import {
  ROULETTE_WHEEL_ORDER,
  WHEEL_SEGMENTS,
  WHEEL_SEGMENT_STYLE,
  calculateBlackjackPayout,
  calculateRoulettePayout,
  calculateWheelPayout,
  evaluateBlackjackHand,
  formatRouletteBetLabel,
  getRouletteColor,
  isBlackjackHandDone,
  mergeRouletteChips,
  mergeWheelChips,
  parseCasinoLimits,
  validateRouletteChips,
  validateWheelChips,
} from "../src/lib/casinoEngine";

test("European Roulette wheel layout contains 37 unique numbers 0..36 with accurate colors", () => {
  assert.equal(ROULETTE_WHEEL_ORDER.length, 37);
  const unique = new Set(ROULETTE_WHEEL_ORDER);
  assert.equal(unique.size, 37);
  for (let n = 0; n <= 36; n++) {
    assert.equal(unique.has(n as (typeof ROULETTE_WHEEL_ORDER)[number]), true);
  }
  assert.equal(getRouletteColor(0), "GREEN");
  assert.equal(getRouletteColor(19), "RED");
  assert.equal(getRouletteColor(17), "BLACK");
  assert.equal(getRouletteColor(32), "RED");
  assert.equal(getRouletteColor(26), "BLACK");
});

test("Roulette payout covers every bet kind and handles zero green correctly", () => {
  // 19 is RED, ODD, HIGH (19-36), DOZEN_2 (13-24)
  const hitAll = calculateRoulettePayout(
    [
      { kind: "RED", amount: 20 },
      { kind: "ODD", amount: 20 },
      { kind: "HIGH", amount: 20 },
      { kind: "DOZEN_2", amount: 30 },
      { kind: "STRAIGHT", num: 19, amount: 10 },
    ],
    19
  );
  assert.equal(hitAll.totalBet, 100);
  assert.equal(hitAll.payout, 40 + 40 + 40 + 90 + 360);
  assert.equal(hitAll.netDelta, 470);

  // Zero loses outside & dozen bets, pays 36x only on STRAIGHT 0
  const zeroMix = calculateRoulettePayout(
    [
      { kind: "RED", amount: 50 },
      { kind: "BLACK", amount: 50 },
      { kind: "EVEN", amount: 50 },
      { kind: "ODD", amount: 50 },
      { kind: "LOW", amount: 50 },
      { kind: "HIGH", amount: 50 },
      { kind: "DOZEN_1", amount: 50 },
      { kind: "STRAIGHT", num: 0, amount: 10 },
    ],
    0
  );
  assert.equal(zeroMix.totalBet, 360);
  assert.equal(zeroMix.payout, 360);
  assert.equal(zeroMix.netDelta, 0);

  // Low & Dozen 1 & Dozen 3
  const dozenCheck = calculateRoulettePayout(
    [
      { kind: "LOW", amount: 15 },
      { kind: "DOZEN_1", amount: 10 },
      { kind: "DOZEN_3", amount: 25 },
    ],
    30 // BLACK, EVEN, HIGH, DOZEN_3
  );
  assert.equal(dozenCheck.payout, 75);
});

test("Roulette validation, merging, and Turkish labels work safely", () => {
  assert.equal(validateRouletteChips([]), null);
  assert.equal(validateRouletteChips([{ kind: "STRAIGHT", num: 37, amount: 10 }]), null);
  assert.equal(validateRouletteChips([{ kind: "RED", amount: 0 }]), null);

  const valid = validateRouletteChips([
    { kind: "RED", amount: 25 },
    { kind: "STRAIGHT", num: 0, amount: 10 },
  ]);
  assert.ok(valid && valid.length === 2);

  const merged = mergeRouletteChips(valid!, [
    { kind: "RED", amount: 50 },
    { kind: "BLACK", amount: 10 },
  ]);
  assert.equal(merged.find((c) => c.kind === "RED")?.amount, 75);
  assert.equal(formatRouletteBetLabel({ kind: "STRAIGHT", num: 0, amount: 10 }), "Yeşil 0");
  assert.equal(formatRouletteBetLabel({ kind: "DOZEN_2", amount: 10 }), "13-24");
});

test("Festive Wheel has balanced 54 wedges with real casino RTP (<100%) and pays accurate multipliers", () => {
  assert.equal(WHEEL_SEGMENTS.length, 54);
  const counts: Record<string, number> = {};
  for (const seg of WHEEL_SEGMENTS) counts[seg] = (counts[seg] || 0) + 1;
  assert.deepEqual(counts, {
    "1X": 24,
    "2X": 15,
    "5X": 8,
    "10X": 4,
    "25X": 2,
    JACKPOT: 1,
  });

  // Anti-exploit check: every Wheel target has strictly < 93% expected return (true casino house edge)
  for (const [target, count] of Object.entries(counts)) {
    const grossMult =
      WHEEL_SEGMENT_STYLE[target as keyof typeof WHEEL_SEGMENT_STYLE].grossMultiplier;
    const rtp = (count * grossMult) / WHEEL_SEGMENTS.length;
    assert.ok(
      rtp > 0.75 && rtp < 0.93,
      `Expected casino RTP in (0.75, 0.93) for ${target}, got ${rtp}`
    );
  }

  // European Roulette single-zero house edge: every bet kind has RTP = 36/37 (~97.3%)
  let straightHits = 0;
  let redHits = 0;
  let dozenHits = 0;
  for (let n = 0; n <= 36; n++) {
    straightHits += calculateRoulettePayout([{ kind: "STRAIGHT", num: 17, amount: 1 }], n).payout;
    redHits += calculateRoulettePayout([{ kind: "RED", amount: 1 }], n).payout;
    dozenHits += calculateRoulettePayout([{ kind: "DOZEN_1", amount: 1 }], n).payout;
  }
  assert.equal(straightHits, 36);
  assert.equal(redHits, 36);
  assert.equal(dozenHits, 36);

  const win25 = calculateWheelPayout(
    [
      { target: "25X", amount: 20 },
      { target: "1X", amount: 50 },
    ],
    "25X"
  );
  assert.equal(win25.totalBet, 70);
  assert.equal(win25.payout, 20 * WHEEL_SEGMENT_STYLE["25X"].grossMultiplier);
  assert.equal(win25.payout, 500);
  assert.equal(win25.netDelta, 430);

  const parsedLimits = parseCasinoLimits(
    JSON.stringify({
      ROULETTE: { min: 5, max: 80 },
      BLACKJACK: { min: 50, max: 20 }, // max below min gets clamped to min
      WHEEL: { min: -5, max: 99999 },
    })
  );
  assert.deepEqual(parsedLimits, {
    ROULETTE: { min: 5, max: 80 },
    BLACKJACK: { min: 50, max: 50 },
    WHEEL: { min: 1, max: 5000 },
  });

  const winJackpot = calculateWheelPayout([{ target: "JACKPOT", amount: 10 }], "JACKPOT");
  assert.equal(winJackpot.payout, 500);

  assert.equal(validateWheelChips([{ target: "99X", amount: 10 }]), null);
  const mergedWheel = mergeWheelChips(
    [{ target: "10X", amount: 25 }],
    [{ target: "10X", amount: 25 }, { target: "2X", amount: 10 }]
  );
  assert.equal(mergedWheel.find((c) => c.target === "10X")?.amount, 50);
});

test("Blackjack 4-deck shoe, hand evaluation (soft/hard/aces/bust), and payouts work accurately", () => {
  const shoe = buildShoe(4);
  assert.equal(shoe.length, 208);

  const bj = evaluateBlackjackHand([
    { rank: "A", suit: "S" },
    { rank: "K", suit: "H" },
  ]);
  assert.deepEqual(bj, { total: 21, isSoft: true, isBust: false, isBlackjack: true });

  const softConverted = evaluateBlackjackHand([
    { rank: "A", suit: "S" },
    { rank: "A", suit: "D" },
    { rank: "9", suit: "C" },
    { rank: "K", suit: "H" },
  ]);
  assert.equal(softConverted.total, 21);
  assert.equal(softConverted.isSoft, false);
  assert.equal(softConverted.isBlackjack, false);

  const busted = evaluateBlackjackHand([
    { rank: "10", suit: "S" },
    { rank: "9", suit: "H" },
    { rank: "5", suit: "C" },
  ]);
  assert.equal(busted.total, 24);
  assert.equal(busted.isBust, true);

  // Player natural BJ vs dealer 20 -> 2.5x gross (3:2)
  const bjRes = calculateBlackjackPayout(
    100,
    [
      { rank: "A", suit: "S" },
      { rank: "J", suit: "H" },
    ],
    [
      { rank: "10", suit: "D" },
      { rank: "K", suit: "C" },
    ],
    "BLACKJACK"
  );
  assert.equal(bjRes.outcome, "BLACKJACK");
  assert.equal(bjRes.payout, 250);
  assert.equal(bjRes.netDelta, 150);

  // Double down push returns doubled bet
  const pushRes = calculateBlackjackPayout(
    200,
    [
      { rank: "10", suit: "S" },
      { rank: "9", suit: "H" },
    ],
    [
      { rank: "K", suit: "D" },
      { rank: "9", suit: "C" },
    ],
    "STAND"
  );
  assert.equal(pushRes.outcome, "PUSH");
  assert.equal(pushRes.payout, 200);
  assert.equal(pushRes.netDelta, 0);

  // Bust loses even if dealer also busts
  const bustRes = calculateBlackjackPayout(
    100,
    [
      { rank: "10", suit: "S" },
      { rank: "7", suit: "H" },
      { rank: "8", suit: "C" },
    ],
    [
      { rank: "10", suit: "D" },
      { rank: "6", suit: "S" },
      { rank: "10", suit: "C" },
    ],
    "BUST"
  );
  assert.equal(bustRes.outcome, "LOSE");
  assert.equal(bustRes.payout, 0);

  // Null / undefined / ACTIVE hands must NOT trigger premature dealer reveal
  assert.equal(isBlackjackHandDone(null), false);
  assert.equal(isBlackjackHandDone(undefined), false);
  assert.equal(isBlackjackHandDone("ACTIVE"), false);
  assert.equal(isBlackjackHandDone("STAND"), true);
  assert.equal(isBlackjackHandDone("BUST"), true);
  assert.equal(isBlackjackHandDone("BLACKJACK"), true);
});
