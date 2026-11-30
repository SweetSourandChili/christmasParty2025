"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Coins,
  Dices,
  Hand,
  Loader2,
  LogOut,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Tv,
  Zap,
} from "lucide-react";
import Avatar from "@/components/Avatar";
import {
  AnimatedKpDelta,
  BlackjackTable,
  FestiveWheel,
  RouletteWheel,
  WinConfettiBurst,
} from "@/components/CasinoVisuals";
import {
  CASINO_GAME_META,
  CasinoGameType,
  CasinoLimitsMap,
  DEFAULT_CASINO_LIMITS,
  PublicCasinoRound,
  RouletteBetChip,
  RouletteBetKind,
  WHEEL_SEGMENT_STYLE,
  WheelBetChip,
  WheelTarget,
  formatRouletteBetLabel,
  getRouletteColor,
  mergeRouletteChips,
  mergeWheelChips,
} from "@/lib/casinoEngine";
import { playCardFlip, playCasinoWin, playCoinTick } from "@/lib/soundFx";

interface CasinoApiResponse {
  serverNow: string;
  activeRound: PublicCasinoRound | null;
  lastFinished: PublicCasinoRound | null;
  myPoints: number | null;
  canBailout: boolean;
  limits?: CasinoLimitsMap;
  currentUserId: string | null;
}

const STANDARD_AMOUNTS = [5, 10, 20, 25, 50, 75, 100, 150, 250, 500, 1000] as const;

function buildPresetAmounts(min: number, max: number): number[] {
  const set = new Set<number>([min, max]);
  for (const a of STANDARD_AMOUNTS) {
    if (a >= min && a <= max) set.add(a);
  }
  return Array.from(set).sort((a, b) => a - b).slice(0, 6);
}

const OUTSIDE_ROULETTE_OPTIONS: {
  kind: Exclude<RouletteBetKind, "STRAIGHT">;
  label: string;
  mult: string;
  tone: string;
}[] = [
  { kind: "RED", label: "Kırmızı", mult: "2x", tone: "border-[#E52E2D]/60 bg-[#E52E2D]/20" },
  { kind: "BLACK", label: "Siyah", mult: "2x", tone: "border-[#ECE9E1]/35 bg-black/60" },
  { kind: "ODD", label: "Tek", mult: "2x", tone: "border-[#ECE9E1]/20 bg-[#1C1C19]" },
  { kind: "EVEN", label: "Çift", mult: "2x", tone: "border-[#ECE9E1]/20 bg-[#1C1C19]" },
  { kind: "LOW", label: "1 – 18", mult: "2x", tone: "border-[#ECE9E1]/20 bg-[#1C1C19]" },
  { kind: "HIGH", label: "19 – 36", mult: "2x", tone: "border-[#ECE9E1]/20 bg-[#1C1C19]" },
  { kind: "DOZEN_1", label: "1 – 12", mult: "3x", tone: "border-amber-500/40 bg-amber-500/10" },
  { kind: "DOZEN_2", label: "13 – 24", mult: "3x", tone: "border-amber-500/40 bg-amber-500/10" },
  { kind: "DOZEN_3", label: "25 – 36", mult: "3x", tone: "border-amber-500/40 bg-amber-500/10" },
];

export default function LiveCasinoPanel({
  onPointsChange,
}: {
  onPointsChange?: (newPoints: number) => void;
}) {
  const [data, setData] = useState<CasinoApiResponse | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedGame, setSelectedGame] = useState<CasinoGameType>("ROULETTE");
  const [chipSize, setChipSize] = useState<number>(25);
  const [rouletteSlip, setRouletteSlip] = useState<RouletteBetChip[]>([]);
  const [wheelSlip, setWheelSlip] = useState<WheelBetChip[]>([]);
  const [bjAmount, setBjAmount] = useState<number>(50);
  const [showNumbers, setShowNumbers] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    | "JOIN"
    | "READY"
    | "START_NOW"
    | "LEAVE"
    | "HIT"
    | "STAND"
    | "DOUBLE"
    | "BAILOUT"
    | null
  >(null);
  const busy = pendingAction !== null;
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadState = async () => {
    try {
      const res = await fetch("/api/games/casino", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as CasinoApiResponse;
      setData(json);
      if (json.serverNow) {
        setClockOffsetMs(new Date(json.serverNow).getTime() - Date.now());
      }
      if (typeof json.myPoints === "number") {
        onPointsChange?.(json.myPoints);
      }
      if (json.activeRound?.status === "LOBBY") {
        setSelectedGame(json.activeRound.gameType);
      }
    } catch {
      // ignore transient poll failure
    }
  };

  useEffect(() => {
    loadState();
    const ms = data?.activeRound ? 1500 : 3500;
    const interval = setInterval(loadState, ms);
    return () => clearInterval(interval);
  }, [data?.activeRound?.id, data?.activeRound?.status]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const showToast = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const activeRound = data?.activeRound ?? null;
  const myEntry =
    activeRound && data?.currentUserId
      ? activeRound.entries.find((e) => e.userId === data.currentUserId) ?? null
      : null;

  const lockedGame: CasinoGameType | null =
    activeRound?.status === "LOBBY" ? activeRound.gameType : null;
  const activeTabGame = lockedGame ?? selectedGame;
  const allLimits = data?.limits || DEFAULT_CASINO_LIMITS;
  const activeLimit = allLimits[activeTabGame];
  const presetAmounts = buildPresetAmounts(activeLimit.min, activeLimit.max);

  useEffect(() => {
    setChipSize((prev) =>
      prev < activeLimit.min
        ? activeLimit.min
        : prev > activeLimit.max
        ? activeLimit.max
        : prev
    );
    setBjAmount((prev) =>
      prev < activeLimit.min
        ? activeLimit.min
        : prev > activeLimit.max
        ? activeLimit.max
        : prev
    );
  }, [activeLimit.min, activeLimit.max]);

  const syncedNow = nowMs + clockOffsetMs;

  const addRouletteChip = (kind: RouletteBetKind, num?: number) => {
    playCoinTick();
    setRouletteSlip((prev) =>
      mergeRouletteChips(prev, [{ kind, num, amount: chipSize }])
    );
  };

  const addWheelChip = (target: WheelTarget) => {
    playCoinTick();
    setWheelSlip((prev) =>
      mergeWheelChips(prev, [{ target, amount: chipSize }])
    );
  };

  const handleJoinOrAddBet = async () => {
    setPendingAction("JOIN");
    try {
      let body: Record<string, unknown> = { gameType: activeTabGame };
      if (activeTabGame === "ROULETTE") {
        body = { gameType: "ROULETTE", chips: rouletteSlip };
      } else if (activeTabGame === "WHEEL") {
        body = { gameType: "WHEEL", chips: wheelSlip };
      } else {
        body = { gameType: "BLACKJACK", amount: bjAmount };
      }

      const res = await fetch("/api/games/casino/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(false, json.error || "Bahis koyulamadı");
        return;
      }

      playCoinTick();
      setRouletteSlip([]);
      setWheelSlip([]);
      if (typeof json.myPoints === "number") {
        onPointsChange?.(json.myPoints);
      }
      await loadState();
      showToast(
        true,
        activeRound?.status === "LOBBY"
          ? "Bahsin masaya eklendi! İstersen hemen başlatabilirsin."
          : "Masa açıldı! 30 saniyelik lobi başladı — istersen hemen başlat."
      );
    } finally {
      setPendingAction(null);
    }
  };

  const handleAction = async (
    action: "READY" | "START_NOW" | "LEAVE" | "HIT" | "STAND" | "DOUBLE"
  ) => {
    if (!activeRound) return;
    setPendingAction(action);
    try {
      const res = await fetch("/api/games/casino/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundId: activeRound.id, action }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(false, json.error || "İşlem yapılamadı");
        return;
      }
      if (action === "HIT" || action === "DOUBLE") playCardFlip();
      if (typeof json.myPoints === "number") {
        onPointsChange?.(json.myPoints);
      }
      await loadState();
    } finally {
      setPendingAction(null);
    }
  };

  const handleBailout = async () => {
    setPendingAction("BAILOUT");
    try {
      const res = await fetch("/api/games/casino/bailout", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        showToast(false, json.error || "Bonus alınamadı");
        return;
      }
      playCasinoWin();
      if (typeof json.myPoints === "number") {
        onPointsChange?.(json.myPoints);
      }
      await loadState();
      showToast(true, `+${json.awarded} KP kurtarma bonusu hesabına tanımlandı!`);
    } finally {
      setPendingAction(null);
    }
  };

  const slipTotal =
    activeTabGame === "ROULETTE"
      ? rouletteSlip.reduce((s, c) => s + c.amount, 0)
      : activeTabGame === "WHEEL"
      ? wheelSlip.reduce((s, c) => s + c.amount, 0)
      : bjAmount;

  return (
    <div className="space-y-6">
      {/* Top Info & Bailout Strip */}
      <div className="club-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Dices className="w-5 h-5 text-[#E52E2D] shrink-0" />
          <div className="text-xs text-[#9A968C]">
            Telefondan masa aç veya katıl — oyun{" "}
            <strong className="text-[#ECE9E1]">Salondaki Canlı TV</strong>{" "}
            ekranında büyüyerek oynanır. Limit: {activeLimit.min}–{activeLimit.max} KP/el.
          </div>
        </div>
        <a
          href="/live-screen"
          target="_blank"
          className="btn-ghost text-xs py-1.5 px-3 shrink-0 flex items-center gap-1.5"
        >
          <Tv className="w-3.5 h-3.5" />
          TV Ekranını Aç
        </a>
      </div>

      {data?.canBailout && (
        <div className="p-4 border border-amber-400/50 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-amber-100">
            Bakiyen minimum bahis sınırının altına düştü! Günde 1 kez ücretsiz{" "}
            <strong>+200 KP Kurtarma Bonusu</strong> alabilirsin.
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleBailout}
            className="btn-chrome text-xs py-2 px-4 shrink-0 disabled:opacity-50 disabled:cursor-wait flex items-center gap-1.5"
          >
            {pendingAction === "BAILOUT" && (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            )}
            <span>
              {pendingAction === "BAILOUT"
                ? "Tanımlanıyor..."
                : "+200 KP Kurtarma Al"}
            </span>
          </button>
        </div>
      )}

      {toast && (
        <div
          className={`p-3 border text-xs font-mono-code ${
            toast.ok
              ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-200"
              : "border-[#E52E2D] bg-[#E52E2D]/15 text-[#f7a8a8]"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* LIVE ROUND LOBBY / PLAYING / SPINNING / RESULT CARD */}
      {activeRound && (
        <div className="club-card-crimson p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECE9E1]/15">
            <div>
              <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                {activeRound.status === "LOBBY"
                  ? "CANLI LOBİ AÇIK"
                  : activeRound.status === "PLAYING"
                  ? "OYUNCULARIN SIRASI"
                  : activeRound.status === "SPINNING"
                  ? "MASA OYNUYOR..."
                  : "EL TAMAMLANDI"}
              </div>
              <h2 className="font-serif-editorial text-3xl text-[#ECE9E1]">
                {CASINO_GAME_META[activeRound.gameType].labelTr}
              </h2>
            </div>

            {(() => {
              const targetIso =
                activeRound.status === "LOBBY"
                  ? new Date(activeRound.lobbyEndsAt).getTime() > syncedNow
                    ? activeRound.lobbyEndsAt
                    : activeRound.graceEndsAt
                  : activeRound.phaseEndsAt;
              if (!targetIso) return null;
              const secs = Math.max(
                0,
                Math.ceil((new Date(targetIso).getTime() - syncedNow) / 1000)
              );
              return (
                <div className="px-3.5 py-1.5 border border-[#FACC15]/50 bg-[#FACC15]/10 font-mono-code text-xl font-bold text-[#FACC15] flex items-center gap-1.5">
                  <Timer className="w-4 h-4" />
                  {secs}s
                </div>
              );
            })()}
          </div>

          {/* LOBBY VIEW */}
          {activeRound.status === "LOBBY" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeRound.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 p-2.5 bg-[#0E0E0D] border border-[#ECE9E1]/15 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar
                        name={entry.name}
                        avatarUrl={entry.avatarUrl}
                        size="xs"
                      />
                      <span className="truncate font-medium text-[#ECE9E1]">
                        {entry.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-code">
                      <span>{entry.betAmount} KP</span>
                      {entry.isReady ? (
                        <span className="text-emerald-300 text-[10px] border border-emerald-500/40 px-1.5 py-0.5">
                          HAZIR ✓
                        </span>
                      ) : (
                        <span className="text-[#9A968C] text-[10px]">
                          Bekliyor
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {myEntry ? (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction("READY")}
                    className={`flex-1 min-w-[150px] py-3 px-4 font-mono-code text-xs uppercase font-bold border transition cursor-pointer disabled:opacity-55 disabled:cursor-wait flex items-center justify-center gap-2 ${
                      myEntry.isReady
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                        : "bg-emerald-500 text-[#04110A] border-emerald-400 hover:bg-emerald-400"
                    }`}
                  >
                    {pendingAction === "READY" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>
                      {pendingAction === "READY"
                        ? "Güncelleniyor..."
                        : myEntry.isReady
                        ? "HAZIRIM ✓ (İptal Et)"
                        : "HAZIRIM — BAŞLATMAYA HAZIR"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction("START_NOW")}
                    className="btn-neon w-full sm:w-auto justify-center text-xs py-3 px-4 disabled:opacity-55 disabled:cursor-wait flex items-center gap-1.5"
                  >
                    {pendingAction === "START_NOW" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {pendingAction === "START_NOW"
                        ? "Başlatılıyor..."
                        : "Sabırsızım, hemen başlat"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction("LEAVE")}
                    className="btn-ghost w-full sm:w-auto justify-center text-xs py-3 px-3 text-[#f7a8a8] disabled:opacity-55 disabled:cursor-wait flex items-center gap-1.5"
                  >
                    {pendingAction === "LEAVE" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LogOut className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {pendingAction === "LEAVE" ? "Çıkılıyor..." : "Ayrıl (İade)"}
                    </span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-emerald-300 font-mono-code">
                  Geç kalmadın! Aşağıdan bahsini seçip bu masaya hemen katılabilirsin.
                </p>
              )}
            </div>
          )}

          {/* LIVE BLACKJACK TURN ON PHONE */}
          {activeRound.status !== "LOBBY" &&
            activeRound.gameType === "BLACKJACK" && (
              <div className="space-y-4">
                <BlackjackTable
                  roundId={activeRound.id}
                  dealerCards={activeRound.dealerCards || []}
                  dealerTotal={activeRound.dealerTotal}
                  dealerHoleHidden={activeRound.dealerHoleHidden}
                  revealDealer={
                    activeRound.status === "SPINNING" ||
                    activeRound.status === "RESULT"
                  }
                  isResult={activeRound.status === "RESULT"}
                  entries={activeRound.entries}
                  compact
                />

                {activeRound.status === "PLAYING" &&
                  myEntry?.handStatus === "ACTIVE" && (
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 pt-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction("HIT")}
                        className="py-3.5 px-2 sm:px-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-55 disabled:cursor-wait text-[#04110A] font-mono-code font-bold text-[11px] sm:text-xs uppercase cursor-pointer flex items-center justify-center gap-1"
                      >
                        {pendingAction === "HIT" ? (
                          <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        )}
                        {pendingAction === "HIT" ? "Çekiliyor" : "Kart Çek"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction("STAND")}
                        className="py-3.5 px-2 sm:px-3 bg-[#ECE9E1] hover:bg-white disabled:opacity-55 disabled:cursor-wait text-[#0E0E0D] font-mono-code font-bold text-[11px] sm:text-xs uppercase cursor-pointer flex items-center justify-center gap-1"
                      >
                        {pendingAction === "STAND" ? (
                          <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                        ) : (
                          <Hand className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        )}
                        {pendingAction === "STAND" ? "Bekle..." : "Kal"}
                      </button>
                      <button
                        type="button"
                        disabled={
                          busy ||
                          (myEntry.blackjackCards?.length || 0) !== 2 ||
                          (data?.myPoints ?? 0) < myEntry.betAmount
                        }
                        onClick={() => handleAction("DOUBLE")}
                        className="py-3.5 px-2 sm:px-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-wait text-[#0E0E0D] font-mono-code font-bold text-[11px] sm:text-xs uppercase cursor-pointer flex items-center justify-center gap-1"
                      >
                        {pendingAction === "DOUBLE" ? (
                          <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                        ) : (
                          <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        )}
                        {pendingAction === "DOUBLE" ? "Katlanıyor" : "2x Katla"}
                      </button>
                    </div>
                  )}
              </div>
            )}

          {/* SYNCED ROULETTE / WHEEL ON PHONE */}
          {activeRound.status !== "LOBBY" &&
            activeRound.gameType === "ROULETTE" && (
              <div className="flex flex-col items-center py-2">
                <RouletteWheel
                  roundId={activeRound.id}
                  winningNumber={activeRound.winningNumber}
                  spinning={activeRound.status === "SPINNING"}
                  phaseEndsAt={activeRound.phaseEndsAt}
                  clockOffsetMs={clockOffsetMs}
                  size="sm"
                />
              </div>
            )}

          {activeRound.status !== "LOBBY" &&
            activeRound.gameType === "WHEEL" && (
              <div className="flex flex-col items-center py-2">
                <FestiveWheel
                  roundId={activeRound.id}
                  winningIndex={activeRound.winningIndex}
                  spinning={activeRound.status === "SPINNING"}
                  phaseEndsAt={activeRound.phaseEndsAt}
                  clockOffsetMs={clockOffsetMs}
                  size="sm"
                />
              </div>
            )}

          {/* RESULT PAYOUT LIST ON PHONE */}
          {activeRound.status === "RESULT" && (
            <div className="space-y-2 pt-2 border-t border-[#ECE9E1]/15">
              <WinConfettiBurst
                active={Boolean(myEntry && myEntry.netDelta > 0)}
              />
              {activeRound.entries.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between text-xs font-mono-code px-3 py-2 bg-black/40 border border-[#ECE9E1]/10"
                >
                  <span className="text-[#ECE9E1]">{e.name}</span>
                  <span
                    className={`font-bold ${
                      e.netDelta > 0
                        ? "text-emerald-300"
                        : e.netDelta === 0
                        ? "text-amber-300"
                        : "text-[#f7a8a8]"
                    }`}
                  >
                    <AnimatedKpDelta target={e.netDelta} />
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BET BUILDER (Active when idle, or during LOBBY to join / add chips, or during RESULT to open next table) */}
      {(!activeRound ||
        activeRound.status === "LOBBY" ||
        activeRound.status === "RESULT") && (
        <div className="club-card p-5 sm:p-6 space-y-5">
          {/* Game Selector */}
          <div className="grid grid-cols-3 border border-[#ECE9E1]/20 divide-x divide-[#ECE9E1]/20">
            {(["ROULETTE", "BLACKJACK", "WHEEL"] as CasinoGameType[]).map(
              (gt) => {
                const disabled = Boolean(lockedGame && lockedGame !== gt);
                return (
                  <button
                    key={gt}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedGame(gt)}
                    className={`py-2.5 px-2 text-xs font-mono-code transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                      activeTabGame === gt
                        ? "bg-[#ECE9E1] text-[#0E0E0D] font-bold"
                        : "text-[#9A968C] hover:text-[#ECE9E1]"
                    }`}
                  >
                    {CASINO_GAME_META[gt].shortTr}
                  </button>
                );
              }
            )}
          </div>

          {/* Chip Selector for Roulette & Wheel */}
          {activeTabGame !== "BLACKJACK" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-mono-code text-[11px] uppercase text-[#9A968C]">
                FİŞ DEĞERİ:
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                {presetAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setChipSize(amt)}
                    className={`px-3.5 py-2 min-h-[40px] whitespace-nowrap shrink-0 text-xs font-mono-code font-bold border transition cursor-pointer ${
                      chipSize === amt
                        ? "border-[#FACC15] bg-[#FACC15] text-[#0E0E0D]"
                        : "border-[#ECE9E1]/20 text-[#ECE9E1] hover:border-[#ECE9E1]/50"
                    }`}
                  >
                    {amt} KP
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ROULETTE BOARD */}
          {activeTabGame === "ROULETTE" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {OUTSIDE_ROULETTE_OPTIONS.map((opt) => (
                  <button
                    key={opt.kind}
                    type="button"
                    onClick={() => addRouletteChip(opt.kind)}
                    className={`p-3 border ${opt.tone} text-left hover:brightness-125 transition cursor-pointer flex items-center justify-between`}
                  >
                    <span className="text-xs font-semibold text-[#ECE9E1]">
                      {opt.label}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#9A968C]">
                      {opt.mult}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => addRouletteChip("STRAIGHT", 0)}
                  className="px-4 py-2 border border-emerald-500/60 bg-emerald-600/20 text-xs font-mono-code font-bold text-emerald-200 cursor-pointer"
                >
                  Yeşil 0 (36x)
                </button>
                <button
                  type="button"
                  onClick={() => setShowNumbers((v) => !v)}
                  className="btn-ghost text-xs py-2 px-3"
                >
                  {showNumbers
                    ? "Sayı Tablosunu Gizle"
                    : "Tek Sayı Seç (1–36 · 36x)"}
                </button>
              </div>

              {showNumbers && (
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 p-3 bg-black/40 border border-[#ECE9E1]/15">
                  {Array.from({ length: 36 }, (_, idx) => idx + 1).map((n) => {
                    const col = getRouletteColor(n);
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => addRouletteChip("STRAIGHT", n)}
                        className={`py-2.5 min-h-[40px] font-mono-code text-xs font-bold border cursor-pointer ${
                          col === "RED"
                            ? "bg-[#DC2626]/30 border-[#DC2626]/60 text-white"
                            : "bg-black/75 border-white/25 text-[#ECE9E1]"
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              )}

              {rouletteSlip.length > 0 && (
                <div className="p-3 bg-[#0E0E0D] border border-[#ECE9E1]/20 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono-code text-[#9A968C]">
                    <span>KUPONUN ({slipTotal} KP)</span>
                    <button
                      type="button"
                      onClick={() => setRouletteSlip([])}
                      className="text-[#E52E2D] flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Temizle
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rouletteSlip.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-[#1C1C19] border border-[#ECE9E1]/20 text-xs font-mono-code text-[#ECE9E1]"
                      >
                        {formatRouletteBetLabel(c)} · {c.amount} KP
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WHEEL BOARD */}
          {activeTabGame === "WHEEL" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(
                  ["1X", "2X", "5X", "10X", "25X", "JACKPOT"] as WheelTarget[]
                ).map((target) => {
                  const st = WHEEL_SEGMENT_STYLE[target];
                  return (
                    <button
                      key={target}
                      type="button"
                      onClick={() => addWheelChip(target)}
                      className="p-3.5 border border-white/25 text-left hover:brightness-110 transition cursor-pointer flex items-center justify-between"
                      style={{ backgroundColor: `${st.color}28`, borderColor: st.color }}
                    >
                      <span className="font-mono-code font-bold text-base text-[#ECE9E1]">
                        {st.label}
                      </span>
                      <span className="font-mono-code text-[11px] text-[#ECE9E1]/80">
                        {st.grossMultiplier}x toplam
                      </span>
                    </button>
                  );
                })}
              </div>

              {wheelSlip.length > 0 && (
                <div className="p-3 bg-[#0E0E0D] border border-[#ECE9E1]/20 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono-code text-[#9A968C]">
                    <span>SEÇİMLERİN ({slipTotal} KP)</span>
                    <button
                      type="button"
                      onClick={() => setWheelSlip([])}
                      className="text-[#E52E2D] flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Temizle
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {wheelSlip.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-[#1C1C19] border border-[#ECE9E1]/20 text-xs font-mono-code text-[#ECE9E1]"
                      >
                        {WHEEL_SEGMENT_STYLE[c.target].label} · {c.amount} KP
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BLACKJACK WAGER */}
          {activeTabGame === "BLACKJACK" && (
            <div className="space-y-3">
              <div className="font-mono-code text-[11px] uppercase text-[#9A968C]">
                BLACKJACK EL BAHİSİ (KAZANÇ 2x · BLACKJACK 2.5x):
              </div>
              <div className="flex flex-wrap gap-2">
                {presetAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      playCoinTick();
                      setBjAmount(amt);
                    }}
                    className={`px-3.5 py-2 text-xs font-mono-code font-bold border transition cursor-pointer ${
                      bjAmount === amt
                        ? "border-emerald-400 bg-emerald-500 text-[#04110A]"
                        : "border-[#ECE9E1]/20 text-[#ECE9E1]"
                    }`}
                  >
                    {amt} KP
                  </button>
                ))}
              </div>
            </div>
          )}

          {slipTotal > activeLimit.max && (
            <div className="text-xs font-mono-code text-[#f7a8a8]">
              Bu oyunda el başına en fazla {activeLimit.max} KP basabilirsin (kupon: {slipTotal} KP).
            </div>
          )}

          <button
            type="button"
            disabled={
              busy ||
              slipTotal < activeLimit.min ||
              slipTotal > activeLimit.max ||
              (typeof data?.myPoints === "number" && data.myPoints < slipTotal)
            }
            onClick={handleJoinOrAddBet}
            className="btn-neon w-full py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-wait"
          >
            {pendingAction === "JOIN" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Coins className="w-4 h-4" />
            )}
            <span>
              {pendingAction === "JOIN"
                ? "Masaya İşleniyor..."
                : activeRound?.status === "LOBBY"
                ? myEntry
                  ? `Masaya +${slipTotal} KP Bahis Ekle`
                  : `${CASINO_GAME_META[activeTabGame].shortTr} Masasına Gir (${slipTotal} KP)`
                : `${CASINO_GAME_META[activeTabGame].shortTr} Masasını Aç (${slipTotal} KP)`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
