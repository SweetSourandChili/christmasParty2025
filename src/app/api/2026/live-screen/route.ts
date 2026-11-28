import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { getDisplayEnrolledCount } from "@/lib/guestCount";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";
import { computePredictionMarketOdds } from "@/lib/predictionOdds";

export async function GET() {
  try {
    const [
      settings,
      enrolledCount,
      checkedInCount,
      events,
      songs,
      photos,
      boardNotes,
      leaderboard,
      markets,
      activeFlash,
    ] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.enrollment2026.count({ where: { completed: true } }),
      prisma.enrollment2026.count({ where: { checkedInAt: { not: null } } }),
      prisma.event2026.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          category: true,
          icon: true,
          startTime: true,
          endTime: true,
        },
      }),
      prisma.songRequest.findMany({
        include: {
          user: { select: { name: true } },
          votes: { select: { id: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.socialPost.findMany({
        where: { imageUrl: { not: null } },
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.boardNote.findMany({
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 14,
      }),
      prisma.user
        .findMany({
          where: ACTIVE_GUEST_2026_WHERE,
          select: { id: true, name: true, kikiPoints: true },
          orderBy: { kikiPoints: "desc" },
          take: 5,
        })
        .catch(() =>
          prisma.user.findMany({
            where: { isAdmin: false, enrollment2026: { isNot: null } },
            select: { id: true, name: true, kikiPoints: true },
            orderBy: { kikiPoints: "desc" },
            take: 5,
          })
        ),
      prisma.predictionMarket.findMany({
        where: { status: { in: ["OPEN", "LOCKED"] } },
        include: { bets: true },
        orderBy: { createdAt: "desc" },
        take: 3,
      }),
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

    const sortedSongs = songs
      .map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        status: s.status,
        requestedBy: s.user?.name || "Misafir",
        votes: s.votes.length,
      }))
      .sort((a, b) => b.votes - a.votes);

    const nowPlaying = sortedSongs.find((s) => s.status === "PLAYING") || null;
    const upNext = sortedSongs
      .filter((s) => s.status === "QUEUED")
      .slice(0, 6);

    const formattedMarkets = markets.map((m) => {
      let options: { id: string; label: string }[] = [];
      try {
        options = JSON.parse(m.optionsJson);
      } catch {
        options = [];
      }
      const totalPool = m.bets.reduce((s, b) => s + b.amount, 0);
      const computedOptions = computePredictionMarketOdds(options, m.bets);
      return {
        id: m.id,
        question: m.question,
        totalPool,
        options: computedOptions.map((o) => ({
          id: o.id,
          label: o.label,
          pct: o.pct,
          multiplier: o.multiplier,
        })),
      };
    });

    return NextResponse.json({
      settings: {
        eventTitle: settings.eventTitle,
        eventDate: settings.eventDate,
        venueTitle: settings.venueTitle,
        partyNightMode: settings.partyNightMode,
        liveAnnouncement: settings.liveAnnouncement,
        gamesPrizeTitle: settings.gamesPrizeTitle,
        missionsLiveMode: settings.missionsLiveMode,
        calledEventId: settings.calledEventId,
        calledEventTitle: settings.calledEventTitle,
        calledEventIcon: settings.calledEventIcon,
        calledEventNote: settings.calledEventNote,
        calledEventStartsAt: settings.calledEventStartsAt,
      },
      enrolledCount: getDisplayEnrolledCount(enrolledCount),
      realEnrolledCount: enrolledCount,
      checkedInCount,
      events,
      nowPlaying,
      upNext,
      photos: photos.map((p) => ({
        id: p.id,
        imageUrl: p.imageUrl,
        caption: p.polaroidCaption || p.content,
        authorName: p.author?.name || "Misafir",
      })),
      boardNotes: boardNotes.map((n) => ({
        id: n.id,
        content: n.content,
        color: n.color,
        sticker: n.sticker,
        authorName: n.author?.name || "Misafir",
        createdAt: n.createdAt.toISOString(),
      })),
      leaderboard,
      markets: formattedMarkets,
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
    console.error("GET live-screen error:", error);
    return NextResponse.json(
      { error: "Live screen error" },
      { status: 500 }
    );
  }
}
