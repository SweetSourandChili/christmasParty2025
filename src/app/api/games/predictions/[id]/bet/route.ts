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

    const { id: marketId } = await params;
    const { optionId, amount } = await request.json();
    const betAmount = Math.round(Number(amount) || 0);

    if (!optionId || betAmount < 50) {
      return NextResponse.json(
        { error: "En az 50 KP yatırabilirsin" },
        { status: 400 }
      );
    }

    const [market, user, existingBet] = await Promise.all([
      prisma.predictionMarket.findUnique({ where: { id: marketId } }),
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { kikiPoints: true },
      }),
      prisma.predictionBet.findUnique({
        where: {
          marketId_userId: { marketId, userId: session.user.id },
        },
      }),
    ]);

    if (!market || market.status !== "OPEN") {
      return NextResponse.json(
        { error: "Bu tahmin kapandı" },
        { status: 400 }
      );
    }

    const available = (user?.kikiPoints ?? 0) + (existingBet?.amount ?? 0);
    if (betAmount > available) {
      return NextResponse.json(
        { error: `Yetersiz KP (Kullanılabilir: ${available} KP)` },
        { status: 400 }
      );
    }

    const delta = betAmount - (existingBet?.amount ?? 0);

    await prisma.user.update({
      where: { id: session.user.id },
      data: { kikiPoints: available - betAmount },
    });

    const saved = await prisma.predictionBet.upsert({
      where: {
        marketId_userId: { marketId, userId: session.user.id },
      },
      update: { optionId: String(optionId), amount: betAmount },
      create: {
        marketId,
        userId: session.user.id,
        optionId: String(optionId),
        amount: betAmount,
      },
    });

    return NextResponse.json({
      bet: saved,
      delta,
      myPoints: available - betAmount,
    });
  } catch (error) {
    console.error("POST prediction bet error:", error);
    return NextResponse.json(
      { error: "Tahmin kaydedilemedi" },
      { status: 500 }
    );
  }
}
