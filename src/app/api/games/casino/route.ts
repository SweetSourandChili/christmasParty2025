import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { parseCasinoLimits } from "@/lib/casinoEngine";
import { advanceCasinoState, canUserClaimBailout } from "@/lib/casinoServer";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function GET() {
  try {
    const [{ activeRound, lastFinished }, session, settings] = await Promise.all([
      advanceCasinoState(),
      getServerSession(authOptions),
      getOrCreateEditionSettings(),
    ]);

    const limits = parseCasinoLimits(settings.casinoLimitsJson);
    const minAcrossGames = Math.min(
      limits.ROULETTE.min,
      limits.BLACKJACK.min,
      limits.WHEEL.min
    );

    let myPoints: number | null = null;
    let canBailout = false;

    if (session?.user?.id) {
      const me = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { kikiPoints: true, lastBailoutAt: true },
      });
      if (me) {
        myPoints = me.kikiPoints;
        canBailout = canUserClaimBailout(me, minAcrossGames);
      }
    }

    return NextResponse.json({
      serverNow: new Date().toISOString(),
      activeRound,
      lastFinished,
      myPoints,
      canBailout,
      limits,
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
