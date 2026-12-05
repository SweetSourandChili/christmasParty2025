"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Palette, Sparkles, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme2026 } from "@/components/ThemeProvider";
import { THEMES_2026, ThemeId } from "@/lib/themes2026";

export const MOOD_PROMPT_SEEN_KEY = "kiki27_mood_prompt_seen_v1";
export const JUST_REGISTERED_KEY = "kiki27_just_registered";
export const OPEN_MOOD_PROMPT_EVENT = "kiki27:open-mood-prompt";

interface MoodOption {
  id: string;
  emoji: string;
  moodTr: string;
  moodEn: string;
  vibeTr: string;
  vibeEn: string;
  themeId: ThemeId;
  accent: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    id: "hype",
    emoji: "🌴",
    moodTr: "Enerjik & Hype Modundayım",
    moodEn: "Hyped & High Energy",
    vibeTr: "GTA VI · Vice City (3 sahne + Radyo HUD)",
    vibeEn: "GTA VI · Vice City (3 scenes + Radio HUD)",
    themeId: "gta6",
    accent: "#FF4DA6",
  },
  {
    id: "cozy",
    emoji: "❄️",
    moodTr: "Tam Yılbaşı & Kış Havasındayım",
    moodEn: "Cozy New Year’s Winter",
    vibeTr: "Alpine Midnight (kar yağışı & şampanya)",
    vibeEn: "Alpine Midnight (snowfall & champagne)",
    themeId: "winter",
    accent: "#E2C178",
  },
  {
    id: "daylight",
    emoji: "☀️",
    moodTr: "Ferah & Aydınlık Ekran Seviyorum",
    moodEn: "Bright & Clean Daylight",
    vibeTr: "KIKI Gündüz (sıcak kağıt & net kontrast)",
    vibeEn: "KIKI Daylight (warm paper & crisp ink)",
    themeId: "daylight",
    accent: "#D62828",
  },
  {
    id: "retro",
    emoji: "🕹️",
    moodTr: "Retro & Oyun Kafasındayım",
    moodEn: "Retro & Arcade Mood",
    vibeTr: "80s Synthwave Arcade (neon lazer ızgara)",
    vibeEn: "80s Synthwave Arcade (neon grid)",
    themeId: "arcade",
    accent: "#22D3EE",
  },
  {
    id: "cinema",
    emoji: "🎬",
    moodTr: "Sinematik Bir Evrene Işınla",
    moodEn: "Take Me Somewhere Cinematic",
    vibeTr: "Dune: Arrakis (altın ufuk & epik serif)",
    vibeEn: "Dune: Arrakis (twin suns & epic serifs)",
    themeId: "dune",
    accent: "#DF9A3E",
  },
  {
    id: "noir",
    emoji: "🕶️",
    moodTr: "Sade, Şık & Gece Kulübü",
    moodEn: "Minimal & Underground Club",
    vibeTr: "KIKI Noir (35mm poster & koyu mürekkep)",
    vibeEn: "KIKI Noir (35mm club poster)",
    themeId: "obsidian",
    accent: "#E52E2D",
  },
];

export default function MoodThemePrompt() {
  const pathname = usePathname();
  const { status } = useSession();
  const { language } = useLanguage();
  const { themeId, setThemeId, setPickerOpen } = useTheme2026();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onManualOpen = () => setOpen(true);
    window.addEventListener(OPEN_MOOD_PROMPT_EVENT, onManualOpen);
    return () => window.removeEventListener(OPEN_MOOD_PROMPT_EVENT, onManualOpen);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    if (
      !pathname ||
      pathname.startsWith("/2025") ||
      pathname.startsWith("/live-screen") ||
      pathname.startsWith("/verify") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/register")
    ) {
      return;
    }

    try {
      const justRegistered = localStorage.getItem(JUST_REGISTERED_KEY) === "1";
      const alreadySeen = localStorage.getItem(MOOD_PROMPT_SEEN_KEY) === "1";
      if (!justRegistered && alreadySeen) return;

      // Ensure welcome modal doesn't double-stack if user just registered
      if (justRegistered) {
        localStorage.setItem("kiki2027_welcome_seen_v1", "1");
      } else if (localStorage.getItem("kiki2027_welcome_seen_v1") !== "1") {
        // Let FirstVisitWelcomeModal go first on this page load
        return;
      }

      const timer = setTimeout(() => {
        setOpen(true);
      }, 650);
      return () => clearTimeout(timer);
    } catch {
      // ignore private storage restrictions
    }
  }, [status, pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") markDoneAndClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const markDoneAndClose = () => {
    try {
      localStorage.setItem(MOOD_PROMPT_SEEN_KEY, "1");
      localStorage.removeItem(JUST_REGISTERED_KEY);
    } catch {
      // ignore
    }
    setOpen(false);
  };

  const handleSelectMood = (targetTheme: ThemeId) => {
    setThemeId(targetTheme);
    markDoneAndClose();
  };

  if (!open) return null;

  const tr = language === "tr";

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      onClick={markDoneAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="kiki-mood-title"
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto overscroll-contain bg-[#141412] text-[#F4F1EA] border border-white/25 p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)] space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={markDoneAndClose}
          aria-label={tr ? "Kapat" : "Close"}
          className="absolute top-3.5 right-3.5 p-2 text-[#A5A198] hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pr-7">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[#E52E2D] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {tr ? "HOŞ GELDİN · KİŞİSEL ATMOSFER" : "WELCOME · PICK YOUR VIBE"}
          </div>
          <h2
            id="kiki-mood-title"
            className="font-serif text-2xl sm:text-3xl text-[#F4F1EA] leading-tight"
          >
            {tr ? "Şu anda nasıl hissediyorsun?" : "How are you feeling right now?"}
          </h2>
          <p className="text-xs sm:text-sm text-[#A5A198] leading-relaxed">
            {tr
              ? "Tasarımlara bakarak siteyi sana daha fazla hitap edecek bir yapıya dönüştürelim — tek dokunuşla tüm renkler, yazı tipleri ve sahne değişir."
              : "Let’s transform the site’s look, typography, and atmosphere to match your mood right now."}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {MOOD_OPTIONS.map((m) => {
            const active = themeId === m.themeId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMood(m.themeId)}
                className={`text-left p-3 border transition cursor-pointer flex items-start gap-2.5 ${
                  active
                    ? "border-white bg-white/10"
                    : "border-white/15 bg-[#1B1B18] hover:border-white/45"
                }`}
              >
                <span className="text-xl leading-none mt-0.5 shrink-0">{m.emoji}</span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#F4F1EA] leading-snug">
                    {tr ? m.moodTr : m.moodEn}
                  </div>
                  <div
                    className="text-[11px] font-mono mt-1 truncate"
                    style={{ color: m.accent }}
                  >
                    → {tr ? m.vibeTr : m.vibeEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/15">
          <button
            type="button"
            onClick={() => {
              markDoneAndClose();
              setPickerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-mono text-[#F4F1EA] transition cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>
              {tr
                ? `Tüm ${THEMES_2026.length} Tasarıma Göz At`
                : `Browse All ${THEMES_2026.length} Themes`}
            </span>
          </button>

          <button
            type="button"
            onClick={markDoneAndClose}
            className="px-3 py-2 text-xs font-mono text-[#A5A198] hover:text-white cursor-pointer"
          >
            {tr ? "Şimdilik böyle kalsın" : "Keep current look"}
          </button>
        </div>
      </div>
    </div>
  );
}
