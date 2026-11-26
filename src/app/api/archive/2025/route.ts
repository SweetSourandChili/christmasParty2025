import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [
      performances,
      events2025,
      tasks2025,
      ticketsCount,
      activatedTicketsCount,
      totalLegacyUsers,
    ] = await Promise.all([
      prisma.performance.findMany({
        include: {
          creator: { select: { id: true, name: true } },
          registrations: {
            include: { user: { select: { id: true, name: true } } },
          },
          votes: { select: { points: true } },
          comments: {
            include: { user: { select: { id: true, name: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.event.findMany({
        include: {
          registrations: {
            where: { joining: true },
            include: { user: { select: { id: true, name: true } } },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.task.findMany({
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.ticket.count(),
      prisma.ticket.count({ where: { status: "ACTIVATED" } }),
      prisma.user.count({ where: { ticket: { isNot: null } } }),
    ]);

    const leaderboard = performances
      .map((p) => {
        const totalPoints = p.votes.reduce((s, v) => s + v.points, 0);
        const voteCount = p.votes.length;
        const averagePoints =
          voteCount > 0 ? Math.round((totalPoints / voteCount) * 10) / 10 : 0;

        return {
          id: p.id,
          name: p.name,
          description: p.description,
          creator: p.creator,
          participants: p.registrations.map((r) => r.user),
          totalPoints,
          voteCount,
          averagePoints,
          comments: p.comments.map((c) => ({
            id: c.id,
            content: c.content,
            createdAt: c.createdAt,
            authorName: c.user.name,
          })),
        };
      })
      .sort((a, b) => b.averagePoints - a.averagePoints || b.totalPoints - a.totalPoints);

    return NextResponse.json({
      stats: {
        totalLegacyUsers,
        ticketsCount,
        activatedTicketsCount,
        performancesCount: performances.length,
        eventsCount: events2025.length,
        tasksCount: tasks2025.length,
      },
      leaderboard,
      events2025: events2025.map((e) => ({
        id: e.id,
        name: e.name,
        description: e.description,
        price: e.price,
        joiningCount: e.registrations.length,
        participants: e.registrations.map((r) => r.user.name),
      })),
      tasks2025: tasks2025.map((t) => ({
        id: t.id,
        description: t.description,
        type: t.type,
        userName: t.user.name,
      })),
    });
  } catch (error) {
    console.error("GET 2025 archive error:", error);
    return NextResponse.json(
      { error: "Failed to load 2025 archive" },
      { status: 500 }
    );
  }
}
