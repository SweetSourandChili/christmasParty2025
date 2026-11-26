import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: pollId } = await params;
    const { optionId } = await request.json();

    if (!optionId) {
      return NextResponse.json(
        { error: "optionId is required" },
        { status: 400 }
      );
    }

    const vote = await prisma.pollVote.upsert({
      where: {
        pollId_userId: { pollId, userId: session.user.id },
      },
      update: { optionId: String(optionId) },
      create: {
        pollId,
        userId: session.user.id,
        optionId: String(optionId),
      },
    });

    return NextResponse.json(vote);
  } catch (error) {
    console.error("POST poll vote error:", error);
    return NextResponse.json(
      { error: "Failed to vote" },
      { status: 500 }
    );
  }
}
