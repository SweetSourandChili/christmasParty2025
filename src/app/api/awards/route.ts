import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [settings, categories, guests] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.awardCategory.findMany({
        include: {
          votes: {
            include: {
              nominee: { select: { id: true, name: true, avatarUrl: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.user.findMany({
        where: ACTIVE_GUEST_2026_WHERE,
        select: { id: true, name: true, avatarUrl: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const formatted = categories.map((cat) => {
      const counts = new Map<
        string,
        { id: string; name: string; avatarUrl: string | null; count: number }
      >();

      for (const v of cat.votes) {
        const entry = counts.get(v.nomineeId) || {
          id: v.nominee.id,
          name: v.nominee.name,
          avatarUrl: v.nominee.avatarUrl,
          count: 0,
        };
        entry.count += 1;
        counts.set(v.nomineeId, entry);
      }

      const leaderboard = Array.from(counts.values()).sort(
        (a, b) => b.count - a.count
      );
      const myVote = cat.votes.find((v) => v.voterId === session.user.id);

      return {
        id: cat.id,
        title: cat.title,
        description: cat.description,
        emoji: cat.emoji,
        totalVotes: cat.votes.length,
        myNomineeId: myVote?.nomineeId || null,
        leaderboard,
      };
    });

    return NextResponse.json({
      awardsVotingEnabled: settings.awardsVotingEnabled,
      categories: formatted,
      guests,
    });
  } catch (error) {
    console.error("GET awards error:", error);
    return NextResponse.json(
      { error: "Failed to load awards" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const { title, description, emoji } = await request.json();
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) {
      return NextResponse.json(
        { error: "Award title is required" },
        { status: 400 }
      );
    }

    const cat = await prisma.awardCategory.create({
      data: {
        title: cleanTitle,
        description: description ? String(description).trim() : null,
        emoji: emoji ? String(emoji).trim() : "🏆",
      },
    });

    return NextResponse.json(cat, { status: 201 });
  } catch (error) {
    console.error("POST award error:", error);
    return NextResponse.json(
      { error: "Failed to create award category" },
      { status: 500 }
    );
  }
}
