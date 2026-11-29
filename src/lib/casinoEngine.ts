export type CasinoGameType = "ROULETTE" | "BLACKJACK" | "WHEEL";
export type CasinoRoundStatus =
  | "LOBBY"
  | "PLAYING"
  | "SPINNING"
  | "RESULT"
  | "FINISHED";

export const CASINO_MIN_BET = 10;
export const CASINO_MAX_BET = 100;
export const CASINO_BAILOUT_AMOUNT = 200;

export interface CasinoBetLimit {
  min: number;
  max: number;
}

export type CasinoLimitsMap = Record<CasinoGameType, CasinoBetLimit>;

export const DEFAULT_CASINO_LIMITS: CasinoLimitsMap = {
  ROULETTE: { min: 10, max: 100 },
  BLACKJACK: { min: 10, max: 100 },
  WHEEL: { min: 10, max: 100 },
};

export function parseCasinoLimits(
  json: string | null | undefined
): CasinoLimitsMap {
  const clone: CasinoLimitsMap = {
    ROULETTE: { ...DEFAULT_CASINO_LIMITS.ROULETTE },
    BLACKJACK: { ...DEFAULT_CASINO_LIMITS.BLACKJACK },
    WHEEL: { ...DEFAULT_CASINO_LIMITS.WHEEL },
  };
  if (!json) return clone;
  try {
    const parsed = JSON.parse(json) as Partial<
      Record<CasinoGameType, Partial<CasinoBetLimit>>
    >;
    for (const game of ["ROULETTE", "BLACKJACK", "WHEEL"] as CasinoGameType[]) {
      const entry = parsed?.[game];
      if (!entry || typeof entry !== "object") continue;
      const rawMin = Number(entry.min);
      const rawMax = Number(entry.max);
      const min = Number.isFinite(rawMin)
        ? Math.max(1, Math.min(5000, Math.floor(rawMin)))
        : clone[game].min;
      const max = Number.isFinite(rawMax)
        ? Math.max(min, Math.min(5000, Math.floor(rawMax)))
        : Math.max(min, clone[game].max);
      clone[game] = { min, max };
    }
    return clone;
  } catch {
    return clone;
  }
}

export const CASINO_LOBBY_MS = 30_000; // Initial 30s countdown before READY/grace starts
export const CASINO_GRACE_MS = 45_000; // Extra 45s after 30s while waiting for Ready & latecomers
export const CASINO_SPIN_MS = 8_500;
export const CASINO_BJ_TURN_MS = 22_000;
export const CASINO_BJ_DEALER_MS = 5_000;
export const CASINO_RESULT_MS = 14_000;

export const CASINO_GAME_META: Record<
  CasinoGameType,
  { labelTr: string; shortTr: string; accent: string }
> = {
  ROULETTE: {
    labelTr: "Avrupa Ruleti",
    shortTr: "Rulet",
    accent: "#E52E2D",
  },
  BLACKJACK: {
    labelTr: "Canlı Blackjack 21",
    shortTr: "Blackjack",
    accent: "#10B981",
  },
  WHEEL: {
    labelTr: "Yılbaşı Çarkıfelek",
    shortTr: "Çarkıfelek",
    accent: "#F59E0B",
  },
};

// Authentic single-zero European wheel clockwise sequence
export const ROULETTE_WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

const ROULETTE_REDS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function getRouletteColor(num: number): "GREEN" | "RED" | "BLACK" {
  if (num === 0) return "GREEN";
  return ROULETTE_REDS.has(num) ? "RED" : "BLACK";
}

export type RouletteBetKind =
  | "RED"
  | "BLACK"
  | "EVEN"
  | "ODD"
  | "LOW"
  | "HIGH"
  | "DOZEN_1"
  | "DOZEN_2"
  | "DOZEN_3"
  | "STRAIGHT";

export interface RouletteBetChip {
  kind: RouletteBetKind;
  num?: number; // 0..36 when kind === "STRAIGHT"
  amount: number;
}

export function formatRouletteBetLabel(chip: RouletteBetChip): string {
  switch (chip.kind) {
    case "RED":
      return "Kırmızı";
    case "BLACK":
      return "Siyah";
    case "EVEN":
      return "Çift";
    case "ODD":
      return "Tek";
    case "LOW":
      return "1-18";
    case "HIGH":
      return "19-36";
    case "DOZEN_1":
      return "1-12";
    case "DOZEN_2":
      return "13-24";
    case "DOZEN_3":
      return "25-36";
    case "STRAIGHT":
      return chip.num === 0 ? "Yeşil 0" : `#${chip.num ?? 0}`;
  }
}

export function calculateRoulettePayout(
  chips: RouletteBetChip[],
  winningNumber: number
): { totalBet: number; payout: number; netDelta: number } {
  const color = getRouletteColor(winningNumber);
  let totalBet = 0;
  let payout = 0;

  for (const chip of chips) {
    const amt = Math.max(0, Math.floor(chip.amount || 0));
    if (!amt) continue;
    totalBet += amt;

    let grossMult = 0;
    switch (chip.kind) {
      case "RED":
        if (color === "RED") grossMult = 2;
        break;
      case "BLACK":
        if (color === "BLACK") grossMult = 2;
        break;
      case "EVEN":
        if (winningNumber > 0 && winningNumber % 2 === 0) grossMult = 2;
        break;
      case "ODD":
        if (winningNumber > 0 && winningNumber % 2 === 1) grossMult = 2;
        break;
      case "LOW":
        if (winningNumber >= 1 && winningNumber <= 18) grossMult = 2;
        break;
      case "HIGH":
        if (winningNumber >= 19 && winningNumber <= 36) grossMult = 2;
        break;
      case "DOZEN_1":
        if (winningNumber >= 1 && winningNumber <= 12) grossMult = 3;
        break;
      case "DOZEN_2":
        if (winningNumber >= 13 && winningNumber <= 24) grossMult = 3;
        break;
      case "DOZEN_3":
        if (winningNumber >= 25 && winningNumber <= 36) grossMult = 3;
        break;
      case "STRAIGHT":
        if (chip.num === winningNumber) grossMult = 36;
        break;
    }

    payout += amt * grossMult;
  }

  return { totalBet, payout, netDelta: payout - totalBet };
}

export type WheelTarget = "1X" | "2X" | "5X" | "10X" | "25X" | "JACKPOT";

// 54-wedge real Money Wheel layout with authentic casino house edge (<100% RTP on every bet)
export const WHEEL_SEGMENTS: readonly WheelTarget[] = [
  "JACKPOT", // 0
  "1X",
  "2X",
  "1X",
  "5X",
  "2X",
  "1X",
  "10X", // 7
  "1X",
  "2X",
  "1X",
  "5X",
  "1X",
  "2X",
  "1X",
  "2X",
  "1X",
  "5X",
  "25X", // 18
  "1X",
  "2X",
  "10X", // 21
  "1X",
  "2X",
  "5X",
  "1X",
  "2X",
  "1X",
  "5X",
  "1X",
  "2X",
  "1X",
  "2X",
  "1X",
  "10X", // 34
  "1X",
  "25X", // 36
  "5X",
  "1X",
  "2X",
  "1X",
  "2X",
  "1X",
  "5X",
  "1X",
  "2X",
  "1X",
  "10X", // 47
  "1X",
  "2X",
  "5X",
  "1X",
  "2X",
  "1X", // 53
] as const;

export const WHEEL_SEGMENT_STYLE: Record<
  WheelTarget,
  { label: string; color: string; text: string; grossMultiplier: number }
> = {
  "1X": {
    label: "1x",
    color: "#2563EB",
    text: "#FFFFFF",
    grossMultiplier: 2,
  },
  "2X": {
    label: "2x",
    color: "#16A34A",
    text: "#FFFFFF",
    grossMultiplier: 3,
  },
  "5X": {
    label: "5x",
    color: "#D97706",
    text: "#0E0E0D",
    grossMultiplier: 6,
  },
  "10X": {
    label: "10x",
    color: "#9333EA",
    text: "#FFFFFF",
    grossMultiplier: 11,
  },
  "25X": {
    label: "25x",
    color: "#E52E2D",
    text: "#FFFFFF",
    grossMultiplier: 25,
  },
  JACKPOT: {
    label: "🎄50x",
    color: "#FACC15",
    text: "#0E0E0D",
    grossMultiplier: 50,
  },
};

export interface WheelBetChip {
  target: WheelTarget;
  amount: number;
}

export function calculateWheelPayout(
  chips: WheelBetChip[],
  winningTarget: WheelTarget
): { totalBet: number; payout: number; netDelta: number } {
  let totalBet = 0;
  let payout = 0;
  const mult = WHEEL_SEGMENT_STYLE[winningTarget]?.grossMultiplier ?? 0;

  for (const chip of chips) {
    const amt = Math.max(0, Math.floor(chip.amount || 0));
    if (!amt) continue;
    totalBet += amt;
    if (chip.target === winningTarget) {
      payout += amt * mult;
    }
  }

  return { totalBet, payout, netDelta: payout - totalBet };
}

export type CardSuit = "S" | "H" | "D" | "C" | "?";
export type CardRank =
  | "A"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K"
  | "?";

export interface PlayingCard {
  rank: CardRank;
  suit: CardSuit;
}

export function evaluateBlackjackHand(cards: PlayingCard[]): {
  total: number;
  isSoft: boolean;
  isBust: boolean;
  isBlackjack: boolean;
} {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.rank === "?") continue;
    if (card.rank === "A") {
      aces += 1;
      total += 11;
    } else if (card.rank === "K" || card.rank === "Q" || card.rank === "J") {
      total += 10;
    } else {
      total += parseInt(card.rank, 10) || 0;
    }
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return {
    total,
    isSoft: aces > 0,
    isBust: total > 21,
    isBlackjack: cards.length === 2 && total === 21 && cards.every((c) => c.rank !== "?"),
  };
}

export function calculateBlackjackPayout(
  betAmount: number,
  playerCards: PlayingCard[],
  dealerCards: PlayingCard[],
  handStatus: string | null | undefined
): { payout: number; netDelta: number; outcome: "WIN" | "BLACKJACK" | "PUSH" | "LOSE" } {
  const player = evaluateBlackjackHand(playerCards);
  const dealer = evaluateBlackjackHand(dealerCards);

  if (handStatus === "BUST" || player.isBust) {
    return { payout: 0, netDelta: -betAmount, outcome: "LOSE" };
  }

  if (player.isBlackjack && handStatus === "BLACKJACK") {
    if (dealer.isBlackjack) {
      return { payout: betAmount, netDelta: 0, outcome: "PUSH" };
    }
    const payout = Math.round(betAmount * 2.5);
    return { payout, netDelta: payout - betAmount, outcome: "BLACKJACK" };
  }

  if (dealer.isBlackjack) {
    return { payout: 0, netDelta: -betAmount, outcome: "LOSE" };
  }

  if (dealer.isBust || player.total > dealer.total) {
    const payout = betAmount * 2;
    return { payout, netDelta: payout - betAmount, outcome: "WIN" };
  }

  if (player.total === dealer.total) {
    return { payout: betAmount, netDelta: 0, outcome: "PUSH" };
  }

  return { payout: 0, netDelta: -betAmount, outcome: "LOSE" };
}

export interface BlackjackPlayerState {
  cards: PlayingCard[];
  doubled?: boolean;
  outcome?: "WIN" | "BLACKJACK" | "PUSH" | "LOSE";
}

export function isBlackjackHandDone(
  handStatus: string | null | undefined
): boolean {
  return (
    handStatus === "STAND" ||
    handStatus === "BUST" ||
    handStatus === "BLACKJACK"
  );
}

export interface PublicCasinoEntry {
  id: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  betAmount: number;
  isReady: boolean;
  handStatus: string | null;
  payout: number;
  netDelta: number;
  rouletteChips?: RouletteBetChip[];
  wheelChips?: WheelBetChip[];
  blackjackCards?: PlayingCard[];
  blackjackTotal?: number;
  blackjackDoubled?: boolean;
  blackjackOutcome?: "WIN" | "BLACKJACK" | "PUSH" | "LOSE";
}

export interface PublicCasinoRound {
  id: string;
  gameType: CasinoGameType;
  status: CasinoRoundStatus;
  createdById: string;
  lobbyEndsAt: string;
  graceEndsAt: string;
  phaseEndsAt: string | null;
  winningNumber?: number;
  winningColor?: "GREEN" | "RED" | "BLACK";
  winningIndex?: number;
  winningTarget?: WheelTarget;
  dealerCards?: PlayingCard[];
  dealerTotal?: number;
  dealerHoleHidden?: boolean;
  entries: PublicCasinoEntry[];
}

export function validateRouletteChips(raw: unknown): RouletteBetChip[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) return null;
  const validKinds = new Set<RouletteBetKind>([
    "RED",
    "BLACK",
    "EVEN",
    "ODD",
    "LOW",
    "HIGH",
    "DOZEN_1",
    "DOZEN_2",
    "DOZEN_3",
    "STRAIGHT",
  ]);
  const out: RouletteBetChip[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const kind = (item as RouletteBetChip).kind;
    const amount = Math.floor(Number((item as RouletteBetChip).amount || 0));
    if (!validKinds.has(kind) || !Number.isFinite(amount) || amount < 1) return null;
    if (kind === "STRAIGHT") {
      const num = Math.floor(Number((item as RouletteBetChip).num));
      if (!Number.isInteger(num) || num < 0 || num > 36) return null;
      out.push({ kind, num, amount });
    } else {
      out.push({ kind, amount });
    }
  }
  return out;
}

export function validateWheelChips(raw: unknown): WheelBetChip[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) return null;
  const validTargets = new Set<WheelTarget>([
    "1X",
    "2X",
    "5X",
    "10X",
    "25X",
    "JACKPOT",
  ]);
  const out: WheelBetChip[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const target = (item as WheelBetChip).target;
    const amount = Math.floor(Number((item as WheelBetChip).amount || 0));
    if (!validTargets.has(target) || !Number.isFinite(amount) || amount < 1) {
      return null;
    }
    out.push({ target, amount });
  }
  return out;
}

export function mergeRouletteChips(
  a: RouletteBetChip[],
  b: RouletteBetChip[]
): RouletteBetChip[] {
  const map = new Map<string, RouletteBetChip>();
  for (const chip of [...a, ...b]) {
    const key = chip.kind === "STRAIGHT" ? `STRAIGHT:${chip.num}` : chip.kind;
    const prev = map.get(key);
    if (prev) {
      prev.amount += chip.amount;
    } else {
      map.set(key, { ...chip });
    }
  }
  return Array.from(map.values());
}

export function mergeWheelChips(
  a: WheelBetChip[],
  b: WheelBetChip[]
): WheelBetChip[] {
  const map = new Map<WheelTarget, WheelBetChip>();
  for (const chip of [...a, ...b]) {
    const prev = map.get(chip.target);
    if (prev) {
      prev.amount += chip.amount;
    } else {
      map.set(chip.target, { ...chip });
    }
  }
  return Array.from(map.values());
}
