import test from "node:test";
import assert from "node:assert/strict";
import prisma from "../../src/lib/prisma";
import { WHEEL_SEGMENTS } from "../../src/lib/casinoEngine";
import {
  advanceBlackjackToDealerReveal,
  advanceCasinoState,
  canUserClaimBailout,
  parseCasinoState,
  serializeCasinoRound,
  settleCasinoRoundIfReady,
  startLobbyRoundNow,
} from "../../src/lib/casinoServer";

test("canUserClaimBailout enforces < 10 KP and daily Istanbul limit", () => {
  assert.equal(canUserClaimBailout({ kikiPoints: 10, lastBailoutAt: null }), false);
  assert.equal(canUserClaimBailout({ kikiPoints: 9, lastBailoutAt: null }), true);
  assert.equal(canUserClaimBailout({ kikiPoints: 0, lastBailoutAt: new Date() }), false);
  const yesterday = new Date(Date.now() - 48 * 60 * 60 * 1000);
  assert.equal(canUserClaimBailout({ kikiPoints: 5, lastBailoutAt: yesterday }), true);
});

test("CasinoServer runs full Roulette, Wheel, and Blackjack lifecycles cleanly without leaking DB rows", async (t) => {
  const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
  const isLocalDb =
    dbUrl.includes("localhost") ||
    dbUrl.includes("127.0.0.1") ||
    process.env.ALLOW_LOCAL_DB_TESTS === "1";

  if (!isLocalDb) {
    t.skip(
      "Skipped: integration test never runs against production MongoDB; set TEST_DATABASE_URL (localhost) or ALLOW_LOCAL_DB_TESTS=1 to run locally."
    );
    return;
  }

  const admin = await prisma.user.findFirst({
    where: { isAdmin: true },
    select: { id: true, kikiPoints: true },
  });
  assert.ok(admin, "Admin user must exist for integration tests");

  const tempRoundIds: string[] = [];

  try {
    // 1. ROULETTE LIFECYCLE + DOUBLE-SETTLEMENT LOCK
    const roulette = await prisma.casinoRound.create({
      data: {
        gameType: "ROULETTE",
        status: "LOBBY",
        createdById: admin.id,
        lobbyEndsAt: new Date(Date.now() + 60000),
        graceEndsAt: new Date(Date.now() + 120000),
        entries: {
          create: {
            userId: admin.id,
            betAmount: 100,
            betJson: JSON.stringify({ chips: [{ kind: "RED", amount: 100 }] }),
            isReady: false,
          },
        },
      },
    });
    tempRoundIds.push(roulette.id);

    const rStarted = await startLobbyRoundNow(roulette.id);
    assert.ok(rStarted && rStarted.status === "SPINNING");
    const rState = parseCasinoState(rStarted.stateJson);
    assert.ok(
      typeof rState.winningNumber === "number" &&
        rState.winningNumber >= 0 &&
        rState.winningNumber <= 36
    );

    await settleCasinoRoundIfReady(roulette.id);
    const bal1 = await prisma.user.findUnique({
      where: { id: admin.id },
      select: { kikiPoints: true },
    });
    await settleCasinoRoundIfReady(roulette.id);
    const bal2 = await prisma.user.findUnique({
      where: { id: admin.id },
      select: { kikiPoints: true },
    });
    assert.equal(bal1?.kikiPoints, bal2?.kikiPoints);

    // 2. WHEEL LIFECYCLE
    const wheel = await prisma.casinoRound.create({
      data: {
        gameType: "WHEEL",
        status: "LOBBY",
        createdById: admin.id,
        lobbyEndsAt: new Date(Date.now() + 60000),
        graceEndsAt: new Date(Date.now() + 120000),
        entries: {
          create: {
            userId: admin.id,
            betAmount: 50,
            betJson: JSON.stringify({ chips: [{ target: "1X", amount: 50 }] }),
            isReady: false,
          },
        },
      },
    });
    tempRoundIds.push(wheel.id);

    const wStarted = await startLobbyRoundNow(wheel.id);
    assert.ok(wStarted && wStarted.status === "SPINNING");
    const wState = parseCasinoState(wStarted.stateJson);
    assert.ok(
      typeof wState.winningIndex === "number" &&
        wState.winningIndex >= 0 &&
        wState.winningIndex < WHEEL_SEGMENTS.length
    );

    const wSettled = await settleCasinoRoundIfReady(wheel.id);
    assert.equal(wSettled?.status, "RESULT");
    assert.equal(wSettled?.payoutsSettled, true);

    // 3. INTERACTIVE BLACKJACK LIFECYCLE (Hole card hidden during PLAYING -> revealed at SPINNING -> RESULT)
    const bj = await prisma.casinoRound.create({
      data: {
        gameType: "BLACKJACK",
        status: "LOBBY",
        createdById: admin.id,
        lobbyEndsAt: new Date(Date.now() + 60000),
        graceEndsAt: new Date(Date.now() + 120000),
        entries: {
          create: {
            userId: admin.id,
            betAmount: 100,
            betJson: JSON.stringify({ amount: 100 }),
            isReady: false,
            handStatus: "ACTIVE",
          },
        },
      },
    });
    tempRoundIds.push(bj.id);

    const bjStarted = await startLobbyRoundNow(bj.id);
    assert.ok(bjStarted);
    const serializedPlaying = serializeCasinoRound(bjStarted);
    assert.equal(serializedPlaying.dealerCards?.length, 2);
    if (bjStarted.status === "PLAYING") {
      // Polling while player is ACTIVE must keep dealer hole card hidden & status PLAYING
      const polled = await advanceCasinoState();
      assert.equal(polled.activeRound?.id, bj.id);
      assert.equal(polled.activeRound?.status, "PLAYING");
      assert.equal(polled.activeRound?.dealerHoleHidden, true);

      assert.equal(serializedPlaying.dealerHoleHidden, true);
      assert.equal(serializedPlaying.dealerCards?.[1].rank, "?");

      const revealed = await advanceBlackjackToDealerReveal(bj.id);
      assert.equal(revealed?.status, "SPINNING");
      const serializedRevealed = serializeCasinoRound(revealed!);
      assert.equal(serializedRevealed.dealerHoleHidden, false);
      assert.notEqual(serializedRevealed.dealerCards?.[1].rank, "?");
    }

    const bjSettled = await settleCasinoRoundIfReady(bj.id);
    assert.equal(bjSettled?.status, "RESULT");
  } finally {
    for (const id of tempRoundIds) {
      await prisma.casinoRound.delete({ where: { id } }).catch(() => {});
    }
    await prisma.user.update({
      where: { id: admin.id },
      data: { kikiPoints: admin.kikiPoints },
    });
    await prisma.$disconnect();
  }
});
