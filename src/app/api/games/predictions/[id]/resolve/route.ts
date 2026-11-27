import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import {
  OddsOptionInput,
  calculateResolvedPredictionPayout,
  computePredictionMarketOdds,
} from "@/lib/predictionOdds";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const { id: marketId } = await params;
    const { status, winningOptionId } = await request.json();

    const market = await prisma.predictionMarket.findUnique({
      where: { id: marketId },
      include: { bets: true },
    });

    if (!market) {
      return NextResponse.json({ error: "Market not found" }, { status: 404 });
    }

    if (status === "LOCKED") {
      const updated = await prisma.predictionMarket.update({
        where: { id: marketId },
        data: { status: "LOCKED" },
      });
      return NextResponse.json(updated);
    }

    if (status === "RESOLVED") {
      if (market.status === "RESOLVED") {
        return NextResponse.json(
          { error: "Bu piyasa zaten sonuçlandı" },
          { status: 400 }
        );
      }
      if (!winningOptionId) {
        return NextResponse.json(
          { error: "Kazanan seçeneği seçmelisin" },
          { status: 400 }
        );
      }

      let parsedOptions: OddsOptionInput[] = [];
      try {
        parsedOptions = JSON.parse(market.optionsJson);
      } catch {
        parsedOptions = [];
      }
      const computedOptions = computePredictionMarketOdds(
        parsedOptions,
        market.bets
      );
      const winningOptStats = computedOptions.find(
        (o) => o.id === winningOptionId
      );
      const winningMultiplier = winningOptStats?.multiplier ?? 2.0;

      const winningBets = market.bets.filter(
        (b) => b.optionId === winningOptionId
      );
      const winningPool = winningBets.reduce((s, b) => s + b.amount, 0);

      if (winningPool === 0) {
        // Nobody picked the winner -> refund everyone
        for (const bet of market.bets) {
          await prisma.predictionBet.update({
            where: { id: bet.id },
            data: { payout: bet.amount },
          });
          await prisma.user.update({
            where: { id: bet.userId },
            data: { kikiPoints: { increment: bet.amount } },
          });
        }
      } else {
        for (const bet of winningBets) {
          const payout = calculateResolvedPredictionPayout(
            bet.amount,
            winningMultiplier
          );
          await prisma.predictionBet.update({
            where: { id: bet.id },
            data: { payout },
          });
          await prisma.user.update({
            where: { id: bet.userId },
            data: { kikiPoints: { increment: payout } },
          });
          await createNotification({
            recipientId: bet.userId,
            actorId: session.user.id,
            type: "PREDICTION",
            title: `Tahmin Tuttu! (+${payout} KP)`,
            body: `"${market.question}" sorusundan ${payout} KP kazandın.`,
            linkUrl: "/games?tab=predictions",
          });
        }
      }

      const updated = await prisma.predictionMarket.update({
        where: { id: marketId },
        data: { status: "RESOLVED", winningOptionId: String(winningOptionId) },
      });
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  } catch (error) {
    console.error("POST prediction resolve error:", error);
    return NextResponse.json(
      { error: "Sonuçlandırılamadı" },
      { status: 500 }
    );
  }
}
