import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  CASINO_GRACE_MS,
  CASINO_LOBBY_MS,
  CasinoGameType,
  mergeRouletteChips,
  mergeWheelChips,
  parseCasinoLimits,
  validateRouletteChips,
  validateWheelChips,
} from "@/lib/casinoEngine";
import { advanceCasinoState } from "@/lib/casinoServer";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const body = await request.json();
    const gameType = body?.gameType as CasinoGameType;
    if (!["ROULETTE", "BLACKJACK", "WHEEL"].includes(gameType)) {
      return NextResponse.json({ error: "Geçersiz oyun tipi" }, { status: 400 });
    }

    let deltaBet = 0;
    let betPayload: Record<string, unknown> = {};

    if (gameType === "ROULETTE") {
      const chips = validateRouletteChips(body.chips);
      if (!chips) {
        return NextResponse.json({ error: "Geçersiz rulet bahsi" }, { status: 400 });
      }
      deltaBet = chips.reduce((s, c) => s + c.amount, 0);
      betPayload = { chips };
    } else if (gameType === "WHEEL") {
      const chips = validateWheelChips(body.chips);
      if (!chips) {
        return NextResponse.json({ error: "Geçersiz çarkıfelek bahsi" }, { status: 400 });
      }
      deltaBet = chips.reduce((s, c) => s + c.amount, 0);
      betPayload = { chips };
    } else {
      deltaBet = Math.floor(Number(body.amount || 0));
      betPayload = { amount: deltaBet };
    }

    const settings = await getOrCreateEditionSettings();
    const limits = parseCasinoLimits(settings.casinoLimitsJson);
    const gameLimit = limits[gameType];

    if (!Number.isFinite(deltaBet) || deltaBet < gameLimit.min) {
      return NextResponse.json(
        { error: `Bu oyunda en az ${gameLimit.min} KP bahis oynamalısın` },
        { status: 400 }
      );
    }
    if (deltaBet > gameLimit.max) {
      return NextResponse.json(
        { error: `Bu oyunda el başına en fazla ${gameLimit.max} KP basabilirsin` },
        { status: 400 }
      );
    }

    let state = await advanceCasinoState();

    // If previous round is just sitting in RESULT celebration, let players open the next table immediately
    if (state.activeRound && state.activeRound.status === "RESULT") {
      await prisma.casinoRound.updateMany({
        where: { id: state.activeRound.id, status: "RESULT" },
        data: { status: "FINISHED" },
      });
      state = await advanceCasinoState();
    }

    if (state.activeRound && state.activeRound.status !== "LOBBY") {
      return NextResponse.json(
        { error: "Masada şu an canlı bir el oynanıyor, bitmesini bekle" },
        { status: 409 }
      );
    }

    if (state.activeRound && state.activeRound.gameType !== gameType) {
      return NextResponse.json(
        {
          error: `Şu an lobide ${state.activeRound.gameType} açık. Oraya katıl ya da başlamasını bekle.`,
        },
        { status: 409 }
      );
    }

    // Check existing entry max-bet cap before debiting user
    const existingEntry = state.activeRound
      ? state.activeRound.entries.find((e) => e.userId === session.user.id)
      : null;

    if (existingEntry && existingEntry.betAmount + deltaBet > gameLimit.max) {
      return NextResponse.json(
        { error: `Bu el toplam bahsin ${gameLimit.max} KP sınırını aşamaz` },
        { status: 400 }
      );
    }

    // Atomic balance deduction
    const debited = await prisma.user.updateMany({
      where: {
        id: session.user.id,
        kikiPoints: { gte: deltaBet },
      },
      data: {
        kikiPoints: { decrement: deltaBet },
      },
    });

    if (debited.count === 0) {
      return NextResponse.json({ error: "Yetersiz KIKI Puanı" }, { status: 400 });
    }

    try {
      let roundId = state.activeRound?.id;
      if (!roundId) {
        const now = new Date();
        const lobbyEndsAt = new Date(now.getTime() + CASINO_LOBBY_MS);
        const graceEndsAt = new Date(lobbyEndsAt.getTime() + CASINO_GRACE_MS);

        const created = await prisma.casinoRound.create({
          data: {
            gameType,
            status: "LOBBY",
            createdById: session.user.id,
            lobbyEndsAt,
            graceEndsAt,
          },
        });
        roundId = created.id;
      }

      if (existingEntry) {
        let mergedBetJson = JSON.stringify(betPayload);
        if (gameType === "ROULETTE") {
          mergedBetJson = JSON.stringify({
            chips: mergeRouletteChips(
              existingEntry.rouletteChips || [],
              (betPayload.chips as ReturnType<typeof mergeRouletteChips>) || []
            ),
          });
        } else if (gameType === "WHEEL") {
          mergedBetJson = JSON.stringify({
            chips: mergeWheelChips(
              existingEntry.wheelChips || [],
              (betPayload.chips as ReturnType<typeof mergeWheelChips>) || []
            ),
          });
        } else {
          mergedBetJson = JSON.stringify({
            amount: existingEntry.betAmount + deltaBet,
          });
        }

        await prisma.casinoEntry.update({
          where: { id: existingEntry.id },
          data: {
            betAmount: { increment: deltaBet },
            betJson: mergedBetJson,
          },
        });
      } else {
        await prisma.casinoEntry.create({
          data: {
            roundId,
            userId: session.user.id,
            betAmount: deltaBet,
            betJson: JSON.stringify(betPayload),
            isReady: false,
            handStatus: gameType === "BLACKJACK" ? "ACTIVE" : null,
          },
        });
      }
    } catch (innerErr) {
      // Refund KP cleanly if table write collided
      await prisma.user.update({
        where: { id: session.user.id },
        data: { kikiPoints: { increment: deltaBet } },
      });
      throw innerErr;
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
    console.error("POST casino join error:", error);
    return NextResponse.json(
      { error: "Masaya katılım başarısız" },
      { status: 500 }
    );
  }
}
