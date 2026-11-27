import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ODDS,
  MIN_ODDS,
  calculateResolvedPredictionPayout,
  computePredictionMarketOdds,
  previewBetImpact,
} from "../src/lib/predictionOdds";

test("computePredictionMarketOdds starts balanced and drops favorite odds as pool concentrates", () => {
  const options = [
    { id: "a", label: "Seçenek A" },
    { id: "b", label: "Seçenek B" },
  ];

  // Empty market -> balanced symmetric odds (2.0x each)
  const initial = computePredictionMarketOdds(options, []);
  assert.equal(initial[0].multiplier, 2);
  assert.equal(initial[1].multiplier, 2);

  // Heavy bets on A -> A's multiplier falls below 2.0 while B's rises above 2.0
  const skewed = computePredictionMarketOdds(options, [
    { optionId: "a", amount: 500 },
    { optionId: "a", amount: 300 },
    { optionId: "b", amount: 50 },
  ]);
  assert.ok(skewed[0].multiplier < 1.5, `Expected A odds < 1.5, got ${skewed[0].multiplier}`);
  assert.ok(skewed[1].multiplier > 3.0, `Expected B odds > 3.0, got ${skewed[1].multiplier}`);
  assert.ok(skewed[0].pct > skewed[1].pct);
});

test("computePredictionMarketOdds enforces MIN_ODDS and MAX_ODDS bounds", () => {
  const options = [
    { id: "fav", label: "Favori" },
    { id: "dog", label: "Sürpriz" },
  ];
  const extreme = computePredictionMarketOdds(options, [
    { optionId: "fav", amount: 50000 },
  ]);
  assert.equal(extreme[0].multiplier, MIN_ODDS);
  assert.equal(extreme[1].multiplier, MAX_ODDS);
});

test("previewBetImpact reflects progressive odds drop after user's hypothetical bet", () => {
  const options = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ];
  const bets = [
    { optionId: "a", amount: 100 },
    { optionId: "b", amount: 100 },
  ];

  const small = previewBetImpact(options, bets, "a", 50);
  const large = previewBetImpact(options, bets, "a", 500);
  assert.equal(small.beforeMultiplier, 2);
  assert.ok(small.afterMultiplier < small.beforeMultiplier);
  assert.ok(large.afterMultiplier < small.afterMultiplier);
  assert.equal(large.estimatedPayout, Math.round(500 * large.afterMultiplier));

  assert.equal(calculateResolvedPredictionPayout(100, 2.45), 245);
  assert.equal(calculateResolvedPredictionPayout(100, 0.8), 100);
});
