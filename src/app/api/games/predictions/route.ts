import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

interface MarketOption {
  id: string;
  label: string;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [settings, me, markets] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { kikiPoints: true },
      }),
      prisma.predictionMarket.findMany({
        include: {
          bets: {
            include: {
              user: { select: { id: true, name: true } },
            },
          },
          comments: {
            include: {
              author: { select: { id: true, name: true, avatarUrl: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 15,
          },
        },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      }),
    ]);

    const formatted = markets.map((m) => {
      let options: MarketOption[] = [];
      try {
        options = JSON.parse(m.optionsJson);
      } catch {
        options = [];
      }

      const totalPool = m.bets.reduce((s, b) => s + b.amount, 0);
      const myBet = m.bets.find((b) => b.userId === session.user.id) || null;

      return {
        id: m.id,
        question: m.question,
        description: m.description,
        status: m.status,
        winningOptionId: m.winningOptionId,
        totalPool,
        bettorsCount: m.bets.length,
        myBet: myBet
          ? {
              optionId: myBet.optionId,
              amount: myBet.amount,
              payout: myBet.payout,
            }
          : null,
        options: options.map((opt) => {
          const optBets = m.bets.filter((b) => b.optionId === opt.id);
          const optPool = optBets.reduce((s, b) => s + b.amount, 0);
          const multiplier =
            optPool > 0 && totalPool > 0
              ? Math.max(1.1, Math.round((totalPool / optPool) * 10) / 10)
              : 2.0;
          return {
            ...opt,
            pool: optPool,
            bettors: optBets.length,
            multiplier,
          };
        }),
        comments: m.comments,
      };
    });

    return NextResponse.json({
      myPoints: me?.kikiPoints ?? 1000,
      prizeTitle: settings.gamesPrizeTitle,
      markets: formatted,
    });
  } catch (error) {
    console.error("GET predictions error:", error);
    return NextResponse.json(
      { error: "İddia borsası yüklenemedi" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const { question, description, options } = await request.json();
    const cleanQ = String(question || "").trim();
    const cleanOpts: string[] = Array.isArray(options)
      ? options.map((o) => String(o).trim()).filter(Boolean)
      : [];

    if (!cleanQ || cleanOpts.length < 2) {
      return NextResponse.json(
        { error: "Soru ve en az 2 seçenek gerekli" },
        { status: 400 }
      );
    }

    const structured = cleanOpts.map((label, i) => ({
      id: `pm_${Date.now()}_${i}`,
      label,
    }));

    const created = await prisma.predictionMarket.create({
      data: {
        question: cleanQ,
        description: description ? String(description).trim() : null,
        optionsJson: JSON.stringify(structured),
        status: "OPEN",
        createdById: session.user.id,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST prediction error:", error);
    return NextResponse.json(
      { error: "Tahmin sorusu oluşturulamadı" },
      { status: 500 }
    );
  }
}
