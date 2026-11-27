import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { advanceCasinoState, canUserClaimBailout } from "@/lib/casinoServer";

export async function GET() {
  try {
    const [{ activeRound, lastFinished }, session] = await Promise.all([
      advanceCasinoState(),
      getServerSession(authOptions),
    ]);

    let myPoints: number | null = null;
    let canBailout = false;

    if (session?.user?.id) {
      const me = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { kikiPoints: true, lastBailoutAt: true },
      });
      if (me) {
        myPoints = me.kikiPoints;
        canBailout = canUserClaimBailout(me);
      }
    }

    return NextResponse.json({
      serverNow: new Date().toISOString(),
      activeRound,
      lastFinished,
      myPoints,
      canBailout,
      currentUserId: session?.user?.id ?? null,
    });
  } catch (error) {
    console.error("GET casino error:", error);
    return NextResponse.json(
      { error: "Canlı masa verisi alınamadı" },
      { status: 500 }
    );
  }
}
