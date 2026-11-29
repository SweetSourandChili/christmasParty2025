"use client";

import { useEffect, useRef, useState } from "react";
import {
  CASINO_SPIN_MS,
  PlayingCard,
  PublicCasinoEntry,
  ROULETTE_WHEEL_ORDER,
  WHEEL_SEGMENTS,
  WHEEL_SEGMENT_STYLE,
  evaluateBlackjackHand,
  getRouletteColor,
} from "@/lib/casinoEngine";
import {
  computeRouletteFrame,
  computeWheelFrame,
} from "@/lib/casinoAnimation";
import { playCardFlip, playWheelTick } from "@/lib/soundFx";

const SPIN_DURATION_MS = 6800;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSector(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p3 = polarToCartesian(cx, cy, rInner, startDeg);
  const p4 = polarToCartesian(cx, cy, rInner, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? "0" : "1";
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function RouletteWheel({
  roundId,
  winningNumber,
  spinning,
  phaseEndsAt,
  clockOffsetMs = 0,
  size = "lg",
  enableSound = false,
}: {
  roundId: string;
  winningNumber?: number;
  spinning: boolean;
  phaseEndsAt?: string | null;
  clockOffsetMs?: number;
  size?: "sm" | "lg";
  enableSound?: boolean;
}) {
  const [frame, setFrame] = useState(() =>
    computeRouletteFrame(
      spinning ? 0 : 1,
      winningNumber ?? 0
    )
  );
  const lastTickRef = useRef(-1);
  const clockOffsetRef = useRef(clockOffsetMs);
  clockOffsetRef.current = clockOffsetMs;
  const spinStartRef = useRef<{ roundId: string; startMs: number } | null>(null);

  useEffect(() => {
    if (winningNumber === undefined || winningNumber === null) {
      setFrame(computeRouletteFrame(0, 0));
      spinStartRef.current = null;
      return;
    }

    if (!spinning) {
      setFrame(computeRouletteFrame(1, winningNumber));
      return;
    }

    const offset = clockOffsetRef.current;
    const nowSynced = Date.now() + offset;
    if (!spinStartRef.current || spinStartRef.current.roundId !== roundId) {
      const endMs = phaseEndsAt ? new Date(phaseEndsAt).getTime() : 0;
      const rawSpinStart = endMs > 0 ? endMs - CASINO_SPIN_MS : nowSynced;
      spinStartRef.current = {
        roundId,
        startMs: Math.max(nowSynced - SPIN_DURATION_MS * 0.75, rawSpinStart),
      };
      lastTickRef.current = -1;
    }
    const startMs = spinStartRef.current.startMs;

    let rafId = 0;
    const loop = () => {
      const elapsed = Date.now() + clockOffsetRef.current - startMs;
      const progress = Math.max(0, Math.min(1, elapsed / SPIN_DURATION_MS));
      const next = computeRouletteFrame(progress, winningNumber);
      setFrame(next);

      if (enableSound && !next.settled && next.tickStep - lastTickRef.current >= 4) {
        lastTickRef.current = next.tickStep;
        playWheelTick();
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [roundId, winningNumber, spinning, phaseEndsAt, enableSound]);

  const dim = size === "lg" ? 360 : 240;
  const sectorSpan = 360 / 37;
  const winColor =
    winningNumber !== undefined ? getRouletteColor(winningNumber) : null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative flex items-center justify-center"
        style={{ width: dim, height: dim }}
      >
        {/* Top brass indicator needle */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-20"
          style={{
            width: 0,
            height: 0,
            borderLeft: "10px solid transparent",
            borderRight: "10px solid transparent",
            borderTop: "18px solid #FACC15",
            filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.9))",
          }}
        />

        {/* Rotating 37-pocket wheel */}
        <svg
          viewBox="0 0 340 340"
          className="w-full h-full drop-shadow-[0_12px_36px_rgba(0,0,0,0.8)]"
          style={{
            transform: `rotate(${frame.wheelDeg}deg)`,
            willChange: "transform",
          }}
        >
          <circle
            cx="170"
            cy="170"
            r="168"
            fill="#3B1D14"
            stroke="#D4AF37"
            strokeWidth="3"
          />
          <circle
            cx="170"
            cy="170"
            r="153"
            fill="#18120E"
            stroke="#785A28"
            strokeWidth="1.5"
          />

          {ROULETTE_WHEEL_ORDER.map((num, idx) => {
            const start = idx * sectorSpan - sectorSpan / 2;
            const end = start + sectorSpan;
            const color = getRouletteColor(num);
            const isWinPocket = frame.settled && winningNumber === num;
            const fill =
              color === "GREEN"
                ? "#16A34A"
                : color === "RED"
                ? "#DC2626"
                : "#141413";
            const labelPt = polarToCartesian(170, 170, 130, idx * sectorSpan);

            return (
              <g key={num}>
                <path
                  d={describeSector(170, 170, 146, 98, start, end)}
                  fill={fill}
                  stroke={isWinPocket ? "#FACC15" : "#D4AF37"}
                  strokeWidth={isWinPocket ? "2.4" : "0.8"}
                />
                {isWinPocket && (
                  <path
                    d={describeSector(170, 170, 146, 98, start, end)}
                    fill="rgba(250,204,21,0.28)"
                  />
                )}
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  fill="#F9F7F2"
                  fontSize="8.5"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${idx * sectorSpan}, ${labelPt.x}, ${labelPt.y})`}
                >
                  {num}
                </text>
              </g>
            );
          })}

          {/* Metallic diamond ball deflectors on rim */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const pt = polarToCartesian(170, 170, 159, deg);
            return (
              <circle
                key={deg}
                cx={pt.x}
                cy={pt.y}
                r="2.4"
                fill="#FDE047"
              />
            );
          })}

          {/* Inner brass turret */}
          <circle
            cx="170"
            cy="170"
            r="96"
            fill="#0E0E0D"
            stroke="#D4AF37"
            strokeWidth="2"
          />
          <circle
            cx="170"
            cy="170"
            r="54"
            fill="#1C1915"
            stroke="#D4AF37"
            strokeWidth="1.5"
          />
          <line
            x1="170"
            y1="116"
            x2="170"
            y2="224"
            stroke="#D4AF37"
            strokeWidth="3"
          />
          <line
            x1="116"
            y1="170"
            x2="224"
            y2="170"
            stroke="#D4AF37"
            strokeWidth="3"
          />
          <circle cx="170" cy="170" r="14" fill="#D4AF37" />
        </svg>

        {/* Orbiting ivory roulette ball */}
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            transform: `rotate(${frame.ballDeg}deg)`,
            willChange: "transform",
          }}
        >
          <div
            className="absolute left-1/2 top-1/2 rounded-full bg-[#FFFDF7] border border-black/30 shadow-[0_0_12px_rgba(255,255,255,0.95)]"
            style={{
              width: size === "lg" ? 13 : 9,
              height: size === "lg" ? 13 : 9,
              transform: `translate(-50%, calc(-50% - ${Math.round(
                dim * frame.ballRadiusFactor
              )}px))`,
            }}
          />
        </div>
      </div>

      {winningNumber !== undefined && frame.settled && (
        <div
          className={`px-5 py-1.5 font-mono-code font-bold tracking-wider text-sm border animate-pulse ${
            winColor === "GREEN"
              ? "bg-emerald-600/25 border-emerald-400 text-emerald-200"
              : winColor === "RED"
              ? "bg-[#E52E2D]/25 border-[#E52E2D] text-[#FFD4D4]"
              : "bg-black/70 border-[#ECE9E1]/50 text-[#ECE9E1]"
          }`}
        >
          SONUÇ: {winningNumber} ·{" "}
          {winColor === "GREEN"
            ? "YEŞİL 0"
            : winColor === "RED"
            ? "KIRMIZI"
            : "SİYAH"}
        </div>
      )}
    </div>
  );
}

export function FestiveWheel({
  roundId,
  winningIndex,
  spinning,
  phaseEndsAt,
  clockOffsetMs = 0,
  size = "lg",
  enableSound = false,
}: {
  roundId: string;
  winningIndex?: number;
  spinning: boolean;
  phaseEndsAt?: string | null;
  clockOffsetMs?: number;
  size?: "sm" | "lg";
  enableSound?: boolean;
}) {
  const [frame, setFrame] = useState(() =>
    computeWheelFrame(spinning ? 0 : 1, winningIndex ?? 0)
  );
  const lastPegRef = useRef(-1);
  const clockOffsetRef = useRef(clockOffsetMs);
  clockOffsetRef.current = clockOffsetMs;
  const spinStartRef = useRef<{ roundId: string; startMs: number } | null>(null);

  useEffect(() => {
    if (winningIndex === undefined || winningIndex === null) {
      setFrame(computeWheelFrame(0, 0));
      spinStartRef.current = null;
      return;
    }

    if (!spinning) {
      setFrame(computeWheelFrame(1, winningIndex));
      return;
    }

    const offset = clockOffsetRef.current;
    const nowSynced = Date.now() + offset;
    if (!spinStartRef.current || spinStartRef.current.roundId !== roundId) {
      const endMs = phaseEndsAt ? new Date(phaseEndsAt).getTime() : 0;
      const rawSpinStart = endMs > 0 ? endMs - CASINO_SPIN_MS : nowSynced;
      spinStartRef.current = {
        roundId,
        startMs: Math.max(nowSynced - SPIN_DURATION_MS * 0.75, rawSpinStart),
      };
      lastPegRef.current = -1;
    }
    const startMs = spinStartRef.current.startMs;

    let rafId = 0;
    const loop = () => {
      const elapsed = Date.now() + clockOffsetRef.current - startMs;
      const progress = Math.max(0, Math.min(1, elapsed / SPIN_DURATION_MS));
      const next = computeWheelFrame(progress, winningIndex);
      setFrame(next);

      if (enableSound && !next.settled && next.pegIndex - lastPegRef.current >= 3) {
        lastPegRef.current = next.pegIndex;
        playWheelTick();
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [roundId, winningIndex, spinning, phaseEndsAt, enableSound]);

  const dim = size === "lg" ? 390 : 280;
  const sectorSpan = 360 / WHEEL_SEGMENTS.length;
  const winTarget =
    winningIndex !== undefined ? WHEEL_SEGMENTS[winningIndex] : undefined;
  const winStyle = winTarget ? WHEEL_SEGMENT_STYLE[winTarget] : null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative flex items-center justify-center"
        style={{ width: dim, height: dim }}
      >
        {/* Physical flexing golden flapper — centered dead-on 12 o'clock without double translate */}
        <div
          className="absolute -top-1 left-1/2 z-20"
          style={{
            width: 0,
            height: 0,
            marginLeft: -12,
            borderLeft: "12px solid transparent",
            borderRight: "12px solid transparent",
            borderTop: "24px solid #FACC15",
            filter: "drop-shadow(0 3px 8px rgba(0,0,0,0.9))",
            transformOrigin: "12px 0",
            transform: `rotate(${frame.flapperAngleDeg}deg)`,
          }}
        />

        <svg
          viewBox="0 0 340 340"
          className="w-full h-full drop-shadow-[0_12px_36px_rgba(0,0,0,0.85)]"
          style={{
            transform: `rotate(${frame.wheelDeg}deg)`,
            willChange: "transform",
          }}
        >
          <circle
            cx="170"
            cy="170"
            r="168"
            fill="#18181B"
            stroke="#FACC15"
            strokeWidth="4"
          />

          {WHEEL_SEGMENTS.map((seg, idx) => {
            const start = idx * sectorSpan - sectorSpan / 2;
            const end = start + sectorSpan;
            const st = WHEEL_SEGMENT_STYLE[seg];
            const isWinWedge = frame.settled && winningIndex === idx;
            const textPt = polarToCartesian(170, 170, 128, idx * sectorSpan);
            const pegPt = polarToCartesian(170, 170, 160, start);

            return (
              <g key={idx}>
                <path
                  d={describeSector(170, 170, 155, 52, start, end)}
                  fill={st.color}
                  stroke={isWinWedge ? "#FFFFFF" : "#0E0E0D"}
                  strokeWidth={isWinWedge ? "2.1" : "1"}
                />
                {isWinWedge && (
                  <path
                    d={describeSector(170, 170, 155, 52, start, end)}
                    fill="rgba(255,255,255,0.22)"
                  />
                )}
                <text
                  x={textPt.x}
                  y={textPt.y}
                  fill={st.text}
                  fontSize={seg === "JACKPOT" ? "6.2" : "7.2"}
                  fontWeight="800"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${idx * sectorSpan - 90}, ${textPt.x}, ${textPt.y})`}
                >
                  {st.label}
                </text>
                <circle cx={pegPt.x} cy={pegPt.y} r="1.9" fill="#FDE047" />
              </g>
            );
          })}

          <circle
            cx="170"
            cy="170"
            r="50"
            fill="#0E0E0D"
            stroke="#FACC15"
            strokeWidth="3"
          />
          <text
            x="170"
            y="170"
            fill="#FACC15"
            fontSize="13"
            fontWeight="800"
            textAnchor="middle"
            dominantBaseline="central"
          >
            KIKI ’27
          </text>
        </svg>
      </div>

      {winStyle && frame.settled && (
        <div
          className="px-5 py-1.5 font-mono-code font-bold tracking-wider text-sm border animate-pulse"
          style={{
            backgroundColor: `${winStyle.color}33`,
            borderColor: winStyle.color,
            color: "#ECE9E1",
          }}
        >
          ÇARK DURDU: {winStyle.label}{" "}
          {winTarget === "JACKPOT" ? "· BÜYÜK İKRAMİYE!" : ""}
        </div>
      )}
    </div>
  );
}

const SUIT_META: Record<string, { symbol: string; isRed: boolean }> = {
  S: { symbol: "♠", isRed: false },
  C: { symbol: "♣", isRed: false },
  H: { symbol: "♥", isRed: true },
  D: { symbol: "♦", isRed: true },
};

export function PlayingCardView({
  card,
  compact = false,
  delayMs = 0,
  flipReveal = false,
}: {
  card: PlayingCard;
  compact?: boolean;
  delayMs?: number;
  flipReveal?: boolean;
}) {
  const animClass = flipReveal ? "card-flip-reveal" : "card-deal-in";

  if (card.rank === "?" || card.suit === "?") {
    return (
      <div
        style={{ animationDelay: `${delayMs}ms` }}
        className={`${animClass} ${
          compact ? "w-11 h-16" : "w-14 h-20 sm:w-16 sm:h-24"
        } rounded border-2 border-[#E52E2D]/70 bg-[#181414] flex items-center justify-center shadow-md select-none`}
      >
        <div className="w-4/5 h-4/5 border border-[#ECE9E1]/25 flex items-center justify-center text-[9px] font-mono-code text-[#E52E2D] font-bold">
          ’27
        </div>
      </div>
    );
  }

  const meta = SUIT_META[card.suit] || SUIT_META.S;

  return (
    <div
      style={{ animationDelay: `${delayMs}ms` }}
      className={`${animClass} ${
        compact
          ? "w-11 h-16 px-1 py-0.5 text-xs"
          : "w-14 h-20 sm:w-16 sm:h-24 px-1.5 py-1 text-sm"
      } rounded bg-[#FAF8F2] border border-black/25 shadow-md flex flex-col justify-between select-none ${
        meta.isRed ? "text-[#DC2626]" : "text-[#141412]"
      }`}
    >
      <div className="font-mono-code font-bold leading-none">
        {card.rank}
        <span className="ml-0.5 text-[10px]">{meta.symbol}</span>
      </div>
      <div className="text-center text-lg sm:text-2xl leading-none">
        {meta.symbol}
      </div>
      <div className="font-mono-code font-bold leading-none self-end rotate-180">
        {card.rank}
      </div>
    </div>
  );
}

export function BlackjackTable({
  roundId,
  dealerCards,
  dealerTotal,
  dealerHoleHidden,
  revealDealer = false,
  isResult = false,
  entries,
  compact = false,
  enableSound = false,
}: {
  roundId?: string;
  dealerCards: PlayingCard[];
  dealerTotal?: number;
  dealerHoleHidden?: boolean;
  revealDealer?: boolean;
  isResult?: boolean;
  entries: PublicCasinoEntry[];
  compact?: boolean;
  enableSound?: boolean;
}) {
  const [visibleDealerCount, setVisibleDealerCount] = useState(
    dealerHoleHidden ? dealerCards.length : isResult ? dealerCards.length : 1
  );
  const revealedRoundRef = useRef<string | null>(null);

  useEffect(() => {
    if (dealerHoleHidden) {
      revealedRoundRef.current = null;
      setVisibleDealerCount(dealerCards.length);
      return;
    }

    if (!revealDealer || isResult || revealedRoundRef.current === (roundId || "bj")) {
      setVisibleDealerCount(dealerCards.length);
      if (revealDealer || isResult) {
        revealedRoundRef.current = roundId || "bj";
      }
      return;
    }

    // Dealer opens LAST card-by-card after all players finish
    const key = roundId || "bj";
    setVisibleDealerCount(1);
    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(
      setTimeout(() => {
        setVisibleDealerCount(Math.min(2, dealerCards.length));
        if (enableSound) playCardFlip();
        if (dealerCards.length <= 2) {
          revealedRoundRef.current = key;
        }
      }, 350)
    );

    for (let i = 2; i < dealerCards.length; i++) {
      const target = i + 1;
      timers.push(
        setTimeout(() => {
          setVisibleDealerCount(target);
          if (enableSound) playCardFlip();
          if (target === dealerCards.length) {
            revealedRoundRef.current = key;
          }
        }, 350 + (i - 1) * 600)
      );
    }

    return () => timers.forEach(clearTimeout);
  }, [roundId, dealerCards.length, dealerHoleHidden, revealDealer, isResult, enableSound]);

  const shownDealerCards: PlayingCard[] = dealerHoleHidden
    ? dealerCards
    : dealerCards.length >= 2 && visibleDealerCount === 1
    ? [dealerCards[0], { rank: "?", suit: "?" }]
    : dealerCards.slice(0, visibleDealerCount);

  const visibleEval = evaluateBlackjackHand(shownDealerCards);
  const displayDealerTotal = dealerHoleHidden
    ? dealerTotal ?? visibleEval.total
    : visibleEval.total;
  const dealerWaitingSecond = !dealerHoleHidden && visibleDealerCount === 1 && dealerCards.length >= 2;

  return (
    <div className="w-full space-y-5">
      {/* Dealer hand */}
      <div className="p-4 border border-emerald-500/35 bg-[#082419]/80 flex flex-col items-center gap-2.5">
        <div className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest text-emerald-300">
          <span>KRUPİYE (KIKI KASA)</span>
          <span className="px-2 py-0.5 bg-black/50 border border-emerald-400/40 text-white font-bold">
            {displayDealerTotal}
            {dealerHoleHidden || dealerWaitingSecond ? " + ?" : ""}
            {!dealerHoleHidden &&
              visibleDealerCount >= dealerCards.length &&
              displayDealerTotal > 21
              ? " · PATLADI"
              : ""}
          </span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {shownDealerCards.map((c, idx) => (
            <PlayingCardView
              key={`${roundId || "bj"}-d-${idx}-${c.rank}${c.suit}`}
              card={c}
              compact={compact}
              delayMs={idx * 90}
              flipReveal={!dealerHoleHidden && idx >= 1}
            />
          ))}
        </div>
      </div>

      {/* Players grid */}
      <div
        className={`grid gap-3 ${
          entries.length === 1
            ? "grid-cols-1"
            : entries.length === 2
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {entries.map((entry) => {
          const bust = entry.handStatus === "BUST";
          const bj = entry.handStatus === "BLACKJACK";
          const active = entry.handStatus === "ACTIVE";
          return (
            <div
              key={entry.id}
              className={`p-3.5 border transition-all ${
                bj
                  ? "border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(250,204,21,0.25)]"
                  : bust
                  ? "border-[#E52E2D]/70 bg-[#E52E2D]/10 seat-bust-shake"
                  : active
                  ? "border-emerald-400/80 bg-emerald-500/10"
                  : "border-[#ECE9E1]/20 bg-black/35"
              } space-y-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-[#ECE9E1] truncate">
                  {entry.name}
                  {entry.blackjackDoubled && (
                    <span className="ml-1.5 text-[10px] font-mono-code text-amber-300">
                      (2x)
                    </span>
                  )}
                </div>
                <span className="font-mono-code text-xs px-2 py-0.5 border border-[#ECE9E1]/20 text-[#ECE9E1]">
                  {entry.blackjackTotal ?? 0}
                  {bj
                    ? " · BJ!"
                    : bust
                    ? " · PATLADI"
                    : entry.handStatus === "STAND"
                    ? " · KALDI"
                    : " · SIRA"}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(entry.blackjackCards || []).map((c, i) => (
                  <PlayingCardView
                    key={`${entry.id}-c-${i}-${c.rank}${c.suit}`}
                    card={c}
                    compact={compact}
                    delayMs={i * 110}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono-code text-[#9A968C]">
                <span>Bahis: {entry.betAmount} KP</span>
                {entry.blackjackOutcome && (
                  <span
                    className={`font-bold ${
                      entry.netDelta > 0
                        ? "text-emerald-300"
                        : entry.netDelta === 0
                        ? "text-amber-300"
                        : "text-[#f7a8a8]"
                    }`}
                  >
                    {entry.netDelta > 0
                      ? `+${entry.netDelta} KP`
                      : entry.netDelta === 0
                      ? "BERABERE"
                      : `${entry.netDelta} KP`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const CONFETTI_PALETTE = [
  "#FACC15",
  "#10B981",
  "#E52E2D",
  "#38BDF8",
  "#A855F7",
  "#F9F7F2",
];

export function WinConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {Array.from({ length: 28 }, (_, idx) => {
        const leftPct = ((idx * 37) % 92) + 4;
        const delay = (idx % 7) * 80;
        const dx = ((idx % 5) - 2) * 32;
        const rot = 240 + (idx % 4) * 90;
        const color = CONFETTI_PALETTE[idx % CONFETTI_PALETTE.length];
        return (
          <span
            key={idx}
            className="confetti-piece absolute top-12 w-2.5 h-3.5 rounded-[1px]"
            style={
              {
                left: `${leftPct}%`,
                backgroundColor: color,
                animationDelay: `${delay}ms`,
                "--confetti-dx": `${dx}px`,
                "--confetti-rot": `${rot}deg`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

export function AnimatedKpDelta({ target }: { target: number }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const duration = 650;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setVal(Math.round(target * p));
      if (p < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  if (val > 0) return <>+{val} KP KAZANDI!</>;
  if (val === 0) return <>İADE (0 KP)</>;
  return <>{val} KP</>;
}
