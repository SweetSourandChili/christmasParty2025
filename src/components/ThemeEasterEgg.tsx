"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Palette, Sparkles, X } from "lucide-react";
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
  const { activeTheme, setPickerOpen } = useTheme2026();
  const { language } = useLanguage();

  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<ThemeDefinition | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    setFoundIds(readFoundIds());
  }, []);

  const openRelic = useCallback(() => {
    setRevealed(activeTheme);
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
      } else if (isNew) {
        playCasinoWin();
      } else {
        playCoinTick();
      }
      return next;
    });
  }, [activeTheme, language]);

  useEffect(() => {
    const handler = () => openRelic();
    window.addEventListener(EGG_EVENT_NAME, handler);
    return () => window.removeEventListener(EGG_EVENT_NAME, handler);
  }, [openRelic]);

  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setRevealed(null), 9000);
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

  return (
    <>
      {/* Subtle floating bottom-left theme relic (never touches bottom-right concierge or mobile nav) */}
      <button
        type="button"
        onClick={openRelic}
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

      {/* Brief celebratory particle burst when triggered */}
      {revealed && burstKey > 0 && (
        <div
          key={burstKey}
          className="fixed inset-0 pointer-events-none z-[55] overflow-hidden"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="egg-spark-particle text-base sm:text-lg"
              style={{
                left: `${8 + (i * 7.8) % 86}%`,
                top: `${16 + ((i * 19) % 58)}%`,
                animationDelay: `${(i % 4) * 0.06}s`,
                color: "var(--ink-vermilion)",
              }}
            >
              {revealed.easterEgg.icon}
            </span>
          ))}
        </div>
      )}

      {/* Secret Theme Discovery Toast Card */}
      {revealed && (
        <div className="fixed bottom-[8.35rem] xl:bottom-16 left-3 right-3 sm:right-auto sm:w-88 z-50 club-card border border-[var(--ink-vermilion)]/60 p-4 shadow-2xl egg-pop-in space-y-2.5">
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
              onClick={() => setRevealed(null)}
              className="p-1 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#ECE9E1]/90 leading-relaxed">
            {language === "tr"
              ? revealed.easterEgg.secretTr
              : revealed.easterEgg.secretEn}
          </p>

          <div className="flex items-center justify-between pt-1">
            <span className="font-mono-code text-[10px] text-[#9A968C]">
              {revealed.badgeLabel}
            </span>
            <button
              type="button"
              onClick={() => {
                setRevealed(null);
                setPickerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--ink-vermilion)]/60 text-[#ECE9E1] hover:bg-[var(--ink-vermilion)] hover:text-[var(--btn-accent-ink,#f9f7f2)] font-mono-code text-[10px] transition cursor-pointer"
            >
              <Palette className="w-3 h-3" />
              {language === "tr" ? "Diğer Temaları Keşfet" : "Try Another Theme"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
