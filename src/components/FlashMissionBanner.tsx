"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2, Timer, Users, Zap } from "lucide-react";
import {
  FlashMissionData,
  evaluateFlashMissionState,
} from "@/lib/flashMission";
import { playStampThud } from "@/lib/soundFx";

export default function FlashMissionBanner({
  mission,
  variant = "card",
  onClaimed,
}: {
  mission: FlashMissionData | null | undefined;
  variant?: "strip" | "card" | "tv";
  onClaimed?: (newPoints: number, updatedMission: FlashMissionData | null) => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [proofNote, setProofNote] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!mission?.isActive) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [mission?.id, mission?.isActive]);

  if (!mission) return null;
  const state = evaluateFlashMissionState(mission, nowMs);
  if (state.status === "CLOSED") return null;
  if (variant !== "card" && state.status === "EXPIRED") return null;

  const handleClaim = async () => {
    setClaiming(true);
    setMsg(null);
    try {
      const res = await fetch("/api/games/flash-mission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "claim",
          missionId: mission.id,
          proofNote: proofNote.trim() || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: d.error || "Katılım alınamadı" });
        return;
      }
      playStampThud();
      setProofNote("");
      setMsg({
        ok: true,
        text: `Tebrikler! +${d.pointsAdded} KP kazandın!`,
      });
      onClaimed?.(d.myPoints, d.activeMission ?? null);
    } finally {
      setClaiming(false);
    }
  };

  if (variant === "strip") {
    return (
      <div className="bg-gradient-to-r from-[#2A1905] via-[#2B120C] to-[#1A130D] border-b border-[#FACC15]/50 text-[#ECE9E1] py-2 px-3 sm:px-4 relative z-30">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-code text-[10px] font-bold uppercase px-1.5 py-0.5 bg-[#FACC15] text-[#0E0E0D] shrink-0 flex items-center gap-1">
              <Zap className="w-3 h-3" />
              FLAŞ GÖREV
            </span>
            <span className="font-semibold truncate">{mission.title}</span>
            <span className="hidden md:inline text-[#ECE9E1]/80 truncate">
              — {mission.description}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 font-mono-code text-[11px]">
            <span className="text-[#FACC15] font-bold">
              +{mission.rewardPoints} KP
            </span>
            <span className="px-1.5 py-0.5 border border-[#ECE9E1]/25">
              {mission.claims.length}/{mission.maxWinners} kişi
            </span>
            <span className="text-[#E52E2D] font-bold tabular-nums">
              {state.remainingLabel}
            </span>
            <Link
              href="/games"
              className="px-2.5 py-1 bg-[#E52E2D] hover:bg-[#ff3b39] text-white font-bold text-[10px] uppercase"
            >
              {state.status === "FULL" ? "Sonuç →" : "Katıl →"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "tv") {
    return (
      <div className="my-3 p-4 sm:p-5 border-2 border-[#FACC15] bg-gradient-to-r from-[#261805]/95 via-[#220B0A]/95 to-[#141412]/95 shadow-[0_0_30px_rgba(250,204,21,0.2)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono-code text-[11px] font-bold uppercase tracking-widest text-[#FACC15] flex items-center gap-1.5">
            <Zap className="w-4 h-4 animate-pulse" />
            CANLI FLAŞ GÖREV · +{mission.rewardPoints} KP · TELEFONDAN OYUNLARDA TAMAMLA
          </div>
          <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#ECE9E1]">
            {mission.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#ECE9E1]/85">{mission.description}</p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right font-mono-code">
            <div className="text-2xl font-bold text-[#FACC15] tabular-nums flex items-center gap-1.5 justify-end">
              <Timer className="w-5 h-5" />
              {state.remainingLabel}
            </div>
            <div className="text-xs text-[#ECE9E1]/80">
              {mission.claims.length}/{mission.maxWinners} kazanan ·{" "}
              {mission.claims.map((c) => c.userName).join(", ") || "Henüz kapan yok!"}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // variant === "card" inside /games
  return (
    <div className="p-5 sm:p-6 border-2 border-[#FACC15]/70 bg-gradient-to-br from-[#231906]/90 via-[#191410] to-[#141412] space-y-4 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#FACC15] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 animate-pulse" />
            HERKESE AÇIK FLAŞ GÖREV · +{mission.rewardPoints} KP
          </div>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[#ECE9E1]">
            {mission.title}
          </h2>
          <p className="text-xs sm:text-sm text-[#ECE9E1]/85">
            {mission.description}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 font-mono-code">
          <span className="px-3 py-1.5 border border-[#FACC15]/50 bg-[#FACC15]/10 text-[#FACC15] font-bold text-sm flex items-center gap-1.5 tabular-nums">
            <Timer className="w-3.5 h-3.5" />
            {state.remainingLabel}
          </span>
          <span className="px-3 py-1.5 border border-[#ECE9E1]/25 bg-black/40 text-xs text-[#ECE9E1] flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {mission.claims.length}/{mission.maxWinners}
          </span>
        </div>
      </div>

      {mission.claims.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code">
          <span className="text-[#9A968C]">Kapanlar:</span>
          {mission.claims.map((c, idx) => (
            <span
              key={c.id}
              className="px-2 py-0.5 border border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
            >
              #{idx + 1} {c.userName} (+{c.pointsAwarded} KP)
            </span>
          ))}
        </div>
      )}

      {msg && (
        <div
          className={`p-2.5 border text-xs font-mono-code ${
            msg.ok
              ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-200"
              : "border-[#E52E2D] bg-[#E52E2D]/15 text-[#f7a8a8]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {mission.claimedByMe ? (
        <div className="px-4 py-2.5 bg-emerald-500/15 border border-emerald-400/50 text-emerald-200 text-xs font-mono-code font-bold flex items-center gap-2">
          <Check className="w-4 h-4" />
          Bu flaş görevi tamamladın (+{mission.rewardPoints} KP)!
        </div>
      ) : state.isClaimable ? (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={proofNote}
            onChange={(e) => setProofNote(e.target.value)}
            placeholder="Kısa kanıt / not (isteğe bağlı)..."
            className="input-club text-xs flex-1"
          />
          <button
            type="button"
            disabled={claiming}
            onClick={handleClaim}
            className="btn-neon py-2.5 px-5 text-xs shrink-0 flex items-center justify-center gap-1.5 disabled:opacity-55"
          >
            {claiming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            <span>
              {claiming
                ? "Kaydediliyor..."
                : `Yaptım! (+${mission.rewardPoints} KP · ${state.spotsLeft} yer kaldı)`}
            </span>
          </button>
        </div>
      ) : (
        <div className="text-xs font-mono-code text-[#9A968C]">
          {state.status === "FULL"
            ? `Kontenjan doldu — ilk ${mission.maxWinners} kişi ödülü kaptı!`
            : "Bu flaş görevin süresi doldu."}
        </div>
      )}
    </div>
  );
}
