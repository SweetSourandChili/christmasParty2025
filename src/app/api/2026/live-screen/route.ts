import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { getDisplayEnrolledCount } from "@/lib/guestCount";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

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
        take: 6,
      }),
      prisma.user
        .findMany({
          where: ACTIVE_2026_USER_WHERE,
          select: { id: true, name: true, kikiPoints: true },
          orderBy: { kikiPoints: "desc" },
          take: 5,
        })
        .catch(() =>
          prisma.user.findMany({
            where: { enrollment2026: { isNot: null } },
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
      .slice(0, 4);

    const formattedMarkets = markets.map((m) => {
      let options: { id: string; label: string }[] = [];
      try {
        options = JSON.parse(m.optionsJson);
      } catch {
        options = [];
      }
      const totalPool = m.bets.reduce((s, b) => s + b.amount, 0);
      return {
        id: m.id,
        question: m.question,
        totalPool,
        options: options.map((o) => {
          const optPool = m.bets
            .filter((b) => b.optionId === o.id)
            .reduce((s, b) => s + b.amount, 0);
          return {
            ...o,
            pct: totalPool > 0 ? Math.round((optPool / totalPool) * 100) : 0,
          };
        }),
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
      })),
      leaderboard,
      markets: formattedMarkets,
    });
  } catch (error) {
    console.error("GET live-screen error:", error);
    return NextResponse.json(
      { error: "Live screen error" },
      { status: 500 }
    );
  }
}
