import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const settings = await getOrCreateEditionSettings();
    if (!settings.awardsVotingEnabled && !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Awards voting is not open yet" },
        { status: 403 }
      );
    }

    const { id: categoryId } = await params;
    const { nomineeId } = await request.json();

    if (!nomineeId) {
      return NextResponse.json(
        { error: "Nominee is required" },
        { status: 400 }
      );
    }

    const vote = await prisma.awardVote.upsert({
      where: {
        categoryId_voterId: {
          categoryId,
          voterId: session.user.id,
        },
      },
      update: { nomineeId: String(nomineeId) },
      create: {
        categoryId,
        voterId: session.user.id,
        nomineeId: String(nomineeId),
      },
    });

    return NextResponse.json(vote);
  } catch (error) {
    console.error("POST award vote error:", error);
    return NextResponse.json(
      { error: "Failed to submit award vote" },
      { status: 500 }
    );
  }
}
