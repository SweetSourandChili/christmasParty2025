import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const { id } = await params;
    const market = await prisma.predictionMarket.findUnique({
      where: { id },
      include: { bets: true },
    });

    if (!market) {
      return NextResponse.json({ error: "Market not found" }, { status: 404 });
    }

    // Refund open/locked bets before deleting
    if (market.status !== "RESOLVED") {
      for (const bet of market.bets) {
        await prisma.user.update({
          where: { id: bet.userId },
          data: { kikiPoints: { increment: bet.amount } },
        });
      }
    }

    await prisma.predictionMarket.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE prediction error:", error);
    return NextResponse.json(
      { error: "Silinemedi" },
      { status: 500 }
    );
  }
}
