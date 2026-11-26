import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const songs = await prisma.songRequest.findMany({
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        votes: { select: { userId: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = songs.map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      spotifyUrl: s.spotifyUrl,
      vibeTag: s.vibeTag,
      status: s.status,
      createdAt: s.createdAt,
      user: s.user,
      voteCount: s.votes.length,
      votedByMe: s.votes.some((v) => v.userId === session.user.id),
    }));

    // Sort: PLAYING first, then QUEUED sorted by voteCount desc, then PLAYED
    formatted.sort((a, b) => {
      const rank = (st: string) =>
        st === "PLAYING" ? 0 : st === "QUEUED" ? 1 : 2;
      if (rank(a.status) !== rank(b.status)) {
        return rank(a.status) - rank(b.status);
      }
      return b.voteCount - a.voteCount;
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("GET songs error:", error);
    return NextResponse.json(
      { error: "Failed to fetch DJ queue" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, artist, spotifyUrl, vibeTag } = await request.json();
    const cleanTitle = String(title || "").trim();
    const cleanArtist = String(artist || "").trim();

    if (!cleanTitle || !cleanArtist) {
      return NextResponse.json(
        { error: "Song title and artist are required" },
        { status: 400 }
      );
    }

    const song = await prisma.songRequest.create({
      data: {
        userId: session.user.id,
        title: cleanTitle.slice(0, 120),
        artist: cleanArtist.slice(0, 120),
        spotifyUrl: spotifyUrl ? String(spotifyUrl).trim() : null,
        vibeTag: String(vibeTag || "club").toLowerCase(),
        votes: {
          create: { userId: session.user.id },
        },
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        votes: { select: { userId: true } },
      },
    });

    return NextResponse.json(
      {
        ...song,
        voteCount: song.votes.length,
        votedByMe: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST song error:", error);
    return NextResponse.json(
      { error: "Failed to queue song" },
      { status: 500 }
    );
  }
}
