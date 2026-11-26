import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const entry = await prisma.secretSantaParticipant.findUnique({
      where: { userId: session.user.id },
    });

    if (!entry || !entry.assignedToId) {
      return NextResponse.json(
        { error: "No match assigned yet" },
        { status: 400 }
      );
    }

    const updated = await prisma.secretSantaParticipant.update({
      where: { id: entry.id },
      data: { revealedAt: entry.revealedAt || new Date() },
    });

    return NextResponse.json({ revealedAt: updated.revealedAt });
  } catch (error) {
    console.error("POST secret-santa reveal error:", error);
    return NextResponse.json(
      { error: "Failed to reveal match" },
      { status: 500 }
    );
  }
}
