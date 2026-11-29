import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NOT_ARCHIVED_2025_WHERE } from "@/lib/activeUsers2026";
import { parseCasinoLimits } from "@/lib/casinoEngine";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { computeUserPointsBreakdown } from "@/lib/pointsLedger";
import { logAction } from "@/lib/serverLogger";

async function loadUsersForPointsAudit(userId?: string) {
  return prisma.user.findMany({
    where: userId
      ? { id: userId }
      : NOT_ARCHIVED_2025_WHERE,
    select: {
      id: true,
      name: true,
      email: true,
      isAdmin: true,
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
    orderBy: { kikiPoints: "desc" },
  });
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const [rawUsers, settings] = await Promise.all([
      loadUsersForPointsAudit(),
      getOrCreateEditionSettings(),
    ]);

    const users = rawUsers.map((u) => {
      const breakdown = computeUserPointsBreakdown({
        currentPoints: u.kikiPoints,
        missionsAssigned: u.missionsAssigned,
        missionsBusted: u.missionsBusted,
        flashMissionClaims: u.flashMissionClaims,
        boardNotes: u.boardNotes,
        predictionBets: u.predictionBets,
        casinoEntries: u.casinoEntries,
      });
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        isAdmin: u.isAdmin,
        kikiPoints: u.kikiPoints,
        ...breakdown,
      };
    });

    return NextResponse.json({
      users,
      casinoLimits: parseCasinoLimits(settings.casinoLimitsJson),
    });
  } catch (error) {
    console.error("GET admin points audit error:", error);
    return NextResponse.json(
      { error: "KP denetim verileri yüklenemedi" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "set") {
      const userId = String(body.userId || "").trim();
      const targetPoints = Math.max(0, Math.floor(Number(body.kikiPoints)));
      if (!userId || !Number.isFinite(targetPoints)) {
        return NextResponse.json(
          { error: "Geçerli kullanıcı ve KP değeri gerekli" },
          { status: 400 }
        );
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: { kikiPoints: targetPoints },
        select: { id: true, name: true, kikiPoints: true },
      });

      await logAction(
        session.user.id,
        "ADMIN_SET_KP",
        `${updated.name} -> ${updated.kikiPoints} KP`
      );

      return NextResponse.json({ ok: true, user: updated });
    }

    if (action === "reset_user_casino") {
      const userId = String(body.userId || "").trim();
      if (!userId) {
        return NextResponse.json({ error: "userId gerekli" }, { status: 400 });
      }
      const [user] = await loadUsersForPointsAudit(userId);
      if (!user) {
        return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
      }
      const breakdown = computeUserPointsBreakdown({
        currentPoints: user.kikiPoints,
        missionsAssigned: user.missionsAssigned,
        missionsBusted: user.missionsBusted,
        flashMissionClaims: user.flashMissionClaims,
        boardNotes: user.boardNotes,
        predictionBets: user.predictionBets,
        casinoEntries: user.casinoEntries,
      });

      const updated = await prisma.user.update({
        where: { id: user.id },
        data: {
          kikiPoints: breakdown.expectedWithoutCasino,
          lastBailoutAt: null,
        },
        select: { id: true, name: true, kikiPoints: true },
      });

      await logAction(
        session.user.id,
        "ADMIN_RESET_USER_CASINO_KP",
        `${updated.name}: ${user.kikiPoints} -> ${updated.kikiPoints} KP`
      );

      return NextResponse.json({ ok: true, user: updated });
    }

    if (action === "reset_all_casino") {
      const users = await loadUsersForPointsAudit();
      let updatedCount = 0;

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
          updatedCount += 1;
        }
      }

      await logAction(
        session.user.id,
        "ADMIN_RESET_ALL_CASINO_KP",
        `${updatedCount} hesapta kumar bakiyesi sıfırlandı`
      );

      return NextResponse.json({ ok: true, updatedCount });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("POST admin points audit error:", error);
    return NextResponse.json(
      { error: "KP güncellenemedi" },
      { status: 500 }
    );
  }
}
