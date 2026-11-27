import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { evaluateBlackjackHand } from "@/lib/casinoEngine";
import {
  advanceBlackjackToDealerReveal,
  advanceCasinoState,
  drawRandomShoe,
  parseCasinoState,
  startLobbyRoundNow,
} from "@/lib/casinoServer";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const { roundId, action } = (await request.json()) as {
      roundId?: string;
      action?: string;
    };

    if (!roundId || !action) {
      return NextResponse.json(
        { error: "roundId ve action zorunlu" },
        { status: 400 }
      );
    }

    await advanceCasinoState();

    const round = await prisma.casinoRound.findUnique({
      where: { id: roundId },
      include: { entries: true },
    });

    if (!round) {
      return NextResponse.json({ error: "El bulunamadı" }, { status: 404 });
    }

    const entry = round.entries.find((e) => e.userId === session.user.id);

    if (action === "READY") {
      if (round.status !== "LOBBY" || !entry) {
        return NextResponse.json(
          { error: "Hazır durumu şu an değiştirilemez" },
          { status: 400 }
        );
      }
      await prisma.casinoEntry.update({
        where: { id: entry.id },
        data: { isReady: !entry.isReady },
      });
    } else if (action === "START_NOW") {
      if (round.status !== "LOBBY") {
        return NextResponse.json(
          { error: "Oyun zaten başladı" },
          { status: 400 }
        );
      }
      if (
        round.createdById !== session.user.id &&
        !session.user.isAdmin
      ) {
        return NextResponse.json(
          { error: "Sadece masayı açan kişi erken başlatabilir" },
          { status: 403 }
        );
      }
      if (new Date() < round.lobbyEndsAt) {
        return NextResponse.json(
          { error: "30 saniyelik lobi sayacı henüz dolmadı" },
          { status: 400 }
        );
      }
      await startLobbyRoundNow(round.id);
    } else if (action === "LEAVE") {
      if (round.status !== "LOBBY" || !entry) {
        return NextResponse.json(
          { error: "Oyun başladıktan sonra masadan çıkılamaz" },
          { status: 400 }
        );
      }

      const deleted = await prisma.casinoEntry.deleteMany({
        where: { id: entry.id },
      });
      if (deleted.count === 1) {
        await prisma.user.update({
          where: { id: session.user.id },
          data: { kikiPoints: { increment: entry.betAmount } },
        });
      }

      const remainingCount = await prisma.casinoEntry.count({
        where: { roundId: round.id },
      });
      if (remainingCount === 0) {
        await prisma.casinoRound.updateMany({
          where: { id: round.id, status: "LOBBY" },
          data: { status: "FINISHED" },
        });
      }
    } else if (
      action === "HIT" ||
      action === "STAND" ||
      action === "DOUBLE"
    ) {
      if (
        round.gameType !== "BLACKJACK" ||
        round.status !== "PLAYING" ||
        !entry ||
        entry.handStatus !== "ACTIVE"
      ) {
        return NextResponse.json(
          { error: "Şu an Blackjack hamlesi yapılamaz" },
          { status: 400 }
        );
      }

      const state = parseCasinoState(round.stateJson);
      const shoe = state.shoe ? [...state.shoe] : drawRandomShoe();
      const hand = state.hands?.[session.user.id];
      if (!hand) {
        return NextResponse.json({ error: "Elin bulunamadı" }, { status: 400 });
      }

      let nextHandStatus: string = entry.handStatus;

      if (action === "STAND") {
        nextHandStatus = "STAND";
      } else if (action === "HIT") {
        const card = shoe.shift();
        if (card) hand.cards.push(card);
        const evaluated = evaluateBlackjackHand(hand.cards);
        if (evaluated.isBust) {
          nextHandStatus = "BUST";
        } else if (evaluated.total === 21) {
          nextHandStatus = "STAND";
        }
      } else if (action === "DOUBLE") {
        if (hand.cards.length !== 2) {
          return NextResponse.json(
            { error: "Sadece ilk 2 kartta 2x Katla yapabilirsin" },
            { status: 400 }
          );
        }
        const extraBet = entry.betAmount;
        const debited = await prisma.user.updateMany({
          where: { id: session.user.id, kikiPoints: { gte: extraBet } },
          data: { kikiPoints: { decrement: extraBet } },
        });
        if (debited.count === 0) {
          return NextResponse.json(
            { error: "2x Katlamak için yetersiz KIKI Puanı" },
            { status: 400 }
          );
        }
        await prisma.casinoEntry.update({
          where: { id: entry.id },
          data: { betAmount: { increment: extraBet } },
        });
        hand.doubled = true;
        const card = shoe.shift();
        if (card) hand.cards.push(card);
        const evaluated = evaluateBlackjackHand(hand.cards);
        nextHandStatus = evaluated.isBust ? "BUST" : "STAND";
      }

      state.shoe = shoe;
      if (state.hands) {
        state.hands[session.user.id] = hand;
      }

      await Promise.all([
        prisma.casinoEntry.update({
          where: { id: entry.id },
          data: { handStatus: nextHandStatus },
        }),
        prisma.casinoRound.update({
          where: { id: round.id },
          data: { stateJson: JSON.stringify(state) },
        }),
      ]);

      const refreshed = await prisma.casinoRound.findUnique({
        where: { id: round.id },
        include: { entries: true },
      });
      if (
        refreshed &&
        refreshed.status === "PLAYING" &&
        refreshed.entries.every((e) => e.handStatus !== "ACTIVE")
      ) {
        await advanceBlackjackToDealerReveal(round.id);
      }
    } else {
      return NextResponse.json({ error: "Geçersiz işlem" }, { status: 400 });
    }

    const updated = await advanceCasinoState();
    const me = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { kikiPoints: true },
    });

    return NextResponse.json({
      serverNow: new Date().toISOString(),
      activeRound: updated.activeRound,
      lastFinished: updated.lastFinished,
      myPoints: me?.kikiPoints ?? null,
    });
  } catch (error) {
    console.error("POST casino action error:", error);
    return NextResponse.json({ error: "İşlem başarısız" }, { status: 500 });
  }
}
