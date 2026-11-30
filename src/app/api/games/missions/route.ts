import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";
import { computeMaxActiveAgents } from "@/lib/missionRotation";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const settings = await getOrCreateEditionSettings();
    const activePhase = settings.missionsLiveMode ? "PARTY" : "PREPARTY";
    const maxActiveForMe = settings.missionsLiveMode ? 1 : 2;

    const [me, assignments, mySuggestions, users, recentActivity, phaseTemplates, partyPoolCount, activePartyAssignments] =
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
            casinoEntries: {
              select: {
                betAmount: true,
                netDelta: true,
                round: { select: { payoutsSettled: true } },
              },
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
        prisma.missionTemplate.findMany({
          where: { phase: activePhase, isApproved: true },
          select: { id: true },
        }),
        prisma.missionTemplate.count({
          where: { phase: "PARTY", isApproved: true },
        }),
        settings.missionsLiveMode
          ? prisma.missionAssignment.findMany({
              where: { status: "ACTIVE", template: { phase: "PARTY" } },
              select: { userId: true },
            })
          : Promise.resolve([]),
      ]);

    const activeTemplateIds = new Set(
      assignments.filter((a) => a.status === "ACTIVE").map((a) => a.templateId)
    );
    const completedTemplateIds = new Set(
      assignments.filter((a) => a.status === "COMPLETED").map((a) => a.templateId)
    );
    const drawnTemplateIds = new Set(assignments.map((a) => a.templateId));
    const unseenCount = phaseTemplates.filter((t) => !drawnTemplateIds.has(t.id)).length;
    const skippedRetryCount = phaseTemplates.filter(
      (t) => !activeTemplateIds.has(t.id) && !completedTemplateIds.has(t.id)
    ).length;
    const availablePoolCount = unseenCount > 0 ? unseenCount : skippedRetryCount;

    let partyWave: {
      activeAgentsCount: number;
      maxActiveAgents: number;
      totalGuests: number;
      amIActiveAgent: boolean;
      queuePosition: number | null;
    } | null = null;

    if (settings.missionsLiveMode) {
      const guestIdSet = new Set(users.map((u) => u.id));
      const activeAgentSet = new Set(
        activePartyAssignments
          .map((a) => a.userId)
          .filter((uid) => guestIdSet.has(uid))
      );
      partyWave = {
        activeAgentsCount: activeAgentSet.size,
        maxActiveAgents: computeMaxActiveAgents(users.length),
        totalGuests: users.length,
        amIActiveAgent: activeAgentSet.has(session.user.id),
        queuePosition: null,
      };
    }

    const leaderboard = users.map((u, idx) => {
      const casinoNet = u.casinoEntries.reduce(
        (sum, entry) =>
          sum + (entry.round.payoutsSettled ? entry.netDelta : -entry.betAmount),
        0
      );
      return {
        rank: idx + 1,
        id: u.id,
        name: u.name,
        avatarUrl: u.avatarUrl,
        kikiPoints: u.kikiPoints,
        is2025Member: u.edition2025Member || Boolean(u.ticket),
        completedMissions: u.missionsAssigned.length,
        wonBetsCount: u.predictionBets.length,
        casinoNet,
        casinoPlays: u.casinoEntries.length,
      };
    });

    return NextResponse.json({
      prizeTitle: settings.gamesPrizeTitle,
      prizeDescription: settings.gamesPrizeDescription,
      missionsLiveMode: settings.missionsLiveMode,
      activePhase,
      maxActiveForMe,
      availablePoolCount,
      partyPoolCount,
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
