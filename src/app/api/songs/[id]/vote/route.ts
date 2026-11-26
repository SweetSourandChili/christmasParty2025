import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: songId } = await params;

    const existing = await prisma.songVote.findUnique({
      where: {
        songId_userId: {
          songId,
          userId: session.user.id,
        },
      },
    });

    if (existing) {
      await prisma.songVote.delete({ where: { id: existing.id } });
      return NextResponse.json({ voted: false });
    }

    await prisma.songVote.create({
      data: { songId, userId: session.user.id },
    });

    return NextResponse.json({ voted: true });
  } catch (error) {
    console.error("POST song vote error:", error);
    return NextResponse.json(
      { error: "Failed to toggle vote" },
      { status: 500 }
    );
  }
}
