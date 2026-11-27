import test from "node:test";
import assert from "node:assert/strict";
import {
  NEW_YEAR_FORTUNES_2027,
  getFortuneById,
  pickRandomFortune,
} from "../src/lib/newYearFortunes";

test("NEW_YEAR_FORTUNES_2027 contains 36 unique complete bilingual keepsakes", () => {
  assert.equal(NEW_YEAR_FORTUNES_2027.length, 36);
  const ids = new Set<string>();
  for (const f of NEW_YEAR_FORTUNES_2027) {
    assert.ok(!ids.has(f.id), `Duplicate fortune id ${f.id}`);
    ids.add(f.id);
    assert.ok(f.titleTr.length > 0 && f.titleEn.length > 0);
    assert.ok(f.messageTr.length > 15 && f.messageEn.length > 15);
    assert.ok(f.symbol.length > 0 && f.accent.startsWith("#"));
  }
  assert.equal(getFortuneById("f01")?.id, "f01");
  assert.equal(getFortuneById("missing"), null);
});

test("pickRandomFortune strictly excludes previous fortune and prioritizes unused ones", () => {
  const allExceptOne = NEW_YEAR_FORTUNES_2027.slice(0, 35).map((f) => f.id);
  const lastRemaining = NEW_YEAR_FORTUNES_2027[35].id;

  const pickedUnused = pickRandomFortune({
    usedIds: allExceptOne,
    rng: () => 0,
  });
  assert.equal(pickedUnused.id, lastRemaining);

  // Reroll excluding current ID guarantees a different card
  const rerolled = pickRandomFortune({
    excludeIds: ["f01"],
    rng: () => 0,
  });
  assert.notEqual(rerolled.id, "f01");
});
