import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";
import { PartyWaveStatus, syncPartyMissionWave } from "@/lib/missionWaveServer";

async function ensurePrepartyMissions(userId: string) {
  const activeCount = await prisma.missionAssignment.count({
    where: {
      userId,
      status: "ACTIVE",
      template: { phase: "PREPARTY" },
    },
  });

  if (activeCount >= 2) return;

  const existingTemplateIds = (
    await prisma.missionAssignment.findMany({
      where: { userId },
      select: { templateId: true },
    })
  ).map((a) => a.templateId);

  const candidates = await prisma.missionTemplate.findMany({
    where: {
      phase: "PREPARTY",
      isApproved: true,
      id: { notIn: existingTemplateIds },
    },
  });

  if (candidates.length === 0) return;

  const otherUsers = await prisma.user.findMany({
    where: {
      AND: [ACTIVE_GUEST_2026_WHERE, { id: { not: userId } }],
    },
    select: { id: true },
  });

  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  const needed = 2 - activeCount;

  for (const tpl of shuffled.slice(0, needed)) {
    const target =
      tpl.needsTarget && otherUsers.length > 0
        ? otherUsers[Math.floor(Math.random() * otherUsers.length)].id
        : null;

    await prisma.missionAssignment.create({
      data: {
        userId,
        templateId: tpl.id,
        targetUserId: target,
        status: "ACTIVE",
      },
    });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const settings = await getOrCreateEditionSettings();
    const activePhase = settings.missionsLiveMode ? "PARTY" : "PREPARTY";

    // Always ensure user has pre-party warmup missions, and run fair wave rotation when live
    await ensurePrepartyMissions(session.user.id);
    let partyWave: PartyWaveStatus | null = null;
    if (settings.missionsLiveMode) {
      partyWave = await syncPartyMissionWave(session.user.id);
    }

    const [me, assignments, mySuggestions, users, recentActivity] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, kikiPoints: true },
        }),
        prisma.missionAssignment.findMany({
          where: { userId: session.user.id },
          include: {
            template: true,
            targetUser: { select: { id: true, name: true, avatarUrl: true } },
            bustedBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.missionTemplate.findMany({
          where: { createdById: session.user.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.user.findMany({
          where: ACTIVE_GUEST_2026_WHERE,
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            kikiPoints: true,
            edition2025Member: true,
            ticket: { select: { id: true } },
            missionsAssigned: {
              where: { status: "COMPLETED" },
              select: { id: true },
            },
            predictionBets: {
              where: { payout: { gt: 0 } },
              select: { payout: true },
            },
          },
          orderBy: { kikiPoints: "desc" },
        }),
        prisma.missionAssignment.findMany({
          where: { status: { in: ["COMPLETED", "BUSTED"] } },
          include: {
            user: { select: { id: true, name: true } },
            bustedBy: { select: { id: true, name: true } },
            template: { select: { title: true, points: true, phase: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 12,
        }),
      ]);

    const leaderboard = users.map((u, idx) => ({
      rank: idx + 1,
      id: u.id,
      name: u.name,
      avatarUrl: u.avatarUrl,
      kikiPoints: u.kikiPoints,
      is2025Member: u.edition2025Member || Boolean(u.ticket),
      completedMissions: u.missionsAssigned.length,
      wonBetsCount: u.predictionBets.length,
    }));

    return NextResponse.json({
      prizeTitle: settings.gamesPrizeTitle,
      prizeDescription: settings.gamesPrizeDescription,
      missionsLiveMode: settings.missionsLiveMode,
      activePhase,
      partyWave,
      myPoints: me?.kikiPoints ?? 1000,
      myAssignments: assignments,
      mySuggestedTemplates: mySuggestions,
      leaderboard,
      guests: users
        .filter((u) => u.id !== session.user.id)
        .map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl })),
      recentActivity: recentActivity.map((a) => ({
        id: a.id,
        status: a.status,
        agentName: a.user.name,
        bustedByName: a.bustedBy?.name || null,
        missionTitle: a.template.title,
        points: a.pointsAwarded,
        createdAt: a.completedAt || a.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET missions error:", error);
    return NextResponse.json(
      { error: "Görevler yüklenemedi" },
      { status: 500 }
    );
  }
}
