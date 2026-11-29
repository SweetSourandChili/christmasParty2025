import test from "node:test";
import assert from "node:assert/strict";
import { computeUserPointsBreakdown } from "../src/lib/pointsLedger";

test("computeUserPointsBreakdown separates casino net from missions, flash claims, board bonus, and predictions", () => {
  const now = new Date("2026-12-31T21:00:00Z");
  const res = computeUserPointsBreakdown({
    currentPoints: 2080,
    missionsAssigned: [
      {
        id: "m1",
        status: "COMPLETED",
        pointsAwarded: 140,
        createdAt: now,
        template: { title: "Duvara İlk Kare" },
      },
    ],
    missionsBusted: [],
    flashMissionClaims: [
      {
        id: "f1",
        pointsAwarded: 150,
        createdAt: now,
        mission: { title: "2026 Pozu" },
      },
    ],
    boardNotes: [{ id: "b1", createdAt: now }],
    predictionBets: [
      {
        id: "p1",
        amount: 200,
        payout: 0,
        createdAt: now,
        market: { question: "İlk kim gelir?", status: "OPEN" },
      },
    ],
    casinoEntries: [
      {
        id: "c1",
        betAmount: 100,
        payout: 1060,
        netDelta: 960,
        createdAt: now,
        round: { gameType: "WHEEL", status: "FINISHED", payoutsSettled: true },
      },
    ],
  });

  // 1000 + 140 + 150 + 30 - 200 = 1120 KP without casino
  assert.equal(res.baseStart, 1000);
  assert.equal(res.missionsNet, 140);
  assert.equal(res.flashMissionsTotal, 150);
  assert.equal(res.boardBonus, 30);
  assert.equal(res.predictionsNet, -200);
  assert.equal(res.casinoNet, 960);
  assert.equal(res.expectedWithoutCasino, 1120);
  assert.equal(res.adjustmentDiff, 0);
  assert.equal(res.recentLedger.length, 5);
});
