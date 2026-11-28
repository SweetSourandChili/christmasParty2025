import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function GET() {
  try {
    const [settings, activeFlash] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.flashMission.findFirst({
        where: { isActive: true, endsAt: { gt: new Date() } },
        include: {
          claims: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      partyNightMode: settings.partyNightMode,
      liveAnnouncement: settings.liveAnnouncement,
      fireworksTriggeredAt: settings.fireworksTriggeredAt,
      awardsVotingEnabled: settings.awardsVotingEnabled,
      secretSantaDrawn: settings.secretSantaDrawn,
      calledEventId: settings.calledEventId,
      calledEventTitle: settings.calledEventTitle,
      calledEventIcon: settings.calledEventIcon,
      calledEventNote: settings.calledEventNote,
      calledEventStartsAt: settings.calledEventStartsAt,
      flashMission: activeFlash
        ? {
            id: activeFlash.id,
            title: activeFlash.title,
            description: activeFlash.description,
            rewardPoints: activeFlash.rewardPoints,
            maxWinners: activeFlash.maxWinners,
            startsAt: activeFlash.startsAt.toISOString(),
            endsAt: activeFlash.endsAt.toISOString(),
            isActive: activeFlash.isActive,
            claims: activeFlash.claims.map((c) => ({
              id: c.id,
              userId: c.userId,
              userName: c.user.name,
              avatarUrl: c.user.avatarUrl,
              proofNote: c.proofNote,
              pointsAwarded: c.pointsAwarded,
              createdAt: c.createdAt.toISOString(),
            })),
          }
        : null,
    });
  } catch (error) {
    console.error("2026 live error:", error);
    return NextResponse.json(
      { error: "Failed to fetch live state" },
      { status: 500 }
    );
  }
}
