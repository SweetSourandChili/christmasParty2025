import crypto from "crypto";
import prisma from "@/lib/prisma";
import {
  BLACKJACK_CARD_SUITS,
  buildShoe,
} from "@/lib/casinoDeck";
import {
  CASINO_BJ_DEALER_MS,
  CASINO_BJ_TURN_MS,
  CASINO_MIN_BET,
  CASINO_RESULT_MS,
  CASINO_SPIN_MS,
  BlackjackPlayerState,
  CasinoGameType,
  CasinoRoundStatus,
  PlayingCard,
  PublicCasinoEntry,
  PublicCasinoRound,
  ROULETTE_WHEEL_ORDER,
  RouletteBetChip,
  WHEEL_SEGMENTS,
  WheelBetChip,
  WheelTarget,
  calculateBlackjackPayout,
  calculateRoulettePayout,
  calculateWheelPayout,
  evaluateBlackjackHand,
  getRouletteColor,
  isBlackjackHandDone,
} from "@/lib/casinoEngine";

void BLACKJACK_CARD_SUITS;

export interface InternalCasinoState {
  // Roulette
  winningNumber?: number;
  winningColor?: "GREEN" | "RED" | "BLACK";
  // Wheel
  winningIndex?: number;
  winningTarget?: WheelTarget;
  // Blackjack
  shoe?: PlayingCard[];
  dealerCards?: PlayingCard[];
  hands?: Record<string, BlackjackPlayerState>;
}

const ROUND_INCLUDE = {
  entries: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
};

export function parseCasinoState(stateJson: string | null | undefined): InternalCasinoState {
  if (!stateJson) return {};
  try {
    return JSON.parse(stateJson) as InternalCasinoState;
  } catch {
    return {};
  }
}

export function drawRandomShoe(): PlayingCard[] {
  const shoe = buildShoe(4);
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = shoe[i];
    shoe[i] = shoe[j];
    shoe[j] = tmp;
  }
  return shoe;
}

export function resolveDealerDraw(
  dealerCards: PlayingCard[],
  shoe: PlayingCard[]
): { dealerCards: PlayingCard[]; shoe: PlayingCard[] } {
  const nextDealer = [...dealerCards];
  const nextShoe = [...shoe];
  // Real Vegas H17 rule: dealer hits on totals < 17 AND on soft 17
  while (nextShoe.length > 0) {
    const ev = evaluateBlackjackHand(nextDealer);
    if (ev.total < 17 || (ev.total === 17 && ev.isSoft)) {
      const card = nextShoe.shift();
      if (card) nextDealer.push(card);
    } else {
      break;
    }
  }
  return { dealerCards: nextDealer, shoe: nextShoe };
}

function getIstanbulDayKey(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
}

export function canUserClaimBailout(
  user: {
    kikiPoints: number;
    lastBailoutAt: Date | null;
  },
  minBet: number = CASINO_MIN_BET
): boolean {
  if (user.kikiPoints >= minBet) return false;
  if (!user.lastBailoutAt) return true;
  return getIstanbulDayKey(user.lastBailoutAt) !== getIstanbulDayKey(new Date());
}

export function serializeCasinoRound(round: {
  id: string;
  gameType: string;
  status: string;
  createdById: string;
  lobbyEndsAt: Date;
  graceEndsAt: Date;
  phaseEndsAt: Date | null;
  stateJson: string;
  entries: {
    id: string;
    userId: string;
    betAmount: number;
    betJson: string;
    isReady: boolean;
    handStatus: string | null;
    payout: number;
    netDelta: number;
    user: { id: string; name: string; avatarUrl: string | null };
  }[];
}): PublicCasinoRound {
  const gameType = round.gameType as CasinoGameType;
  const status = round.status as CasinoRoundStatus;
  const state = parseCasinoState(round.stateJson);

  const hideDealerHole = gameType === "BLACKJACK" && status === "PLAYING";
  let visibleDealerCards: PlayingCard[] | undefined = state.dealerCards;
  let dealerTotal: number | undefined;

  if (state.dealerCards && state.dealerCards.length > 0) {
    if (hideDealerHole && state.dealerCards.length >= 2) {
      visibleDealerCards = [state.dealerCards[0], { rank: "?", suit: "?" }];
      dealerTotal = evaluateBlackjackHand([state.dealerCards[0]]).total;
    } else {
      visibleDealerCards = state.dealerCards;
      dealerTotal = evaluateBlackjackHand(state.dealerCards).total;
    }
  }

  const publicEntries: PublicCasinoEntry[] = round.entries.map((entry) => {
    const base: PublicCasinoEntry = {
      id: entry.id,
      userId: entry.userId,
      name: entry.user.name,
      avatarUrl: entry.user.avatarUrl,
      betAmount: entry.betAmount,
      isReady: entry.isReady,
      handStatus: entry.handStatus,
      payout: entry.payout,
      netDelta: entry.netDelta,
    };

    try {
      const parsedBet = JSON.parse(entry.betJson || "{}");
      if (gameType === "ROULETTE" && Array.isArray(parsedBet.chips)) {
        base.rouletteChips = parsedBet.chips as RouletteBetChip[];
      } else if (gameType === "WHEEL" && Array.isArray(parsedBet.chips)) {
        base.wheelChips = parsedBet.chips as WheelBetChip[];
      }
    } catch {
      // ignore invalid JSON
    }

    if (gameType === "BLACKJACK" && state.hands?.[entry.userId]) {
      const hand = state.hands[entry.userId];
      base.blackjackCards = hand.cards;
      base.blackjackTotal = evaluateBlackjackHand(hand.cards).total;
      base.blackjackDoubled = Boolean(hand.doubled);
      base.blackjackOutcome = hand.outcome;
    }

    return base;
  });

  const showResultNumbers =
    status === "SPINNING" || status === "RESULT" || status === "FINISHED";

  return {
    id: round.id,
    gameType,
    status,
    createdById: round.createdById,
    lobbyEndsAt: round.lobbyEndsAt.toISOString(),
    graceEndsAt: round.graceEndsAt.toISOString(),
    phaseEndsAt: round.phaseEndsAt ? round.phaseEndsAt.toISOString() : null,
    winningNumber: showResultNumbers ? state.winningNumber : undefined,
    winningColor: showResultNumbers ? state.winningColor : undefined,
    winningIndex: showResultNumbers ? state.winningIndex : undefined,
    winningTarget: showResultNumbers ? state.winningTarget : undefined,
    dealerCards: visibleDealerCards,
    dealerTotal,
    dealerHoleHidden: hideDealerHole,
    entries: publicEntries,
  };
}

export async function startLobbyRoundNow(roundId: string) {
  const round = await prisma.casinoRound.findUnique({
    where: { id: roundId },
    include: ROUND_INCLUDE,
  });
  if (!round || round.status !== "LOBBY") return null;

  if (round.entries.length === 0) {
    await prisma.casinoRound.updateMany({
      where: { id: round.id, status: "LOBBY" },
      data: { status: "FINISHED" },
    });
    return null;
  }

  const now = new Date();
  let nextStatus: CasinoRoundStatus = "SPINNING";
  let phaseEndsAt = new Date(now.getTime() + CASINO_SPIN_MS);
  const nextState: InternalCasinoState = {};
  const entryUpdates: { id: string; handStatus: string }[] = [];

  if (round.gameType === "ROULETTE") {
    const num = crypto.randomInt(0, ROULETTE_WHEEL_ORDER.length);
    nextState.winningNumber = num;
    nextState.winningColor = getRouletteColor(num);
  } else if (round.gameType === "WHEEL") {
    const idx = crypto.randomInt(0, WHEEL_SEGMENTS.length);
    nextState.winningIndex = idx;
    nextState.winningTarget = WHEEL_SEGMENTS[idx];
  } else if (round.gameType === "BLACKJACK") {
    let shoe = drawRandomShoe();
    const dealerCards: PlayingCard[] = [shoe.shift()!, shoe.shift()!];
    const hands: Record<string, BlackjackPlayerState> = {};
    let hasActivePlayer = false;

    for (const entry of round.entries) {
      const cards: PlayingCard[] = [shoe.shift()!, shoe.shift()!];
      const evalHand = evaluateBlackjackHand(cards);
      const handStatus = evalHand.isBlackjack ? "BLACKJACK" : "ACTIVE";
      if (handStatus === "ACTIVE") hasActivePlayer = true;
      hands[entry.userId] = { cards, doubled: false };
      entryUpdates.push({ id: entry.id, handStatus });
    }

    if (hasActivePlayer) {
      nextStatus = "PLAYING";
      phaseEndsAt = new Date(now.getTime() + CASINO_BJ_TURN_MS);
      nextState.dealerCards = dealerCards;
      nextState.hands = hands;
      nextState.shoe = shoe;
    } else {
      // Everyone holds natural Blackjack — dealer only reveals initial 2 cards
      nextStatus = "SPINNING";
      phaseEndsAt = new Date(now.getTime() + CASINO_BJ_DEALER_MS);
      nextState.dealerCards = dealerCards;
      nextState.hands = hands;
      nextState.shoe = shoe;
    }
  }

  const claimed = await prisma.casinoRound.updateMany({
    where: { id: round.id, status: "LOBBY" },
    data: {
      status: nextStatus,
      phaseEndsAt,
      stateJson: JSON.stringify(nextState),
    },
  });

    const blackjackUpdates = entryUpdates.filter((u) => u.handStatus !== "ACTIVE");
    if (claimed.count === 1 && blackjackUpdates.length > 0) {
      await Promise.all(
        blackjackUpdates.map((upd) =>
          prisma.casinoEntry.update({
            where: { id: upd.id },
            data: { handStatus: upd.handStatus },
          })
        )
      );
    }

  return prisma.casinoRound.findUnique({
    where: { id: round.id },
    include: ROUND_INCLUDE,
  });
}

export async function advanceBlackjackToDealerReveal(roundId: string) {
  const round = await prisma.casinoRound.findUnique({
    where: { id: roundId },
    include: ROUND_INCLUDE,
  });
  if (!round || round.gameType !== "BLACKJACK" || round.status !== "PLAYING") {
    return round;
  }

  const state = parseCasinoState(round.stateJson);
  const dealerCards = state.dealerCards || [];
  const shoe = state.shoe || drawRandomShoe();
  const anyPlayerNeedsDealerDraw = round.entries.some(
    (e) => e.handStatus !== "BUST" && e.handStatus !== "BLACKJACK"
  );

  const resolvedDealer = anyPlayerNeedsDealerDraw
    ? resolveDealerDraw(dealerCards, shoe)
    : { dealerCards, shoe };

  const nextState: InternalCasinoState = {
    ...state,
    dealerCards: resolvedDealer.dealerCards,
    shoe: resolvedDealer.shoe,
  };

  const phaseEndsAt = new Date(Date.now() + CASINO_BJ_DEALER_MS);

  const claimed = await prisma.casinoRound.updateMany({
    where: { id: round.id, status: "PLAYING" },
    data: {
      status: "SPINNING",
      phaseEndsAt,
      stateJson: JSON.stringify(nextState),
    },
  });

  if (claimed.count === 1) {
    await prisma.casinoEntry.updateMany({
      where: { roundId: round.id, handStatus: "ACTIVE" },
      data: { handStatus: "STAND" },
    });
  }

  return prisma.casinoRound.findUnique({
    where: { id: round.id },
    include: ROUND_INCLUDE,
  });
}

export async function settleCasinoRoundIfReady(roundId: string) {
  const round = await prisma.casinoRound.findUnique({
    where: { id: roundId },
    include: ROUND_INCLUDE,
  });
  if (!round || round.payoutsSettled) return round;

  const state = parseCasinoState(round.stateJson);
  const entryOutcomes: {
    id: string;
    userId: string;
    payout: number;
    netDelta: number;
    bjOutcome?: "WIN" | "BLACKJACK" | "PUSH" | "LOSE";
  }[] = [];

  for (const entry of round.entries) {
    if (round.gameType === "ROULETTE") {
      const parsed = JSON.parse(entry.betJson || "{}") as {
        chips?: RouletteBetChip[];
      };
      const res = calculateRoulettePayout(
        parsed.chips || [],
        state.winningNumber ?? 0
      );
      entryOutcomes.push({
        id: entry.id,
        userId: entry.userId,
        payout: res.payout,
        netDelta: res.netDelta,
      });
    } else if (round.gameType === "WHEEL") {
      const parsed = JSON.parse(entry.betJson || "{}") as {
        chips?: WheelBetChip[];
      };
      const res = calculateWheelPayout(
        parsed.chips || [],
        state.winningTarget ?? "1X"
      );
      entryOutcomes.push({
        id: entry.id,
        userId: entry.userId,
        payout: res.payout,
        netDelta: res.netDelta,
      });
    } else if (round.gameType === "BLACKJACK") {
      const playerHand = state.hands?.[entry.userId];
      const res = calculateBlackjackPayout(
        entry.betAmount,
        playerHand?.cards || [],
        state.dealerCards || [],
        entry.handStatus
      );
      if (playerHand) {
        playerHand.outcome = res.outcome;
      }
      entryOutcomes.push({
        id: entry.id,
        userId: entry.userId,
        payout: res.payout,
        netDelta: res.netDelta,
        bjOutcome: res.outcome,
      });
    }
  }

  const resultEndsAt = new Date(Date.now() + CASINO_RESULT_MS);

  // Atomic settlement lock prevents duplicate KP payouts on concurrent polls
  const claimed = await prisma.casinoRound.updateMany({
    where: { id: round.id, payoutsSettled: false },
    data: {
      payoutsSettled: true,
      status: "RESULT",
      phaseEndsAt: resultEndsAt,
      stateJson: JSON.stringify(state),
      resultJson: JSON.stringify(
        entryOutcomes.map((o) => ({
          userId: o.userId,
          payout: o.payout,
          netDelta: o.netDelta,
        }))
      ),
    },
  });

  if (claimed.count === 1) {
    for (const outcome of entryOutcomes) {
      await prisma.casinoEntry.update({
        where: { id: outcome.id },
        data: {
          payout: outcome.payout,
          netDelta: outcome.netDelta,
        },
      });
      if (outcome.payout > 0) {
        await prisma.user.update({
          where: { id: outcome.userId },
          data: {
            kikiPoints: { increment: outcome.payout },
          },
        });
      }
    }
  }

  return prisma.casinoRound.findUnique({
    where: { id: round.id },
    include: ROUND_INCLUDE,
  });
}

export async function advanceCasinoState(): Promise<{
  activeRound: PublicCasinoRound | null;
  lastFinished: PublicCasinoRound | null;
}> {
  let active = await prisma.casinoRound.findFirst({
    where: { status: { in: ["LOBBY", "PLAYING", "SPINNING", "RESULT"] } },
    orderBy: { createdAt: "desc" },
    include: ROUND_INCLUDE,
  });

  const now = new Date();

  if (active) {
    if (active.status === "LOBBY") {
      if (active.entries.length === 0) {
        await prisma.casinoRound.updateMany({
          where: { id: active.id, status: "LOBBY" },
          data: { status: "FINISHED" },
        });
        active = null;
      } else {
        const lobbyElapsed = now >= active.lobbyEndsAt;
        const allReady = active.entries.every((e) => e.isReady);
        const graceExpired = now >= active.graceEndsAt;
        if (lobbyElapsed && (allReady || graceExpired)) {
          active = await startLobbyRoundNow(active.id);
        }
      }
    }

    if (active && active.status === "PLAYING" && active.gameType === "BLACKJACK") {
      const allDone = active.entries.every((e) => isBlackjackHandDone(e.handStatus));
      const expired = Boolean(active.phaseEndsAt && now >= active.phaseEndsAt);
      if (allDone || expired) {
        active = await advanceBlackjackToDealerReveal(active.id);
      }
    }

    if (
      active &&
      active.status === "SPINNING" &&
      active.phaseEndsAt &&
      now >= active.phaseEndsAt
    ) {
      active = await settleCasinoRoundIfReady(active.id);
    }

    if (
      active &&
      active.status === "RESULT" &&
      active.phaseEndsAt &&
      now >= active.phaseEndsAt
    ) {
      await prisma.casinoRound.updateMany({
        where: { id: active.id, status: "RESULT" },
        data: { status: "FINISHED" },
      });
      active = null;
    }
  }

  const lastFinishedDoc = await prisma.casinoRound.findFirst({
    where: { status: "FINISHED", payoutsSettled: true },
    orderBy: { updatedAt: "desc" },
    include: ROUND_INCLUDE,
  });

  return {
    activeRound: active ? serializeCasinoRound(active) : null,
    lastFinished: lastFinishedDoc ? serializeCasinoRound(lastFinishedDoc) : null,
  };
}
