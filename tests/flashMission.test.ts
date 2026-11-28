import test from "node:test";
import assert from "node:assert/strict";
import {
  FLASH_MISSION_PRESETS,
  evaluateFlashMissionState,
} from "../src/lib/flashMission";

test("FLASH_MISSION_PRESETS provide valid ready-to-launch shared missions", () => {
  assert.ok(FLASH_MISSION_PRESETS.length >= 4);
  for (const p of FLASH_MISSION_PRESETS) {
    assert.ok(p.title.length > 3);
    assert.ok(p.description.length > 10);
    assert.ok(p.rewardPoints >= 50);
    assert.ok(p.maxWinners >= 1);
    assert.ok(p.durationMinutes >= 5);
  }
});

test("evaluateFlashMissionState computes ACTIVE, FULL, EXPIRED, and CLOSED transitions", () => {
  const baseTime = 1_700_000_000_000;
  const endsAt = new Date(baseTime + 95_000).toISOString();

  const active = evaluateFlashMissionState(
    {
      isActive: true,
      endsAt,
      maxWinners: 3,
      claims: [
        {
          id: "c1",
          userId: "u1",
          userName: "Efe",
          avatarUrl: null,
          proofNote: null,
          pointsAwarded: 150,
          createdAt: new Date(baseTime).toISOString(),
        },
      ],
    },
    baseTime
  );
  assert.equal(active.status, "ACTIVE");
  assert.equal(active.isClaimable, true);
  assert.equal(active.spotsLeft, 2);
  assert.equal(active.remainingLabel, "01:35");

  const full = evaluateFlashMissionState(
    {
      isActive: true,
      endsAt,
      maxWinners: 2,
      claims: [
        {
          id: "c1",
          userId: "u1",
          userName: "Efe",
          avatarUrl: null,
          proofNote: null,
          pointsAwarded: 150,
          createdAt: new Date(baseTime).toISOString(),
        },
        {
          id: "c2",
          userId: "u2",
          userName: "Selin",
          avatarUrl: null,
          proofNote: null,
          pointsAwarded: 150,
          createdAt: new Date(baseTime + 1000).toISOString(),
        },
      ],
    },
    baseTime + 5000
  );
  assert.equal(full.status, "FULL");
  assert.equal(full.isClaimable, false);
  assert.equal(full.spotsLeft, 0);

  const expired = evaluateFlashMissionState(
    { isActive: true, endsAt, maxWinners: 3, claims: [] },
    baseTime + 120_000
  );
  assert.equal(expired.status, "EXPIRED");
  assert.equal(expired.isClaimable, false);
  assert.equal(expired.remainingLabel, "00:00");

  const closed = evaluateFlashMissionState(
    { isActive: false, endsAt, maxWinners: 3, claims: [] },
    baseTime
  );
  assert.equal(closed.status, "CLOSED");
  assert.equal(closed.isClaimable, false);
});
