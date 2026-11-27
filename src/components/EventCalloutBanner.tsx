"use client";

import { useEffect, useState } from "react";
import { Radio, Sparkles } from "lucide-react";
import { EventCalloutInput, formatEventCalloutState } from "@/lib/eventCallout";

interface EventCalloutBannerProps {
  callout: EventCalloutInput | null | undefined;
  variant?: "hero" | "strip" | "tv";
  language?: "tr" | "en";
}

export default function EventCalloutBanner({
  callout,
  variant = "hero",
  language = "tr",
}: EventCalloutBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!callout?.calledEventTitle || !callout?.calledEventStartsAt) return;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [callout?.calledEventTitle, callout?.calledEventStartsAt]);

  const state = formatEventCalloutState(callout, nowMs);
  if (!state.active || !state.title) return null;

  const isTr = language === "tr";
  const isLiveNow = state.status === "LIVE_NOW";

  if (variant === "strip") {
    return (
      <div className="bg-[var(--ink-vermilion)] text-[var(--btn-accent-ink,#f9f7f2)] py-2 px-3 sm:px-4 relative z-30 border-b border-white/20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-black/30 font-mono-code text-[10px] uppercase tracking-widest shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              {isTr ? "ÇAĞRI" : "CALL"}
            </span>
            <span className="text-base leading-none shrink-0">{state.icon}</span>
            <span className="font-display font-bold truncate">{state.title}</span>
            {state.note && (
              <span className="hidden md:inline text-xs opacity-90 truncate">
                — {state.note}
              </span>
            )}
          </div>
          <div className="font-mono-code font-bold text-sm sm:text-base tabular-nums shrink-0 bg-black/25 px-2.5 py-0.5 border border-white/20">
            {isLiveNow
              ? isTr
                ? "ŞİMDİ BAŞLIYOR!"
                : "STARTING NOW!"
              : isTr
              ? `${state.countdownLabel} içinde başlıyor`
              : `Starts in ${state.countdownLabel}`}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "tv") {
    return (
      <div className="my-3 p-4 sm:p-5 border-2 border-[#E52E2D] bg-gradient-to-r from-[#2A0B0B] via-[#1B1212] to-[#2A0B0B] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xl">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 flex items-center justify-center bg-[#E52E2D] text-white text-2xl shrink-0">
            {state.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest text-[#FACC15]">
              <span className="w-2 h-2 rounded-full bg-[#E52E2D] animate-ping" />
              SIRADAKİ ETKİNLİK ÇAĞRISI
            </div>
            <div className="font-serif-editorial text-2xl sm:text-3xl text-[#ECE9E1] truncate">
              {state.title}
            </div>
            {state.note && (
              <p className="text-xs sm:text-sm text-[#ECE9E1]/80 mt-0.5">
                {state.note}
              </p>
            )}
          </div>
        </div>
        <div className="sm:text-right shrink-0">
          <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
            {isLiveNow ? "DURUM" : "BAŞLAMAYA KALAN"}
          </div>
          <div className="font-mono-code font-bold text-3xl sm:text-4xl text-[#FACC15] tabular-nums">
            {isLiveNow ? "ŞİMDİ BAŞLIYOR!" : state.countdownLabel}
          </div>
        </div>
      </div>
    );
  }

  // Default "hero" variant for Home Landing Page
  return (
    <div className="border-b-2 border-[var(--ink-vermilion)] bg-gradient-to-r from-[#1f1010] via-[#171412] to-[#1f1010] px-4 sm:px-6 py-4">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-[var(--ink-vermilion)] text-[var(--btn-accent-ink,#f9f7f2)] text-xl shrink-0">
            {state.icon}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-code text-[10px] uppercase tracking-widest text-[var(--ink-vermilion)]">
              <span className="inline-flex items-center gap-1">
                <Radio className="w-3 h-3 animate-pulse" />
                {isTr ? "CANLI ETKİNLİK ÇAĞRISI" : "LIVE EVENT CALL"}
              </span>
              {isLiveNow && (
                <span className="px-1.5 py-0.5 bg-[#FACC15] text-black font-bold">
                  LIVE
                </span>
              )}
            </div>
            <div className="font-display font-bold text-lg sm:text-xl text-[#ECE9E1] leading-snug">
              {state.title}
            </div>
            {state.note && (
              <p className="text-xs text-[#9A968C] mt-0.5">{state.note}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#ECE9E1]/10 shrink-0">
          <div className="text-left sm:text-right">
            <div className="font-mono-code text-[10px] uppercase text-[#9A968C]">
              {isLiveNow
                ? isTr
                  ? "Durum"
                  : "Status"
                : isTr
                ? "Başlamasına kalan"
                : "Starts in"}
            </div>
            <div className="font-mono-code font-bold text-2xl sm:text-3xl text-[#FACC15] tabular-nums flex items-center gap-1.5">
              {isLiveNow ? (
                <>
                  <Sparkles className="w-5 h-5 text-[#FACC15]" />
                  <span>{isTr ? "ŞİMDİ BAŞLIYOR!" : "STARTING NOW!"}</span>
                </>
              ) : (
                state.countdownLabel
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
