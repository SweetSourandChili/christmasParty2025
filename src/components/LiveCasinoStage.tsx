"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Coins, Dices, Sparkles, Timer } from "lucide-react";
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
  PublicCasinoRound,
  WHEEL_SEGMENT_STYLE,
  formatRouletteBetLabel,
} from "@/lib/casinoEngine";
import { playCardFlip, playCasinoWin } from "@/lib/soundFx";

interface CasinoApiResponse {
  serverNow: string;
  activeRound: PublicCasinoRound | null;
  lastFinished: PublicCasinoRound | null;
}

export default function LiveCasinoStage({
  onRoundSettled,
}: {
  onRoundSettled?: () => void;
}) {
  const [payload, setPayload] = useState<CasinoApiResponse | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const prevStatusRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchState = async () => {
      try {
        const res = await fetch("/api/games/casino", { cache: "no-store" });
        if (!res.ok || !active) return;
        const json = (await res.json()) as CasinoApiResponse;
        setPayload(json);
        if (json.serverNow) {
          setClockOffsetMs(new Date(json.serverNow).getTime() - Date.now());
        }
      } catch {
        // ignore transient poll errors
      }
    };

    fetchState();
    const pollMs = payload?.activeRound ? 1400 : 3500;
    const interval = setInterval(fetchState, pollMs);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [payload?.activeRound?.id, payload?.activeRound?.status]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const activeRound = payload?.activeRound ?? null;
  const lastFinished = payload?.lastFinished ?? null;

  useEffect(() => {
    const currKey = activeRound
      ? `${activeRound.id}:${activeRound.status}`
      : "IDLE";
    if (prevStatusRef.current && prevStatusRef.current !== currKey) {
      if (activeRound?.status === "PLAYING") {
        playCardFlip();
      } else if (activeRound?.status === "RESULT") {
        playCasinoWin();
        onRoundSettled?.();
      }
    }
    prevStatusRef.current = currKey;
  }, [activeRound?.id, activeRound?.status, onRoundSettled]);

  const syncedNow = nowMs + clockOffsetMs;
  const totalPool = activeRound
    ? activeRound.entries.reduce((s, e) => s + e.betAmount, 0)
    : 0;

  // MODE 1: IDLE CORNER READY DOCK
  if (!activeRound) {
    return (
      <div className="tv-casino-dock club-card p-3.5 xl:p-4 shadow-2xl border border-[#ECE9E1]/20 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 font-mono-code text-[10px] uppercase tracking-widest text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            CANLI MASA · HAZIR
          </div>
          <Dices className="w-4 h-4 text-[#E52E2D]" />
        </div>

        <p className="text-xs text-[#ECE9E1] leading-snug mb-3">
          Telefondan{" "}
          <strong className="text-[#E52E2D]">Oyunlar → Canlı Masa</strong> ile
          el aç, TV ekranı otomatik büyüyüp masayı kursun.
        </p>

        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-code">
          <span className="px-2 py-0.5 border border-[#E52E2D]/40 bg-[#E52E2D]/10 text-[#ECE9E1]">
            Rulet
          </span>
          <span className="px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-200">
            Blackjack 21
          </span>
          <span className="px-2 py-0.5 border border-amber-500/40 bg-amber-500/10 text-amber-200">
            Çarkıfelek 50x
          </span>
        </div>

        {lastFinished && (
          <div className="mt-3 pt-2.5 border-t border-[#ECE9E1]/10 text-[10px] font-mono-code text-[#9A968C] flex items-center justify-between gap-2">
            <span className="truncate">
              Son el: {CASINO_GAME_META[lastFinished.gameType].shortTr}
            </span>
            <span className="text-[#ECE9E1] shrink-0">
              {(() => {
                const top = [...lastFinished.entries].sort(
                  (a, b) => b.netDelta - a.netDelta
                )[0];
                if (!top) return "";
                return top.netDelta > 0
                  ? `${top.name} +${top.netDelta} KP`
                  : `${lastFinished.entries.length} oyuncu`;
              })()}
            </span>
          </div>
        )}
      </div>
    );
  }

  // MODE 2: CORNER LOBBY WITH 30s COUNTDOWN + GRACE WINDOW
  if (activeRound.status === "LOBBY") {
    const lobbyLeftSec = Math.max(
      0,
      Math.ceil((new Date(activeRound.lobbyEndsAt).getTime() - syncedNow) / 1000)
    );
    const graceLeftSec = Math.max(
      0,
      Math.ceil((new Date(activeRound.graceEndsAt).getTime() - syncedNow) / 1000)
    );
    const readyCount = activeRound.entries.filter((e) => e.isReady).length;
    const meta = CASINO_GAME_META[activeRound.gameType];

    return (
      <div className="tv-casino-lobby-dock club-card p-4 xl:p-5 shadow-[0_20px_60px_rgba(0,0,0,0.85)] border-2 border-[#E52E2D]/70 backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              YENİ MASA AÇILDI
            </div>
            <h3 className="font-serif-editorial text-2xl text-[#ECE9E1] leading-tight">
              {meta.labelTr}
            </h3>
          </div>

          <div className="text-right shrink-0">
            <div className="font-mono-code text-2xl font-bold text-[#FACC15] flex items-center gap-1 justify-end">
              <Timer className="w-4 h-4" />
              {lobbyLeftSec > 0 ? `${lobbyLeftSec}s` : `${graceLeftSec}s`}
            </div>
            <div className="font-mono-code text-[9px] uppercase text-[#9A968C]">
              {lobbyLeftSec > 0
                ? "KATILIM SÜRESİ"
                : "HAZIR BEKLENİYOR · GİRİŞ AÇIK"}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          {activeRound.entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#0E0E0D]/80 border border-[#ECE9E1]/10 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Avatar name={entry.name} avatarUrl={entry.avatarUrl} size="xs" />
                <span className="truncate font-medium text-[#ECE9E1]">
                  {entry.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono-code text-[11px]">
                <span className="text-[#ECE9E1] font-semibold">
                  {entry.betAmount} KP
                </span>
                {entry.isReady ? (
                  <span className="px-1.5 py-0.5 bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[9px] flex items-center gap-0.5">
                    <Check className="w-2.5 h-2.5" />
                    HAZIR
                  </span>
                ) : (
                  <span className="text-[#9A968C] text-[9px]">Bekliyor</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono-code text-[#9A968C] pt-1 border-t border-[#ECE9E1]/10">
          <span>
            Hazır: {readyCount}/{activeRound.entries.length} · Pot: {totalPool} KP
          </span>
          <span className="text-emerald-300">Oyunlar → Canlı Masa</span>
        </div>
      </div>
    );
  }

  // MODE 3: EXPANDED FULL-CENTER TV THEATER STAGE (PLAYING / SPINNING / RESULT)
  const phaseLeftSec = activeRound.phaseEndsAt
    ? Math.max(
        0,
        Math.ceil((new Date(activeRound.phaseEndsAt).getTime() - syncedNow) / 1000)
      )
    : 0;
  const meta = CASINO_GAME_META[activeRound.gameType];
  const anyWinner =
    activeRound.status === "RESULT" &&
    activeRound.entries.some((e) => e.netDelta > 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 xl:p-8">
      <WinConfettiBurst active={anyWinner} />
      <div className="casino-stage-expand w-full max-w-6xl club-card border-2 border-[#ECE9E1]/25 p-4 sm:p-6 xl:p-8 shadow-[0_30px_100px_rgba(0,0,0,0.95)] space-y-5 xl:space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Top Stage Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3.5 xl:pb-4 border-b border-[#ECE9E1]/15">
          <div>
            <div className="font-mono-code text-xs uppercase tracking-widest text-[#E52E2D] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E52E2D] animate-pulse" />
              KIKI CANLI MASA ·{" "}
              {activeRound.status === "PLAYING"
                ? "OYUNCULARIN SIRASI"
                : activeRound.status === "SPINNING"
                ? activeRound.gameType === "BLACKJACK"
                  ? "KRUPİYE KARTLARI AÇIYOR"
                  : "ÇARK DÖNÜYOR"
                : "EL SONUCU & ÖDEMELER"}
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl xl:text-5xl text-[#ECE9E1]">
              {meta.labelTr}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="font-mono-code text-[10px] uppercase text-[#9A968C]">
                TOPLAM MASA BAHİSİ
              </div>
              <div className="font-mono-code font-bold text-xl xl:text-2xl text-[#ECE9E1] flex items-center gap-1.5 justify-end">
                <Coins className="w-5 h-5 text-[#FACC15]" />
                {totalPool.toLocaleString()} KP
              </div>
            </div>
            {phaseLeftSec > 0 && (
              <div className="px-3.5 xl:px-4 py-1.5 xl:py-2 border border-[#FACC15]/50 bg-[#FACC15]/10 font-mono-code font-bold text-xl xl:text-2xl text-[#FACC15]">
                {phaseLeftSec}s
              </div>
            )}
          </div>
        </div>

        {/* Main Split Content */}
        <div className="tv-casino-split">
          {/* Game Visual Stage */}
          <div className="tv-casino-stage-col flex flex-col items-center justify-center py-2">
            {activeRound.gameType === "ROULETTE" && (
              <RouletteWheel
                roundId={activeRound.id}
                winningNumber={activeRound.winningNumber}
                spinning={activeRound.status === "SPINNING"}
                phaseEndsAt={activeRound.phaseEndsAt}
                clockOffsetMs={clockOffsetMs}
                size="lg"
                enableSound
              />
            )}

            {activeRound.gameType === "WHEEL" && (
              <FestiveWheel
                roundId={activeRound.id}
                winningIndex={activeRound.winningIndex}
                spinning={activeRound.status === "SPINNING"}
                phaseEndsAt={activeRound.phaseEndsAt}
                clockOffsetMs={clockOffsetMs}
                size="lg"
                enableSound
              />
            )}

            {activeRound.gameType === "BLACKJACK" && (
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
                enableSound
              />
            )}
          </div>

          {/* Right: Players, Bets & Final Winnings */}
          <div className="tv-casino-players-col space-y-3">
            <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C]">
              MASADAKİ OYUNCULAR ({activeRound.entries.length})
            </div>

            <div className="space-y-2.5 max-h-[46vh] xl:max-h-[420px] overflow-y-auto pr-1">
              {activeRound.entries.map((entry) => {
                const isResult = activeRound.status === "RESULT";
                const net = entry.netDelta;
                return (
                  <div
                    key={entry.id}
                    className={`p-3.5 border ${
                      isResult && net > 0
                        ? "border-emerald-400/70 bg-emerald-500/15"
                        : isResult && net === 0
                        ? "border-amber-400/50 bg-amber-500/10"
                        : isResult && net < 0
                        ? "border-[#E52E2D]/50 bg-[#E52E2D]/10"
                        : "border-[#ECE9E1]/15 bg-[#0E0E0D]/80"
                    } space-y-1.5`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={entry.name}
                          avatarUrl={entry.avatarUrl}
                          size="xs"
                        />
                        <span className="font-semibold text-sm text-[#ECE9E1] truncate">
                          {entry.name}
                        </span>
                      </div>

                      {isResult ? (
                        <span
                          className={`font-mono-code text-sm font-bold shrink-0 ${
                            net > 0
                              ? "text-emerald-300"
                              : net === 0
                              ? "text-amber-300"
                              : "text-[#f7a8a8]"
                          }`}
                        >
                          <AnimatedKpDelta target={net} />
                        </span>
                      ) : (
                        <span className="font-mono-code text-xs text-[#ECE9E1] shrink-0">
                          {entry.betAmount} KP
                        </span>
                      )}
                    </div>

                    {entry.rouletteChips && entry.rouletteChips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-code">
                        {entry.rouletteChips.map((c, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-[#1C1C19] border border-[#ECE9E1]/15 text-[#ECE9E1]"
                          >
                            {formatRouletteBetLabel(c)} · {c.amount} KP
                          </span>
                        ))}
                      </div>
                    )}

                    {entry.wheelChips && entry.wheelChips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-code">
                        {entry.wheelChips.map((c, idx) => {
                          const st = WHEEL_SEGMENT_STYLE[c.target];
                          return (
                            <span
                              key={idx}
                              className="px-2 py-0.5 border border-white/20 text-[#ECE9E1]"
                              style={{ backgroundColor: `${st.color}40` }}
                            >
                              {st.label} · {c.amount} KP
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
