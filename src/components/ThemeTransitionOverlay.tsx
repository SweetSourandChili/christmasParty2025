"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme2026 } from "@/components/ThemeProvider";

export default function ThemeTransitionOverlay() {
  const { transition } = useTheme2026();
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !transition) return null;

  const { targetTheme, mode, key } = transition;
  const bg = targetTheme.swatches[0];
  const accent = targetTheme.swatches[1];
  const label = language === "tr" ? targetTheme.nameTr : targetTheme.nameEn;

  return createPortal(
    <div
      key={key}
      id="kiki-theme-transition"
      className="fixed inset-0 z-[10000] pointer-events-none overflow-hidden flex items-center justify-center"
      aria-hidden="true"
    >
      {mode === "portal" && (
        <>
          <div
            className="absolute inset-0 theme-curtain-fade"
            style={{
              background: `radial-gradient(circle at center, color-mix(in srgb, ${accent} 20%, ${bg}) 0%, ${bg} 78%)`,
            }}
          />
          <div
            className="absolute w-72 h-72 rounded-full border-2 theme-portal-expand"
            style={{
              borderColor: accent,
              boxShadow: `0 0 36px ${accent}`,
            }}
          />
          <div
            className="absolute w-44 h-44 rounded-full border border-dashed theme-portal-expand"
            style={{
              borderColor: "#ffffff",
              animationDelay: "60ms",
            }}
          />
          <div className="relative z-10 text-center px-6 theme-title-flash">
            <div
              lang="en"
              className="text-[11px] font-mono tracking-[0.35em] uppercase mb-2"
              style={{ color: accent }}
            >
              {targetTheme.badgeLabel}
            </div>
            <div
              className="text-3xl sm:text-5xl text-white drop-shadow-lg"
              style={{ fontFamily: targetTheme.fontFamilyPreview }}
            >
              {label}
            </div>
          </div>
        </>
      )}

      {mode === "pixel" && (
        <>
          <div className="absolute inset-0 flex flex-col">
            {[0, 1, 2, 3, 4, 5].map((band) => (
              <div
                key={band}
                className="flex-1 w-full theme-band-sweep relative"
                style={{
                  backgroundColor: bg,
                  animationDelay: `${band * 32}ms`,
                  animationTimingFunction:
                    targetTheme.id === "pixel"
                      ? "steps(7, end)"
                      : "cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <div
                  className="absolute right-0 top-0 bottom-0 w-3"
                  style={{ backgroundColor: accent }}
                />
              </div>
            ))}
          </div>
          <div className="relative z-10 text-center px-6 theme-title-flash">
            <div
              lang="en"
              className="text-[11px] font-mono tracking-[0.28em] uppercase mb-2"
              style={{ color: accent }}
            >
              LOADING // {targetTheme.badgeLabel}
            </div>
            <div
              className="text-2xl sm:text-4xl text-white drop-shadow-lg"
              style={{ fontFamily: targetTheme.fontFamilyPreview }}
            >
              {label}
            </div>
          </div>
        </>
      )}

      {mode === "curtain" && (
        <>
          <div
            className="absolute inset-0 theme-curtain-fade"
            style={{
              background: `linear-gradient(135deg, ${bg} 0%, color-mix(in srgb, ${accent} 18%, ${bg}) 55%, ${bg} 100%)`,
            }}
          />
          <div
            className="absolute inset-y-0 w-[3px] theme-band-sweep opacity-90"
            style={{
              backgroundColor: accent,
              boxShadow: `0 0 24px ${accent}`,
            }}
          />
          <div className="relative z-10 text-center px-6 theme-title-flash">
            <div
              lang="en"
              className="text-[11px] font-mono tracking-[0.35em] uppercase mb-2"
              style={{ color: accent }}
            >
              {targetTheme.badgeLabel}
            </div>
            <div
              className="text-3xl sm:text-5xl text-white drop-shadow-lg"
              style={{ fontFamily: targetTheme.fontFamilyPreview }}
            >
              {label}
            </div>
          </div>
        </>
      )}

      {mode === "vice" && (
        <>
          <div
            className="absolute inset-0 theme-curtain-fade"
            style={{
              background:
                "linear-gradient(135deg, #110818 0%, #3a113b 42%, #ff4da6 74%, #2ee6d6 100%)",
            }}
          />
          <div
            className="absolute -inset-x-24 top-1/3 h-28 -rotate-6 opacity-35 theme-band-sweep"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, #ffd166 45%, #2ee6d6 100%)",
            }}
          />
          <div
            lang="en"
            className="absolute inset-0 flex items-center justify-center font-extrabold italic select-none opacity-20 tracking-tight theme-portal-expand"
            style={{
              fontFamily: "var(--font-theme-gta-display), sans-serif",
              fontSize: "min(44vw, 340px)",
              color: "#2ee6d6",
              textShadow: "0 0 50px rgba(255,77,166,0.7)",
            }}
          >
            VI
          </div>
          <div className="relative z-10 text-center px-6 theme-title-flash">
            <div
              lang="en"
              className="text-xs font-mono tracking-[0.36em] uppercase mb-2 text-[#2ee6d6] drop-shadow"
            >
              WELCOME TO VICE CITY · LEONIDA
            </div>
            <div
              lang="en"
              className="text-4xl sm:text-6xl font-extrabold italic uppercase text-white tracking-wide drop-shadow-[0_4px_24px_rgba(255,77,166,0.8)]"
              style={{ fontFamily: "var(--font-theme-gta-display), sans-serif" }}
            >
              GTA VI · VICE ’27
            </div>
            <div className="mx-auto mt-3 h-1 w-36 bg-gradient-to-r from-[#ff4da6] via-[#ffd166] to-[#2ee6d6]" />
          </div>
        </>
      )}
    </div>,
    document.body
  );
}
