"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Palette, Power, Shuffle, Sun, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme2026 } from "@/components/ThemeProvider";
import { ThemeCategory, THEMES_2026 } from "@/lib/themes2026";

export default function ThemeSwitcher() {
  const { language } = useLanguage();
  const {
    themeId,
    setThemeId,
    bgEnabled,
    setBgEnabled,
    pickerOpen,
    setPickerOpen,
    activeTheme,
  } = useTheme2026();

  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState<"all" | ThemeCategory>("all");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!pickerOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pickerOpen, setPickerOpen]);

  const filtered =
    category === "all"
      ? THEMES_2026
      : THEMES_2026.filter((t) => t.category === category);

  const pickRandom = () => {
    const candidates = THEMES_2026.filter((t) => t.id !== themeId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    if (chosen) {
      setThemeId(chosen.id);
    }
  };

  const modalContent =
    mounted && pickerOpen
      ? createPortal(
          <div
            id="kiki-theme-studio"
            className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
            onClick={() => setPickerOpen(false)}
          >
            <div
              className="w-full max-w-4xl max-h-[88dvh] flex flex-col bg-[#111110] text-[#F4F1EA] border border-white/25 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Fixed Modal Header (never scrolls away or clips under Chrome bars) */}
              <div className="p-4 sm:p-6 border-b border-white/15 bg-[#151513] space-y-4 shrink-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-[#E52E2D]">
                      <span lang="en">KIKI ’27</span> · atmosfer stüdyosu
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#F4F1EA] mt-0.5">
                      {language === "tr"
                        ? "Tema, Font & Arka Plan Evrenleri"
                        : "Themes, Typography & Backdrops"}
                    </h2>
                    <p className="text-xs text-[#A5A198] mt-1">
                      {language === "tr"
                        ? "Seçtiğin tema sadece arka planı değil; sitenin yazı tipini, kart çerçevelerini ve renklerini baştan yaratır."
                        : "Each theme transforms the entire site: backdrop artwork, typography, card geometry, and colors."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPickerOpen(false)}
                    className="p-2 text-[#A5A198] hover:text-white border border-white/15 hover:border-white/40 cursor-pointer shrink-0"
                    aria-label="Kapat"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 bg-black/40 border border-white/15 p-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBgEnabled(!bgEnabled);
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs font-mono border transition cursor-pointer ${
                      bgEnabled
                        ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-200"
                        : "border-white/20 text-[#A5A198]"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {language === "tr"
                      ? `Arka Plan & Efektler: ${bgEnabled ? "AÇIK" : "KAPALI (Sade Siyah)"}`
                      : `Theme Backdrop: ${bgEnabled ? "ON" : "OFF (Minimal Noir)"}`}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setThemeId(themeId === "daylight" ? "obsidian" : "daylight")
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border transition cursor-pointer ${
                        themeId === "daylight"
                          ? "border-amber-300 bg-amber-300 text-black font-bold"
                          : "border-white/25 text-[#F4F1EA] hover:bg-white/10"
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      {language === "tr" ? "Aydınlık Mod" : "Light Mode"}
                    </button>
                    <button
                      type="button"
                      onClick={pickRandom}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-white/25 text-[#F4F1EA] hover:bg-white/10 transition cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      {language === "tr" ? "Sürpriz Yap" : "Surprise Me"}
                    </button>
                  </div>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        id: "all",
                        tr: `Tümü (${THEMES_2026.length})`,
                        en: `All (${THEMES_2026.length})`,
                      },
                      { id: "cinema", tr: "Sinema & Evren", en: "Cinema & Lore" },
                      { id: "retro", tr: "Retro & Oyun", en: "Retro & Game" },
                      { id: "holiday", tr: "Gece & Yılbaşı", en: "Night & Holiday" },
                      { id: "editorial", tr: "Sade Siyah", en: "Editorial Noir" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategory(tab.id)}
                      className={`px-3 py-1 text-xs font-mono border transition cursor-pointer ${
                        category === tab.id
                          ? "border-[#F4F1EA] bg-[#F4F1EA] text-[#111110] font-semibold"
                          : "border-white/20 text-[#A5A198] hover:text-white"
                      }`}
                    >
                      {language === "tr" ? tab.tr : tab.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Grid Body (overscroll-contain + touch-pan-y + pr-5 prevents iOS scrollbar edge collision) */}
              <div
                className="flex-1 overflow-y-auto overscroll-contain touch-pan-y p-4 pr-5 sm:p-6 sm:pr-7"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filtered.map((t) => {
                    const isSelected =
                      themeId === t.id && (bgEnabled || t.id === "obsidian");
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setThemeId(t.id);
                        }}
                        className={`text-left p-3 border transition cursor-pointer flex flex-col justify-between relative ${
                          t.featured
                            ? isSelected
                              ? "border-[#FF4DA6] bg-gradient-to-br from-[#FF4DA6]/20 via-[#1b1026] to-[#2EE6D6]/15 ring-1 ring-[#2EE6D6]/50"
                              : "border-[#FF4DA6]/60 hover:border-[#2EE6D6] bg-gradient-to-br from-[#FF4DA6]/12 via-[#17121e] to-[#2EE6D6]/10"
                            : isSelected
                            ? "border-white bg-white/[0.08]"
                            : "border-white/15 hover:border-white/45 bg-[#171715]"
                        }`}
                      >
                        <div>
                          {/* Artwork + Typography Preview Banner */}
                          <div
                            className="h-24 w-full mb-3 border border-white/15 relative overflow-hidden flex flex-col justify-between p-2.5"
                            style={{
                              background: `linear-gradient(135deg, ${t.swatches[0]} 0%, ${t.swatches[1]}28 100%)`,
                            }}
                          >
                            {t.previewImage && (
                              <img
                                src={t.previewImage}
                                alt=""
                                className="absolute inset-0 w-full h-full object-cover opacity-80"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

                            <div className="relative z-10 flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span
                                  className="px-1.5 py-0.5 text-[9px] font-mono tracking-widest border border-white/20 bg-black/70 text-[#F4F1EA]"
                                >
                                  {t.badgeLabel}
                                </span>
                                {t.featured && (
                                  <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold tracking-wider bg-gradient-to-r from-[#FF4DA6] to-[#FFD166] text-[#110818]">
                                    {language === "tr" ? "★ ÖZEL · 3 SAHNE" : "★ FEATURED · 3 SCENES"}
                                  </span>
                                )}
                              </div>
                              {isSelected && (
                                <span className="px-1.5 py-0.5 bg-emerald-500 text-black text-[9px] font-mono font-bold flex items-center gap-1 shrink-0">
                                  <Check className="w-3 h-3" />
                                  AKTİF
                                </span>
                              )}
                            </div>

                            <div className="relative z-10 flex items-end justify-between">
                              <span
                                className="text-base leading-none text-white drop-shadow"
                                style={{ fontFamily: t.fontFamilyPreview }}
                              >
                                kiki ’27
                              </span>
                              <div className="flex items-center gap-1">
                                {t.swatches.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-2.5 h-2.5 rounded-full border border-white/40"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="font-semibold text-sm text-[#F4F1EA]">
                            {language === "tr" ? t.nameTr : t.nameEn}
                          </div>
                          <div className="text-[11px] text-[#A5A198] mt-1 leading-snug">
                            {language === "tr" ? t.taglineTr : t.taglineEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        className="relative flex items-center gap-1.5 px-2 py-1 border border-[#ECE9E1]/15 hover:border-[#ECE9E1]/40 text-[#9A968C] hover:text-[#ECE9E1] transition cursor-pointer shrink-0"
        title={language === "tr" ? "Arka Plan & Tema Seç" : "Themes & Backdrop"}
        aria-label="Tema seç"
      >
        <Palette className="w-3.5 h-3.5" />
        <span
          className="w-2 h-2 rounded-full border border-white/30"
          style={{ backgroundColor: activeTheme.swatches[1] }}
        />
      </button>
      {modalContent}
    </>
  );
}
