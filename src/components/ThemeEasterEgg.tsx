"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Palette, Sparkles, Trophy, X } from "lucide-react";
import { useTheme2026 } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { THEMES_2026, ThemeDefinition } from "@/lib/themes2026";
import {
  playCasinoWin,
  playCoinTick,
  playGtaMissionPassed,
} from "@/lib/soundFx";
import { dispatchGtaMissionPassed } from "@/components/Gta6Overlay";

const FOUND_EGGS_KEY = "kiki27_found_theme_eggs_v1";
const EGG_EVENT_NAME = "kiki27:open-theme-egg";
const LOGO_SECRET_EVENT = "kiki27:logo-secret";

const KONAMI_SEQUENCE = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
];

function readFoundIds(): string[] {
  try {
    const raw = localStorage.getItem(FOUND_EGGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function triggerActiveThemeEgg() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EGG_EVENT_NAME));
}

export function FooterThemeRelic() {
  const { activeTheme } = useTheme2026();
  const { language } = useLanguage();

  return (
    <button
      type="button"
      onClick={() => triggerActiveThemeEgg()}
      className="inline-flex items-center gap-1.5 opacity-60 hover:opacity-100 text-[var(--ink-vermilion)] transition cursor-pointer egg-subtle-float"
      title={
        language === "tr"
          ? `${activeTheme.easterEgg.labelTr} — keşfet`
          : `${activeTheme.easterEgg.labelEn} — inspect`
      }
      aria-label={
        language === "tr"
          ? `${activeTheme.easterEgg.labelTr} gizli iz`
          : `${activeTheme.easterEgg.labelEn} secret relic`
      }
    >
      <span className="text-sm leading-none">{activeTheme.easterEgg.icon}</span>
      <span className="hidden sm:inline font-mono-code text-[10px]">
        {activeTheme.badgeLabel}
      </span>
    </button>
  );
}

export default function ThemeEasterEgg() {
  const pathname = usePathname();
  const { activeTheme, setThemeId, setPickerOpen } = useTheme2026();
  const { language } = useLanguage();

  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<ThemeDefinition | null>(null);
  const [bonusBanner, setBonusBanner] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const konamiIdxRef = useRef(0);

  useEffect(() => {
    setFoundIds(readFoundIds());
  }, []);

  const openRelic = useCallback(
    (customBonus?: string) => {
      setRevealed(activeTheme);
      setBonusBanner(customBonus || null);
      setBurstKey((k) => k + 1);
      setFoundIds((prev) => {
        const isNew = !prev.includes(activeTheme.id);
        const next = isNew ? [...prev, activeTheme.id] : prev;
        try {
          localStorage.setItem(FOUND_EGGS_KEY, JSON.stringify(next));
        } catch {
          // silent
        }
        if (activeTheme.easterEgg.effect === "vice") {
          playGtaMissionPassed();
          dispatchGtaMissionPassed(
            language === "tr"
              ? "SAYGI + · LEONİDA KARTPOSTALI"
              : "RESPECT + · LEONIDA POSTCARD"
          );
        } else if (isNew || customBonus) {
          playCasinoWin();
        } else {
          playCoinTick();
        }
        return next;
      });
    },
    [activeTheme, language]
  );

  useEffect(() => {
    const handler = () => openRelic();
    const onLogoSecret = () => {
      openRelic(
        language === "tr"
          ? "3x LOGO SIRRI AÇILDI: Gece 01:00’den sonra slow parça açan sabah kahvaltıyı tek başına hazırlar!"
          : "3x LOGO SECRET UNLOCKED: Whoever plays a slow song after 01:00 cooks morning breakfast!"
      );
    };
    window.addEventListener(EGG_EVENT_NAME, handler);
    window.addEventListener(LOGO_SECRET_EVENT, onLogoSecret);
    return () => {
      window.removeEventListener(EGG_EVENT_NAME, handler);
      window.removeEventListener(LOGO_SECRET_EVENT, onLogoSecret);
    };
  }, [openRelic, language]);

  // Desktop Konami Code Easter Egg (↑ ↑ ↓ ↓ ← → ← → B A)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === KONAMI_SEQUENCE[konamiIdxRef.current]) {
        konamiIdxRef.current += 1;
        if (konamiIdxRef.current === KONAMI_SEQUENCE.length) {
          konamiIdxRef.current = 0;
          const allIds = THEMES_2026.map((t) => t.id);
          setFoundIds(allIds);
          try {
            localStorage.setItem(FOUND_EGGS_KEY, JSON.stringify(allIds));
          } catch {
            // silent
          }
          playGtaMissionPassed();
          setRevealed(activeTheme);
          setBurstKey((k) => k + 1);
          setBonusBanner(
            language === "tr"
              ? "KONAMI KODU AKTİF! 14/14 tüm tema mühürlerinin kilidi açıldı!"
              : "KONAMI CODE ACTIVATED! All 14/14 theme relics unlocked!"
          );
        }
      } else {
        konamiIdxRef.current = key === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTheme, language]);

  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => {
      setRevealed(null);
      setBonusBanner(null);
    }, 10500);
    return () => clearTimeout(t);
  }, [revealed]);

  if (
    !pathname ||
    pathname.startsWith("/2025") ||
    pathname.startsWith("/live-screen") ||
    pathname.startsWith("/verify")
  ) {
    return null;
  }

  const alreadyFound = foundIds.includes(activeTheme.id);
  const effect = revealed?.easterEgg.effect || "burst";

  return (
    <>
      {/* Subtle floating bottom-left theme relic (never touches bottom-right concierge or mobile nav) */}
      <button
        type="button"
        onClick={() => openRelic()}
        title={
          language === "tr"
            ? `${activeTheme.easterEgg.labelTr} (${foundIds.length}/${THEMES_2026.length})`
            : `${activeTheme.easterEgg.labelEn} (${foundIds.length}/${THEMES_2026.length})`
        }
        aria-label={activeTheme.easterEgg.labelTr}
        className={`fixed xl:bottom-4 left-3 sm:left-4 z-30 flex items-center gap-1.5 px-2.5 py-2 border backdrop-blur-sm text-xs font-mono-code transition cursor-pointer ${
          pathname === "/enroll"
            ? "bottom-[calc(8.95rem+env(safe-area-inset-bottom))]"
            : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
        } ${
          alreadyFound
            ? "border-[var(--ink-vermilion)]/45 bg-[var(--bg-paper-dark)]/80 text-[var(--ink-vermilion)]"
            : "border-[#ECE9E1]/20 bg-[var(--bg-paper-dark)]/75 text-[#ECE9E1]/85 hover:border-[var(--ink-vermilion)] egg-subtle-float"
        }`}
      >
        <span className="text-sm leading-none">{activeTheme.easterEgg.icon}</span>
        <span className="hidden sm:inline text-[10px] tracking-wider opacity-85">
          {foundIds.length}/{THEMES_2026.length}
        </span>
      </button>

      {/* Distinct Theme-Specific Visual FX Overlay when triggered */}
      {revealed && burstKey > 0 && (
        <div
          key={burstKey}
          className="fixed inset-0 pointer-events-none z-[55] overflow-hidden flex items-center justify-center"
          aria-hidden="true"
        >
          {effect === "ring" && (
            <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-full border-2 border-[#E5A93C] shadow-[0_0_50px_rgba(229,169,60,0.65)] flex items-center justify-center theme-portal-expand">
              <span className="font-serif italic text-xs sm:text-sm tracking-[0.35em] text-[#E5A93C]">
                ASH NAZG · KIKI XXVII
              </span>
            </div>
          )}

          {effect === "bat" && (
            <div className="w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-[#D4A24C]/25 border-2 border-[#D4A24C] shadow-[0_0_80px_rgba(212,162,76,0.7)] flex items-center justify-center egg-pop-in">
              <span className="text-6xl sm:text-7xl drop-shadow">🦇</span>
            </div>
          )}

          {effect === "matrix" && (
            <div className="px-6 py-3 bg-[#040A05]/95 border border-[#00E664] shadow-[0_0_30px_rgba(0,230,100,0.4)] font-mono text-xs sm:text-sm text-[#00E664] tracking-widest egg-pop-in">
              &gt; WAKE UP, NEO... // FOLLOW THE WHITE RABBIT [2027]
            </div>
          )}

          {effect === "coin" &&
            Array.from({ length: 8 }).map((_, i) => (
              <span
                key={i}
                className="egg-spark-particle font-mono font-bold text-xs sm:text-sm px-2 py-0.5 bg-[#FACC15] text-[#0E0E0D] border border-white"
                style={{
                  left: `${12 + ((i * 11) % 76)}%`,
                  top: `${24 + ((i * 13) % 45)}%`,
                  animationDelay: `${i * 0.06}s`,
                }}
              >
                +1UP
              </span>
            ))}

          {effect === "glitch" && (
            <div
              className="px-6 py-2.5 border-2 border-[var(--ink-vermilion)] bg-black/85 font-mono text-xs sm:text-sm uppercase tracking-[0.3em] text-white shadow-[4px_0_0_#ff2a6d,-4px_0_0_#05d9e8] egg-pop-in"
            >
              SIGNAL BREACH // {revealed.badgeLabel}
            </div>
          )}

          {Array.from({ length: 14 }).map((_, i) => {
            const vicePool = ["🌴", "★", "✦", "🦩"];
            const symbol =
              effect === "vice"
                ? vicePool[i % vicePool.length]
                : effect === "snow"
                ? i % 2 === 0
                  ? "❄"
                  : "🥂"
                : revealed.easterEgg.icon;
            return (
              <span
                key={i}
                className="egg-spark-particle text-base sm:text-lg"
                style={{
                  left: `${6 + ((i * 7.2) % 88)}%`,
                  top: `${14 + ((i * 17) % 62)}%`,
                  animationDelay: `${(i % 5) * 0.06}s`,
                  color: "var(--ink-vermilion)",
                }}
              >
                {symbol}
              </span>
            );
          })}
        </div>
      )}

      {/* Secret Theme Discovery Toast + 14-Theme Collectible Stamp Shelf */}
      {revealed && (
        <div
          className={`fixed xl:bottom-16 left-3 right-3 sm:right-auto sm:w-96 z-50 club-card border border-[var(--ink-vermilion)]/60 p-4 shadow-2xl egg-pop-in space-y-3 ${
            pathname === "/enroll"
              ? "bottom-[calc(11.5rem+env(safe-area-inset-bottom))]"
              : "bottom-[calc(8.35rem+env(safe-area-inset-bottom))]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-lg leading-none text-[var(--ink-vermilion)]">
                {revealed.easterEgg.icon}
              </span>
              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-widest text-[var(--ink-vermilion)] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {language === "tr"
                    ? `GİZLİ TEMA İZİ · ${foundIds.length}/${THEMES_2026.length}`
                    : `SECRET RELIC · ${foundIds.length}/${THEMES_2026.length}`}
                </div>
                <div className="font-display font-bold text-sm text-[#ECE9E1]">
                  {language === "tr"
                    ? revealed.easterEgg.labelTr
                    : revealed.easterEgg.labelEn}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setRevealed(null);
                setBonusBanner(null);
              }}
              className="p-1 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {bonusBanner && (
            <div className="p-2 border border-[#FACC15]/50 bg-[#FACC15]/10 text-[11px] font-mono-code text-[#FEF08A] flex items-start gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#FACC15] shrink-0 mt-0.5" />
              <span>{bonusBanner}</span>
            </div>
          )}

          <p className="text-xs text-[#ECE9E1]/90 leading-relaxed">
            {language === "tr"
              ? revealed.easterEgg.secretTr
              : revealed.easterEgg.secretEn}
          </p>

          {/* Interactive 14-Slot Collectible Relic Stamp Grid */}
          <div className="pt-2 border-t border-[#ECE9E1]/10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono-code text-[#9A968C]">
              <span>
                {language === "tr"
                  ? "KOLEKSİYON (tıkla & ışınlan)"
                  : "COLLECTION (tap to warp)"}
              </span>
              <span>
                {foundIds.length === THEMES_2026.length
                  ? language === "tr"
                    ? "TAMAMLANDI ★"
                    : "COMPLETE ★"
                  : `${foundIds.length}/${THEMES_2026.length}`}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {THEMES_2026.map((t) => {
                const discovered = foundIds.includes(t.id);
                const isCurrent = t.id === activeTheme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setThemeId(t.id);
                    }}
                    title={
                      discovered
                        ? language === "tr"
                          ? t.nameTr
                          : t.nameEn
                        : language === "tr"
                        ? "Gizli tema — tıkla ve keşfet"
                        : "Undiscovered theme — tap to explore"
                    }
                    className={`h-7 border text-xs flex items-center justify-center transition cursor-pointer ${
                      isCurrent
                        ? "border-[var(--ink-vermilion)] bg-[var(--ink-vermilion)]/20 text-[#ECE9E1] font-bold"
                        : discovered
                        ? "border-[#ECE9E1]/25 bg-[#0E0E0D]/70 text-[#ECE9E1]"
                        : "border-[#ECE9E1]/10 bg-[#0E0E0D]/40 text-[#9A968C]/60 hover:border-[#ECE9E1]/35"
                    }`}
                  >
                    {discovered ? t.easterEgg.icon : "?"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="font-mono-code text-[10px] text-[#9A968C]">
              {language === "tr"
                ? "İpucu: üstteki kiki ’27 logosuna 3 kez tıkla"
                : "Hint: triple-click the kiki ’27 logo"}
            </span>
            <button
              type="button"
              onClick={() => {
                setRevealed(null);
                setBonusBanner(null);
                setPickerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--ink-vermilion)]/60 text-[#ECE9E1] hover:bg-[var(--ink-vermilion)] hover:text-[var(--btn-accent-ink,#f9f7f2)] font-mono-code text-[10px] transition cursor-pointer shrink-0"
            >
              <Palette className="w-3 h-3" />
              {language === "tr" ? "Tüm Temalar" : "All Themes"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
