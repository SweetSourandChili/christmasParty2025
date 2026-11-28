"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dices, Eye, HelpCircle, Sparkles, TrendingUp, Trophy, X } from "lucide-react";

interface KpGamesInfoTooltipProps {
  language: "tr" | "en";
}

export default function KpGamesInfoTooltip({ language }: KpGamesInfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        // Modal backdrop handles portal clicks separately
        const target = e.target as HTMLElement | null;
        if (!target?.closest("[data-kp-tooltip-portal]")) {
          setOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutside);
    };
  }, [open]);

  const isTr = language === "tr";

  const copy = {
    trigger: isTr ? "KP & Oyunlar Nedir?" : "What are KP & Games?",
    badge: isTr ? "SİSTEM REHBERİ" : "QUICK GUIDE",
    title: isTr ? "Kiki Parası (KP) ve Gece Oyunları" : "Kiki Points (KP) & Party Games",
    subtitle: isTr
      ? "İlk kez katılanlar için 30 saniyelik özet — gerçek para harcamazsın."
      : "A 30-second intro for first-timers — no real cash is wagered in games.",
    starterHighlight: isTr
      ? "Kayıt olan herkese ücretsiz 1.000 KP başlangıç bakiyesi verilir."
      : "Every registered guest starts with 1,000 KP for free.",
    items: [
      {
        icon: Dices,
        label: isTr ? "Canlı Masa (TV + Telefon)" : "Live Table (TV + Phone)",
        desc: isTr
          ? "Avrupa Ruleti, Blackjack 21 ve Yılbaşı Çarkıfelek (50x). Biri masa açtığında ortak ekranda geri sayım başlar, herkes telefondan bahis yapar."
          : "European Roulette, Blackjack 21 & New Year Wheel (50x). Anyone can trigger a live countdown on the TV screen and play from their phone.",
      },
      {
        icon: TrendingUp,
        label: isTr ? "İddia Borsası" : "Prediction Bourse",
        desc: isTr
          ? "Parti tahminlerine KP yatır; az kişinin seçtiği seçenek tutarsa çarpan ve kazancın büyür."
          : "Put KP on party predictions; underdog outcomes pay higher multipliers.",
      },
      {
        icon: Eye,
        label: isTr ? "Gizli Görevler" : "Secret Missions",
        desc: isTr
          ? "Gece boyunca sırayla gizli ajan görevleri atanır — çaktırmadan tamamla ya da gizli ajanı yakala (+150 KP)."
          : "Rotating undercover agent missions throughout the night — complete yours or bust another agent (+150 KP).",
      },
      {
        icon: Trophy,
        label: isTr ? "Büyük Ödül Havuzu (Opsiyonel)" : "Grand Prize Pool (Optional)",
        desc: isTr
          ? "Saat 03:00'te KP sıralamasının lideri büyük ödül ve şampiyonluk kupasının sahibi oluyor. İşaretleyerek 200 ₺ ödül havuzuna katılabilir, işaretlemeden de tüm oyunları oynayabilirsin!"
          : "Whoever tops the KP leaderboard at 03:00 wins the grand prize and championship trophy. You can join the 200 ₺ prize pool here or still play every game if you opt out.",
      },
    ],
    close: isTr ? "Anladım" : "Got it",
  };

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={copy.trigger}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#E52E2D]/50 bg-[#E52E2D]/12 hover:bg-[#E52E2D]/22 text-[#ECE9E1] font-mono-code text-[11px] transition cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 text-[#E52E2D] shrink-0" />
        <span>{copy.trigger}</span>
      </button>

      {/* Desktop quick-peek hover tooltip when not pinned open */}
      {hovering && !open && (
        <div
          role="tooltip"
          className="hidden sm:block absolute left-0 bottom-full mb-2.5 z-40 w-80 p-3.5 border border-[#ECE9E1]/30 bg-[#151513] shadow-2xl pointer-events-none"
        >
          <div className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] mb-1">
            <Sparkles className="w-3 h-3" />
            {copy.badge}
          </div>
          <p className="text-xs text-[#ECE9E1] leading-relaxed">
            {copy.starterHighlight}{" "}
            <span className="text-[#9A968C]">
              {isTr
                ? "Rulet, Blackjack, Çarkıfelek, İddia Borsası ve Gizli Görevlerle 03:00 lideri ol, büyük ödülü kap. Tüm detaylar için tıkla."
                : "Play Roulette, Blackjack, Wheel, Bourse & Missions to lead by 03:00. Click for full details."}
            </span>
          </p>
        </div>
      )}

      {/* Full responsive interactive explanation popover/modal */}
      {open &&
        mounted &&
        createPortal(
          <div
            data-kp-tooltip-portal="true"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={copy.title}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[88vh] overflow-y-auto border border-[#ECE9E1]/25 bg-[#151513] p-5 sm:p-6 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#ECE9E1]/15 pb-3.5">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
                    <Sparkles className="w-3 h-3" />
                    {copy.badge}
                  </div>
                  <h3 className="font-display font-bold text-xl text-[#ECE9E1] mt-1">
                    {copy.title}
                  </h3>
                  <p className="text-xs text-[#9A968C] mt-0.5">{copy.subtitle}</p>
                </div>
                <button
                  type="button"
                  aria-label={copy.close}
                  onClick={() => setOpen(false)}
                  className="p-1.5 border border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1] hover:border-[#ECE9E1]/40 transition cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border border-emerald-400/30 bg-emerald-500/10 text-xs text-emerald-200 font-medium">
                {copy.starterHighlight}
              </div>

              <div className="space-y-3">
                {copy.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="p-3 border border-[#ECE9E1]/12 bg-[#0E0E0D] flex items-start gap-3"
                    >
                      <span className="p-1.5 border border-[#E52E2D]/35 bg-[#E52E2D]/10 text-[#E52E2D] shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="font-display font-semibold text-sm text-[#ECE9E1]">
                          {item.label}
                        </div>
                        <p className="text-xs text-[#9A968C] leading-relaxed mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-chrome text-xs px-5 py-2.5"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
