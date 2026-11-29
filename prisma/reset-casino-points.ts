import { PrismaClient } from "@prisma/client";
import { DEFAULT_CASINO_LIMITS } from "../src/lib/casinoEngine";
import { computeUserPointsBreakdown } from "../src/lib/pointsLedger";

const prisma = new PrismaClient();

async function main() {
  console.log("Resetting casino KP gains/losses (preserving mission, flash & prediction earnings)...");

  const settings = await prisma.edition2026Settings.findFirst();
  if (settings) {
    await prisma.edition2026Settings.update({
      where: { id: settings.id },
      data: { casinoLimitsJson: JSON.stringify(DEFAULT_CASINO_LIMITS) },
    });
    console.log("Updated default casino limits (10-100 KP per game).");
  }

  const users = await prisma.user.findMany({
    where: { archived2025: { not: true } },
    select: {
      id: true,
      name: true,
      kikiPoints: true,
      lastBailoutAt: true,
      missionsAssigned: {
        select: {
          id: true,
          status: true,
          pointsAwarded: true,
          createdAt: true,
          template: { select: { title: true } },
        },
      },
      missionsBusted: {
        select: {
          id: true,
          createdAt: true,
          template: { select: { title: true } },
          user: { select: { name: true } },
        },
      },
      flashMissionClaims: {
        select: {
          id: true,
          pointsAwarded: true,
          createdAt: true,
          mission: { select: { title: true } },
        },
      },
      boardNotes: {
        select: { id: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      },
      predictionBets: {
        select: {
          id: true,
          amount: true,
          payout: true,
          createdAt: true,
          market: { select: { question: true, status: true } },
        },
      },
      casinoEntries: {
        select: {
          id: true,
          betAmount: true,
          payout: true,
          netDelta: true,
          createdAt: true,
          round: {
            select: { gameType: true, status: true, payoutsSettled: true },
          },
        },
      },
    },
  });

  for (const u of users) {
    const breakdown = computeUserPointsBreakdown({
      currentPoints: u.kikiPoints,
      missionsAssigned: u.missionsAssigned,
      missionsBusted: u.missionsBusted,
      flashMissionClaims: u.flashMissionClaims,
      boardNotes: u.boardNotes,
      predictionBets: u.predictionBets,
      casinoEntries: u.casinoEntries,
    });

    if (
      u.kikiPoints !== breakdown.expectedWithoutCasino ||
      u.lastBailoutAt !== null
    ) {
      await prisma.user.update({
        where: { id: u.id },
        data: {
          kikiPoints: breakdown.expectedWithoutCasino,
          lastBailoutAt: null,
        },
      });
      console.log(
        `Updated ${u.name}: ${u.kikiPoints} KP -> ${breakdown.expectedWithoutCasino} KP (missions=${breakdown.missionsNet}, flash=${breakdown.flashMissionsTotal}, board=${breakdown.boardBonus}, pred=${breakdown.predictionsNet}, stripped casinoNet=${breakdown.casinoNet})`
      );
    } else {
      console.log(`Unchanged ${u.name}: ${u.kikiPoints} KP`);
    }
  }
}

main()
  .catch((err) => {
    console.error("Reset failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
