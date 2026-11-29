export interface LedgerEntryItem {
  id: string;
  kind: "MISSION" | "FLASH" | "PREDICTION" | "CASINO" | "BOARD";
  label: string;
  delta: number;
  createdAt: string;
}

export interface UserPointsBreakdownInput {
  currentPoints: number;
  missionsAssigned: {
    id: string;
    status: string;
    pointsAwarded: number;
    createdAt: Date | string;
    template: { title: string };
  }[];
  missionsBusted: {
    id: string;
    createdAt: Date | string;
    template: { title: string };
    user: { name: string };
  }[];
  flashMissionClaims: {
    id: string;
    pointsAwarded: number;
    createdAt: Date | string;
    mission: { title: string };
  }[];
  boardNotes: {
    id: string;
    createdAt: Date | string;
  }[];
  predictionBets: {
    id: string;
    amount: number;
    payout: number;
    createdAt: Date | string;
    market: { question: string; status: string };
  }[];
  casinoEntries: {
    id: string;
    betAmount: number;
    payout: number;
    netDelta: number;
    createdAt: Date | string;
    round: { gameType: string; status: string; payoutsSettled: boolean };
  }[];
}

export interface UserPointsBreakdown {
  baseStart: number;
  missionsNet: number;
  flashMissionsTotal: number;
  boardBonus: number;
  predictionsNet: number;
  casinoNet: number;
  casinoPlays: number;
  expectedWithoutCasino: number;
  adjustmentDiff: number;
  recentLedger: LedgerEntryItem[];
}

export function computeUserPointsBreakdown(
  input: UserPointsBreakdownInput
): UserPointsBreakdown {
  const baseStart = 1000;
  const ledger: LedgerEntryItem[] = [];

  let missionsNet = 0;
  for (const m of input.missionsAssigned) {
    const pts = m.pointsAwarded || 0;
    missionsNet += pts;
    if (pts !== 0) {
      ledger.push({
        id: `m-${m.id}`,
        kind: "MISSION",
        label:
          m.status === "BUSTED"
            ? `Yakalandı: ${m.template.title}`
            : `Görev: ${m.template.title}`,
        delta: pts,
        createdAt: new Date(m.createdAt).toISOString(),
      });
    }
  }

  for (const b of input.missionsBusted) {
    missionsNet += 150;
    ledger.push({
      id: `bust-${b.id}`,
      kind: "MISSION",
      label: `İhbar İsabeti (${b.user.name} · ${b.template.title})`,
      delta: 150,
      createdAt: new Date(b.createdAt).toISOString(),
    });
  }

  let flashMissionsTotal = 0;
  for (const f of input.flashMissionClaims) {
    const pts = f.pointsAwarded || 0;
    flashMissionsTotal += pts;
    ledger.push({
      id: `f-${f.id}`,
      kind: "FLASH",
      label: `Flaş Görev: ${f.mission.title}`,
      delta: pts,
      createdAt: new Date(f.createdAt).toISOString(),
    });
  }

  const boardBonus = input.boardNotes.length > 0 ? 30 : 0;
  if (boardBonus > 0) {
    ledger.push({
      id: `board-${input.boardNotes[0].id}`,
      kind: "BOARD",
      label: "Mantar Pano İlk Not Bonusu",
      delta: 30,
      createdAt: new Date(input.boardNotes[0].createdAt).toISOString(),
    });
  }

  let predictionsNet = 0;
  for (const p of input.predictionBets) {
    const delta = (p.payout || 0) - (p.amount || 0);
    predictionsNet += delta;
    ledger.push({
      id: `pred-${p.id}`,
      kind: "PREDICTION",
      label: `İddia: ${p.market.question.slice(0, 48)}`,
      delta,
      createdAt: new Date(p.createdAt).toISOString(),
    });
  }

  let casinoNet = 0;
  for (const c of input.casinoEntries) {
    const delta = c.round.payoutsSettled ? c.netDelta : -c.betAmount;
    casinoNet += delta;
    ledger.push({
      id: `cas-${c.id}`,
      kind: "CASINO",
      label: `Canlı Masa (${c.round.gameType} · ${c.betAmount} KP bahis)`,
      delta,
      createdAt: new Date(c.createdAt).toISOString(),
    });
  }

  const expectedWithoutCasino = Math.max(
    0,
    baseStart + missionsNet + flashMissionsTotal + boardBonus + predictionsNet
  );
  const expectedTotal = Math.max(0, expectedWithoutCasino + casinoNet);
  const adjustmentDiff = input.currentPoints - expectedTotal;

  ledger.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    baseStart,
    missionsNet,
    flashMissionsTotal,
    boardBonus,
    predictionsNet,
    casinoNet,
    casinoPlays: input.casinoEntries.length,
    expectedWithoutCasino,
    adjustmentDiff,
    recentLedger: ledger.slice(0, 15),
  };
}
