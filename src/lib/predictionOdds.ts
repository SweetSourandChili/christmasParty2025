export const VIRTUAL_OPTION_SEED = 150;
export const MIN_ODDS = 1.1;
export const MAX_ODDS = 12.0;

export interface OddsOptionInput {
  id: string;
  label: string;
}

export interface OddsBetInput {
  optionId: string;
  amount: number;
}

export interface ComputedOptionOdds {
  id: string;
  label: string;
  pool: number;
  bettors: number;
  pct: number;
  multiplier: number;
}

function clampMultiplier(val: number): number {
  const clamped = Math.max(MIN_ODDS, Math.min(MAX_ODDS, val));
  return Math.round(clamped * 100) / 100;
}

/**
 * Dynamic parimutuel odds with virtual market maker seed liquidity:
 * Adding weight to one option pushes its multiplier down smoothly toward 1.1x
 * while lifting underdogs higher (up to 12.0x).
 */
export function computePredictionMarketOdds(
  options: OddsOptionInput[],
  bets: OddsBetInput[],
  seedPerOption = VIRTUAL_OPTION_SEED
): ComputedOptionOdds[] {
  if (options.length === 0) return [];

  const totalRealPool = bets.reduce((s, b) => s + Math.max(0, b.amount), 0);
  const effectiveTotal = totalRealPool + options.length * seedPerOption;

  return options.map((opt) => {
    const optBets = bets.filter((b) => b.optionId === opt.id);
    const optPool = optBets.reduce((s, b) => s + Math.max(0, b.amount), 0);
    const effectiveOpt = optPool + seedPerOption;
    const rawMultiplier = effectiveOpt > 0 ? effectiveTotal / effectiveOpt : options.length;
    const pct = totalRealPool > 0 ? Math.round((optPool / totalRealPool) * 100) : 0;

    return {
      id: opt.id,
      label: opt.label,
      pool: optPool,
      bettors: optBets.length,
      pct,
      multiplier: clampMultiplier(rawMultiplier),
    };
  });
}

export function previewBetImpact(
  options: OddsOptionInput[],
  bets: OddsBetInput[],
  targetOptionId: string,
  betAmount: number
): { beforeMultiplier: number; afterMultiplier: number; estimatedPayout: number } {
  const before = computePredictionMarketOdds(options, bets).find(
    (o) => o.id === targetOptionId
  );
  const cleanAmt = Math.max(0, Math.floor(betAmount || 0));
  const after = computePredictionMarketOdds(options, [
    ...bets,
    ...(cleanAmt > 0 ? [{ optionId: targetOptionId, amount: cleanAmt }] : []),
  ]).find((o) => o.id === targetOptionId);

  const beforeMultiplier = before?.multiplier ?? options.length;
  const afterMultiplier = after?.multiplier ?? beforeMultiplier;

  return {
    beforeMultiplier,
    afterMultiplier,
    estimatedPayout: Math.round(cleanAmt * afterMultiplier),
  };
}

export function calculateResolvedPredictionPayout(
  betAmount: number,
  winningMultiplier: number
): number {
  return Math.max(betAmount, Math.round(betAmount * winningMultiplier));
}
