"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Camera,
  Dices,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

const STORAGE_KEY = "kiki2027_welcome_seen_v1";

export default function FirstVisitWelcomeModal() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (
      !pathname ||
      pathname.startsWith("/live-screen") ||
      pathname.startsWith("/verify") ||
      pathname.startsWith("/2025") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/register")
    ) {
      return;
    }
    try {
      const seen = localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        const timer = setTimeout(() => setOpen(true), 250);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage failures in private browsers
    }
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  if (!open) return null;

  const tr = language === "tr";

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-labelledby="kiki-welcome-title"
    >
      <div
        className="club-card max-w-md w-full p-6 sm:p-7 border border-[#ECE9E1]/25 bg-[#141412] text-[#ECE9E1] shadow-[0_24px_80px_rgba(0,0,0,0.85)] space-y-5 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label={tr ? "Kapat" : "Close"}
          className="absolute top-3.5 right-3.5 p-2 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pr-7">
          <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            KIKI ’27 · ANKARA YILBAŞI EVİ
          </div>
          <h2
            id="kiki-welcome-title"
            className="font-serif-editorial text-3xl sm:text-4xl text-[#ECE9E1] leading-tight"
          >
            {tr
              ? "2027 için heyecanlı mısın? Hepimiz çok heyecanlıyız."
              : "Excited for 2027? We all are."}
          </h2>
          <p className="text-xs sm:text-sm text-[#9A968C] leading-relaxed">
            {tr
              ? "31 Aralık gecesi Ankara’da tutacağımız evde buluşacağımız arkadaş grubunun tüm planı, katılımı ve oyunları tek yerde toplandı."
              : "Everything for our Dec 31 friends' New Year's house in Ankara—your plan, shared card, wall, and live games—lives right here."}
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-start gap-3 p-3 bg-[#0E0E0D]/80 border border-[#ECE9E1]/10">
            <Ticket className="w-4 h-4 text-[#E52E2D] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#ECE9E1]">
                {tr ? "Katılım & Ev Planı" : "Join & House Plan"}
              </div>
              <p className="text-[#9A968C] mt-0.5 leading-snug">
                {tr
                  ? "30 saniyede adını listeye yazdır; katılım kartın ve Gölbaşı ev konumu anında açılır."
                  : "Put your name down in 30s; your card and Gölbaşı house map unlock right away."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-[#0E0E0D]/80 border border-[#ECE9E1]/10">
            <Camera className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#ECE9E1]">
                {tr ? "Duvar & Kimler Geliyor" : "Wall & Who's Coming"}
              </div>
              <p className="text-[#9A968C] mt-0.5 leading-snug">
                {tr
                  ? "Fotoğraf paylaş, kimlerin geldiğini gör, arkadaşlarının profiline not bırak."
                  : "Share photos, browse the guest list, and leave notes on friends' profiles."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-[#0E0E0D]/80 border border-[#ECE9E1]/10">
            <Dices className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#ECE9E1]">
                {tr ? "Oyunlar, 2027 Mesajı & Temalar" : "Games, 2027 Message & Themes"}
              </div>
              <p className="text-[#9A968C] mt-0.5 leading-snug">
                {tr
                  ? "1.000 KP ile Rulet/Blackjack/Çarkıfelek & İddia oyna, 2027 mesaj zarfını aç; üstten GTA VI ve Aydınlık Mod dahil 14 tema seç."
                  : "Play Roulette, Blackjack & Wheel with 1,000 KP, unseal your 2027 message, or pick from 14 themes (including GTA VI & Daylight)."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] px-2 py-2 cursor-pointer"
          >
            {tr ? "Geç" : "Skip"}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="btn-neon px-6 py-2.5 text-xs font-bold"
          >
            {tr ? "Hadi girelim →" : "Let's go →"}
          </button>
        </div>
      </div>
    </div>
  );
}
